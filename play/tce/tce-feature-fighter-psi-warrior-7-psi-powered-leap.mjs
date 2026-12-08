// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./tce-feature-fighter-psi-warrior-7-psi-powered-leap.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.dnd-tashas-cauldron.tcoe-character-options.Item.tcoePsipoweredLe";
const PAID = "2H3JFDOVAoderq89";

// covers: with the feature's free use unspent, the die-paid activity is stopped by the engine's not-empty warning and the
// free use stays; with the free use spent, that warning no longer comes.
export default handWritten(json, async (h) => {
  const fighter = await h.caster();
  if (!fighter) { h.expect(false, "the caster could not be placed"); return; }
  const actor = h.actorOf(fighter);
  const itemId = await h.give(fighter, ITEM);
  await h.pause(1000);
  const item = `${actor}.items.get(${JSON.stringify(itemId)})`;
  const spent = async () => h.script(`return Number(${item}?.system?.uses?.spent ?? -1);`);
  const closeLegality = () => h.script(`for (const app of [...foundry.applications.instances.values()]) {
      if (app.rendered && app.options?.classes?.includes("dnd5e-combat-legality")) await app.close(); }
    return true;`);

  // The free use unspent: the paid activity, used as a player would, meets the engine's "use anyway?" window.
  await h.script(`await ${item}.update({ "system.uses.spent": 0 }); return true;`);
  await h.pause(800);
  await h.playerUse({ caster: fighter, itemId, activityId: PAID });
  const warnedFull = await h.warned("notEmpty");
  await h.pause(1500);
  const afterFull = await spent();
  h.log(`free use unspent: warned ${warnedFull}, spent ${afterFull}`);
  h.expect(warnedFull && afterFull === 0,
    "check 1: with the free use left the paid leap is stopped by the not-empty warning and the free use is untouched");
  await closeLegality();

  // The free use spent: the same paid use no longer meets that warning.
  await h.script(`const it = ${item}; await it.update({ "system.uses.spent": Number(it.system.uses.max) || 1 }); return true;`);
  await h.pause(800);
  await h.playerUse({ caster: fighter, itemId, activityId: PAID });
  const warnedEmpty = await h.warned("notEmpty", 8);
  h.log(`free use spent: warned ${warnedEmpty}`);
  await closeLegality();
  h.expect(warnedFull && !warnedEmpty, "check 2: with the free use spent the not-empty warning does not come");
});
