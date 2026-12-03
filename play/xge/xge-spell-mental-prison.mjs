// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./xge-spell-mental-prison.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.world.ddb-base-world-ddb-spells.Item.ddbMentalPriso14";
const ACTIVITY = "saveMentalPrison";
const FOE = "mmBanditCaptain0";
const TRIES = 20;
const idOf = (e) => e?._id ?? e?.id;
// covers: a foe that saves takes the full 5d10 and the caster's concentration drops; a foe that fails takes the full 5d10,
// is restrained, and the concentration holds; the item's own 15d10 roll is never applied.

export default handWritten(json, async (h) => {
  const { ctx } = h;
  const caster = await h.caster();
  const foe = await h.target(FOE);
  if (!caster || !foe) { h.expect(false, "the creatures could not be placed"); return; }
  const itemId = await h.give(caster, ITEM, { spell: true });

  // The caster's concentration effects on this spell (dnd5e marks them with the item's id).
  const concentrations = () => h.script(`const a = ${h.actorOf(caster)};
    return a ? a.effects.filter((e) => e.statuses.has("concentrating") && e.getFlag("dnd5e", "item")?.id === ${JSON.stringify(itemId)})
      .map((e) => e.id) : [];`);
  const dropConcentration = () => h.script(`const a = ${h.actorOf(caster)};
    const ids = a ? a.effects.filter((e) => e.statuses.has("concentrating") && e.getFlag("dnd5e", "item")?.id === ${JSON.stringify(itemId)})
      .map((e) => e.id) : [];
    if (ids.length) await a.deleteEmbeddedDocuments("ActiveEffect", ids);
    return ids.length;`);
  const clearFoe = (keep) => h.script(`const a = ${h.actorOf(foe)};
    const keep = new Set(${JSON.stringify([...keep])});
    const ids = a ? a.effects.filter((e) => !keep.has(e.id)).map((e) => e.id) : [];
    if (ids.length) await a.deleteEmbeddedDocuments("ActiveEffect", ids);
    return ids.length;`);
  const foeEffects = new Set((await h.effects(foe)).map(idOf));
  ctx.restore(async () => { await clearFoe(foeEffects).catch(() => null); await dropConcentration().catch(() => null); });

  // The use again until the foe's save comes out as `roll`; before each try the spell's concentration and what an earlier try
  // left on the foe are cleared, and the foe is set to 100 hit points.
  const use = { caster, itemId, activityId: ACTIVITY, targets: [foe] };
  const castUntil = async (roll) => {
    for (let i = 1; i <= TRIES; i++) {
      await dropConcentration();
      await clearFoe(foeEffects);
      await h.setHp(foe, 100);
      await h.pause(500);
      const start = await liveHp();
      const done = await h.use(use);
      if (done.outcome(foe) === roll) return { ...done, start };
    }
    h.expect(false, `no ${roll} in ${TRIES} tries (activity ${ACTIVITY})`);
    return null;
  };

  // The engine's outcome damage for the foe after this use: its rolled total, once the message is there.
  const outcomeDamage = async (since) => {
    let found = null;
    await h.until(async () => {
      found = (await ctx.messagesSince(since)).find((m) => {
        const o = m.flags?.["dnd5e-combat"]?.outcomeDamage ?? m.flags?.outcomeDamage ?? null;
        return String(o?.target ?? "").endsWith(`.Token.${foe.id}`);
      }) ?? null;
      return !!found;
    }, 16);
    return found ? (found.rolls ?? []).reduce((s, r) => s + (Number(r?.total) || 0), 0) : null;
  };
  // The hit points dnd5e itself works with: the prepared value, held to the creature's maximum. The token's stored value
  // (h.hp) can sit above that maximum after setHp(100), and damage is taken from the held value, so 100 is not the start.
  const liveHp = async () => Number(await h.script(`const a = ${h.actorOf(foe)};
    return a?.system?.attributes?.hp?.value ?? null;`));
  const damageChecks = async (done, label) => {
    const rolled = await outcomeDamage(done.used.usageMessageId);
    await h.pause(1000);
    const after = await liveHp();
    const lost = done.start - after;
    // A creature at 0 cannot lose more than it had: the loss is the roll, or every hit point left when the roll is larger.
    const expected = Number.isFinite(rolled) ? Math.min(rolled, done.start) : null;
    const own = done.of(foe)?.damage?.applied ?? null;
    h.log(`${label}: outcome damage ${rolled ?? "none"}, hit points ${done.start} -> ${after} (lost ${lost}),`
      + ` item's own damage ${own ?? "none"}`);
    return { rolled, lost, expected, own };
  };

  // A foe that succeeds: full 5d10, no restraint, the spell ends.
  const saved = await castUntil("savedSave");
  if (!saved) return;
  const s = await damageChecks(saved, "saved");
  h.expect(Number.isFinite(s.rolled) && s.rolled >= 5 && s.rolled <= 50 && s.lost === s.expected && !(Number(s.own) > 0),
    "check 1: on a success the foe takes the whole 5d10 psychic, and the item's own damage roll is not applied");
  h.expect(!(await h.hasStatus(foe, "restrained")), "check 2: a foe that succeeds is not restrained");
  const ended = await h.until(async () => (await concentrations()).length === 0, 16);
  h.expect(ended, "check 3: the caster's concentration on the spell ends when the foe succeeds");

  // A foe that fails: full 5d10, restrained, the spell holds.
  const failed = await castUntil("failedSave");
  if (!failed) return;
  const f = await damageChecks(failed, "failed");
  const bound = await h.until(() => h.hasStatus(foe, "restrained"), 12);
  h.expect(bound, "check 4: a foe that fails is restrained");
  h.expect(Number.isFinite(f.rolled) && f.rolled >= 5 && f.rolled <= 50 && f.lost === f.expected && !(Number(f.own) > 0),
    "check 5: on a failure the foe takes 5d10 psychic, not the item's 15d10");
  await h.pause(1500);
  h.expect((await concentrations()).length === 1, "check 6: the caster still concentrates on the spell after a failed save");
});
