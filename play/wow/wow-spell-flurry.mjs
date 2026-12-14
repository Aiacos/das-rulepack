// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./wow-spell-flurry.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.dnd-world-warcraft.spells.Item.wowsplFlurry0000";
const ATTACK = "JEISw8f64CTnVfBm";
const FOE = "mmBanditCaptain0";
const MODULE_ID = "dnd5e-combat";

// covers: cast at 3rd level on one foe, three shard attacks are rolled; three plain hits leave it free; with the spell's critical
// range widened, a critical shard leaves the foe Restrained. Without the rule one attack is rolled and any hit restrains.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const caster = await h.caster();
  const foe = await h.target(FOE);
  if (!caster || !foe) { h.expect(false, "the creatures could not be placed"); return; }
  const itemId = await h.give(caster, ITEM, { spell: true });
  await h.pause(1000);
  const me = h.actorOf(caster);
  const them = h.actorOf(foe);
  const item = `${me}?.items.get(${JSON.stringify(itemId)})`;

  // The foe's Armor Class is 1 for the run: every shard but a natural 1 hits (put back after the run).
  const ac = await h.script(`const a = ${them}; return { calc: a.system.attributes.ac.calc, flat: a.system.attributes.ac.flat ?? null };`);
  ctx.restore(() => h.script(`await ${them}?.update({ "system.attributes.ac.calc": ${JSON.stringify(ac?.calc ?? "default")},
    "system.attributes.ac.flat": ${JSON.stringify(ac?.flat ?? null)} }); return true;`).catch(() => null));
  await h.script(`await ${them}.update({ "system.attributes.ac.calc": "flat", "system.attributes.ac.flat": 1 }); return true;`);
  // The spell's critical range, widened or put back (the activity's threshold and the caster's spell flag).
  const WIDEN = (n) => `await ${item}?.update({ "system.activities.${ATTACK}.attack.critical.threshold": ${n} });
    await ${me}?.update({ "flags.dnd5e.spellCriticalThreshold": ${n} }); return true;`;
  ctx.restore(() => h.script(WIDEN("null")).catch(() => null));
  await h.pause(800);

  const doc = await h.documentOf(foe);
  const restrainedIn = (effects) => effects.some((e) => (e.statuses ?? []).includes("restrained"));
  // One cast on the foe; the shards it fired (the first, then those the engine chains), each `{ hit, critical }`.
  const cast = async () => {
    await h.setHp(foe, 150);
    const placed = await h.fresh(foe);
    const since = await ctx.lastMessageId();
    const first = await h.use({ caster, itemId, activityId: ATTACK, targets: [foe] });
    const usage = first.used.usageMessageId;
    let chained = [];
    for (const stop = Date.now() + 60000; Date.now() < stop; await h.pause(1000)) {
      const flagsOf = (m) => m.flags?.[MODULE_ID] ?? m.flags ?? {};
      chained = (await ctx.messagesSince(since)).filter((m) => m.type === "usage" && flagsOf(m).projectileOf === usage);
      const steps = chained.map((m) => flagsOf(m).resolution?.step);
      if (chained.length >= 2 && steps.every((s) => ["done", "missed"].includes(s))) break;
    }
    await h.pause(2500);
    const of = (r) => (r?.targets ?? []).find((t) => String(t.token ?? "").endsWith(`.Token.${foe.id}`)) ?? null;
    const shards = [of(first.resolution), ...chained.map((m) => of((m.flags?.[MODULE_ID] ?? m.flags)?.resolution))]
      .map((t) => ({ hit: t?.hit === true, critical: t?.critical === true }));
    const left = await placed();
    return { shards, restrained: restrainedIn(left), left };
  };
  const clear = async (left) => {
    for (const e of left) await ctx.call("remove-embedded-effect", { ...doc.target, effectId: e._id ?? e.id }).catch(() => {});
    await h.pause(800);
  };

  // Plain casts until one whose shards all hit without a critical.
  let count = null;
  let plain = null;
  for (let n = 0; n < 8 && !plain; n++) {
    const done = await cast();
    count ??= done.shards.length;
    h.log(`plain cast ${n + 1}: ${JSON.stringify(done.shards)}, restrained ${done.restrained}`);
    if (done.shards.length === 3 && done.shards.every((s) => s.hit && !s.critical)) plain = done;
    await clear(done.left);
  }
  h.expect(count === 3, `check 1: one cast at 3rd level rolls three shard attacks on a lone foe (${count})`);
  h.expect(!!plain && !plain.restrained, "check 2: three shards that hit without a critical leave the foe without Restrained");

  // The critical range widened to 2-20: casts until a shard scores a critical hit.
  await h.script(WIDEN(2));
  await h.pause(800);
  let critical = null;
  for (let n = 0; n < 4 && !critical; n++) {
    const done = await cast();
    h.log(`widened cast ${n + 1}: ${JSON.stringify(done.shards)}, restrained ${done.restrained}`);
    if (done.shards.some((s) => s.hit && s.critical)) critical = done;
    else await clear(done.left);
  }
  h.expect(!!critical && critical.restrained, "check 3: a shard that scores a critical hit leaves the foe Restrained");
  if (critical) await clear(critical.left);
});
