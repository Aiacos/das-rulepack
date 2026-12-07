// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./xge-feature-fighter-arcane-archer-15-ever-ready-shot.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.world.ddb-base-world-ddb-classes.Item.ZS1FxynTfebmXMt2";
const POOL = "Compendium.world.ddb-base-world-ddb-classes.Item.xEvPn9UiS2oqgsAy";
const REGAIN = "utilityEvShclass";

// covers: with Arcane Shot uses left, the regain activity is stopped by the engine's not-empty warning and nothing changes;
// with the pool spent, that warning no longer comes.
export default handWritten(json, async (h) => {
  const archer = await h.caster();
  const actor = h.actorOf(archer);
  const poolId = await h.give(archer, POOL);
  const itemId = await h.give(archer, ITEM);
  await h.pause(1000);
  const pool = `${actor}.items.get(${JSON.stringify(poolId)})`;
  const spent = async () => h.script(`return Number(${pool}?.system?.uses?.spent ?? -1);`);
  const closeLegality = () => h.script(`for (const app of [...foundry.applications.instances.values()]) {
      if (app.rendered && app.options?.classes?.includes("dnd5e-combat-legality")) await app.close(); }
    return true;`);

  // The pool full (nothing spent): used as a player would, the regain meets the engine's "use anyway?" window for uses left.
  await h.script(`await ${pool}.update({ "system.uses.spent": 0 }); return true;`);
  await h.pause(800);
  await h.playerUse({ caster: archer, itemId, activityId: REGAIN });
  const warnedFull = await h.warned("notEmpty");
  await h.pause(1500);
  const afterFull = await spent();
  h.log(`pool full: warned ${warnedFull}, spent ${afterFull}`);
  h.expect(warnedFull && afterFull === 0,
    "check 1: with Arcane Shot uses left the regain is stopped by the not-empty warning and the pool is unchanged");
  await closeLegality();

  // The pool spent to its maximum: the same use no longer meets that warning.
  await h.script(`const it = ${pool}; await it.update({ "system.uses.spent": Number(it.system.uses.max) || 2 }); return true;`);
  await h.pause(800);
  await h.playerUse({ caster: archer, itemId, activityId: REGAIN });
  const warnedEmpty = await h.warned("notEmpty", 8);
  h.log(`pool empty: warned ${warnedEmpty}`);
  await closeLegality();
  h.expect(warnedFull && !warnedEmpty, "check 2: with no Arcane Shot use left the not-empty warning does not come");
});
