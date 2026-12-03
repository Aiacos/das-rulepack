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
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const caster = await h.caster();
  const foe = await h.target(FOE);
  if (!caster || !foe) { h.expect(false, "the creatures could not be placed"); return; }
  const itemId = await h.give(caster, ITEM, { spell: true });
  await h.pause(1000);

  const actor = h.actorOf(caster);
  const maxHp = Number(await h.script(`const hp = ${actor}?.system?.attributes?.hp;
    return hp ? (hp.effectiveMax ?? hp.max) : null;`));
  const endConcentration = () => h.script(`await ${actor}?.endConcentration?.(); return true;`);
  const concentrating = () => h.hasStatus(caster, "concentrating");
  h.log(`caster max hp ${maxHp}`);

  // One cast at a fresh state (no concentration, the caster at 1 HP, the foe at 100), repeated until the foe's save is `roll`.
  const castUntil = async (roll) => {
    for (let i = 1; i <= TRIES; i++) {
      await endConcentration();
      await h.pause(500);
      await h.setHp(caster, 1);
      await h.setHp(foe, FULL);
      const done = await h.use({ caster, itemId, activityId: CAST, targets: [foe] });
      if (done.outcome(foe) === roll) return done;
    }
    h.expect(false, `no ${roll} in ${TRIES} tries (activity ${CAST})`);
    return null;
  };

  // What the foe lost from FULL and what the caster gained from 1, once both have settled.
  const exchange = async () => {
    await h.until(async () => (await h.hp(foe)) < FULL, 12);
    const dealt = FULL - (await h.hp(foe));
    await h.until(async () => (await h.hp(caster)) > 1, 12);
    await h.pause(800);
    const gained = (await h.hp(caster)) - 1;
    const expected = Math.min(Math.floor(dealt / 2), Number.isFinite(maxHp) ? maxHp - 1 : Infinity);
    return { dealt, gained, expected };
  };

  // 1. A failed save: full necrotic damage, half of it back to the caster, the concentration held.
  const failed = await castUntil("failedSave");
  if (!failed) return;
  const a = await exchange();
  h.log(`failed save: foe lost ${a.dealt}, caster gained ${a.gained} (expected ${a.expected})`);
  h.expect(a.dealt > 0 && a.gained === a.expected, "check 1: on a failed save the caster regains half the necrotic dealt");
  await h.pause(1500);
  h.expect(await concentrating(), "check 2: after a failed save the caster still concentrates on the spell");

  // 2. The drain activity on the same foe while the spell holds: half of its damage back to the caster.
  await h.setHp(caster, 1);
  await h.setHp(foe, FULL);
  await h.use({ caster, itemId, activityId: DRAIN, targets: [foe] });
  const b = await exchange();
  h.log(`drain: foe lost ${b.dealt}, caster gained ${b.gained} (expected ${b.expected})`);
  h.expect(b.dealt > 0 && b.gained === b.expected && (await concentrating()),
    "check 3: the drain heals the caster by half its necrotic damage, and the concentration holds");

  // 3. A successful save: half damage, half of that back, and the engine ends the concentration.
  const saved = await castUntil("savedSave");
  if (!saved) return;
  const since = saved.used.usageMessageId;
  const c = await exchange();
  h.log(`saved: foe lost ${c.dealt}, caster gained ${c.gained} (expected ${c.expected})`);
  h.expect(c.dealt > 0 && c.gained === c.expected, "check 4: on a successful save the caster regains half the damage taken");
  const endedFlag = (m) => m?.flags?.["dnd5e-combat"]?.ended?.reason === "unaffected";
  let ended = null;
  await h.until(async () => !!(ended = (await ctx.messagesSince(since)).find(endedFlag)) && !(await concentrating()), 12);
  h.log(`saved: ending message ${ended ? ended.id : "none"}, concentrating ${await concentrating()}`);
  h.expect(!!ended && !(await concentrating()), "check 5: a successful save ends the spell's concentration");
});
