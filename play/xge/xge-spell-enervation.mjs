// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./xge-spell-enervation.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.world.ddb-base-world-ddb-spells.Item.ddbEnervation14I";
const CAST = "saveEnervationII";
const DRAIN = "addBonuActiDrai1";
const FOE = "mmBanditCaptain0";
const TRIES = 20;
const FULL = 100;

// covers: on a failed save the caster heals half the necrotic dealt and keeps concentrating, a later drain heals half again;
// on a successful save the caster heals half of the halved damage and the engine ends the concentration.
// The foe's hit point maximum is raised to FULL for the run: dnd5e never lets a hit leave a creature above its maximum, so a
// foe set above it loses more than the damage rolled and its loss no longer measures the necrotic dealt.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const caster = await h.caster();
  const foe = await h.target(FOE);
  if (!caster || !foe) { h.expect(false, "the creatures could not be placed"); return; }
  const itemId = await h.give(caster, ITEM, { spell: true });
  await h.pause(1000);

  const actor = h.actorOf(caster);
  const foeActor = h.actorOf(foe);
  const maxHp = Number(await h.script(`const hp = ${actor}?.system?.attributes?.hp;
    return hp ? (hp.effectiveMax ?? hp.max) : null;`));
  const endConcentration = () => h.script(`await ${actor}?.endConcentration?.(); return true;`);
  const concentrating = () => h.hasStatus(caster, "concentrating");

  // The foe's maximum and current hit points, put back after the run; then both set to FULL before each use.
  const foeWas = await h.script(`const hp = ${foeActor}?.system?.attributes?.hp;
    return hp ? { max: hp.max, value: hp.value } : null;`);
  if (!foeWas) { h.expect(false, "the foe's hit points could not be read"); return; }
  ctx.restore(() => h.script(`await ${foeActor}?.update({ "system.attributes.hp.max": ${Number(foeWas.max)},
    "system.attributes.hp.value": ${Number(foeWas.value)} }); return true;`).catch(() => null));
  const fillFoe = () => h.script(`await ${foeActor}?.update({ "system.attributes.hp.max": ${FULL},
    "system.attributes.hp.value": ${FULL} }); const hp = ${foeActor}?.system?.attributes?.hp;
    return { max: hp?.effectiveMax ?? hp?.max, value: hp?.value };`);
  const filled = await fillFoe();
  h.log(`caster max hp ${maxHp}; foe max hp ${foeWas.max} raised to ${filled?.max}`);

  // One cast at a fresh state (no concentration, the caster at 1 HP, the foe at FULL of FULL), repeated until the foe's save
  // is `roll`. No slot is spent: tries are many, and dnd5e begins the concentration all the same.
  const castUntil = async (roll) => {
    for (let i = 1; i <= TRIES; i++) {
      await endConcentration();
      await h.pause(500);
      await h.setHp(caster, 1);
      await fillFoe();
      const done = await h.use({ caster, itemId, activityId: CAST, targets: [foe], consume: false });
      if (done.outcome(foe) === roll) return done;
    }
    h.expect(false, `no ${roll} in ${TRIES} tries (activity ${CAST})`);
    return null;
  };

  // What the foe lost from FULL and what the caster gained from `base` (its hit points before the use), once both settled.
  const exchange = async (done, base = 1) => {
    await h.until(async () => (await h.hp(foe)) < FULL, 12);
    const dealt = FULL - (await h.hp(foe));
    await h.until(async () => (await h.hp(caster)) > base, 12);
    await h.pause(800);
    const gained = (await h.hp(caster)) - base;
    const expected = Math.min(Math.floor(dealt / 2), Number.isFinite(maxHp) ? maxHp - base : Infinity);
    const applied = done?.of(foe)?.damage?.applied ?? null;
    return { dealt, gained, expected, applied };
  };

  // 1. A failed save: full necrotic damage, half of it back to the caster, the concentration held.
  const failed = await castUntil("failedSave");
  if (!failed) return;
  const a = await exchange(failed);
  h.log(`failed save: foe lost ${a.dealt} (engine ${a.applied}), caster gained ${a.gained} (expected ${a.expected})`);
  h.expect(a.dealt > 0 && a.gained === a.expected, "check 1: on a failed save the caster regains half the necrotic dealt");
  await h.pause(1500);
  h.expect(await concentrating(), "check 2: after a failed save the caster still concentrates on the spell");

  // 2. The drain activity on the same foe while the spell holds: half of its damage back to the caster. A damage activity
  // used through the connector rolls its damage only when asked (`rollDamage`): without it the resolution waits for a roll.
  // The caster's hit points are NOT set back to 1 here: lowering them while it concentrates is a loss of hit points, dnd5e
  // asks a concentration save for it (DC 10 for the 10 HP regained in step 1), and a failed one ends the spell before the
  // drain is even used. The gain is measured from the hit points the caster has now.
  const drainBase = Number(await h.hp(caster));
  await fillFoe();
  const drained = await ctx.use({ tokenId: caster.id, itemId, activityId: DRAIN, targetTokenIds: [foe.id], consume: false,
    rollDamage: true });
  if (drained?.used === false || !drained?.usageMessageId) {
    throw new Error(`the use of activity ${DRAIN} was refused (${drained?.reason ?? drained?.error ?? "no usage message"})`);
  }
  const drainRes = await ctx.settle(drained.usageMessageId, { timeoutMs: 45000 });
  const drainOf = (token) => (drainRes?.targets ?? []).find((x) => typeof x?.token === "string"
    && x.token.endsWith(`.Token.${token.id}`)) ?? null;
  const b = await exchange({ of: drainOf }, drainBase);
  h.log(`drain: step ${drainRes?.step}, foe lost ${b.dealt} (engine ${b.applied}), caster gained ${b.gained} (expected ${b.expected})`);
  h.expect(b.dealt > 0 && b.gained === b.expected && (await concentrating()),
    "check 3: the drain heals the caster by half its necrotic damage, and the concentration holds");

  // 3. A successful save: half damage, half of that back, and the engine ends the concentration.
  const saved = await castUntil("savedSave");
  if (!saved) return;
  const since = saved.used.usageMessageId;
  const c = await exchange(saved);
  h.log(`saved: foe lost ${c.dealt} (engine ${c.applied}), caster gained ${c.gained} (expected ${c.expected})`);
  h.expect(c.dealt > 0 && c.gained === c.expected, "check 4: on a successful save the caster regains half the damage taken");
  const endedFlag = (m) => m?.flags?.["dnd5e-combat"]?.ended?.reason === "unaffected";
  let ended = null;
  await h.until(async () => !!(ended = (await ctx.messagesSince(since)).find(endedFlag)) && !(await concentrating()), 12);
  h.log(`saved: ending message ${ended ? ended.id : "none"}, concentrating ${await concentrating()}`);
  h.expect(!!ended && !(await concentrating()), "check 5: a successful save ends the spell's concentration");
});
