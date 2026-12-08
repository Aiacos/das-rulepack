// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./xdmg-item-potion-of-fire-breath.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.dnd-dungeon-masters-guide.equipment.Item.dmgPotionOfFireB";
const BREATHE = "tDobVPzjRHCozb5g";
const DRINK = "vnfADTiSU1nsTJSe";

// covers: before the potion is drunk, the breath is stopped by the engine's not-empty warning and no breath is spent;
// once the potion's one use is spent by drinking it, that warning no longer comes.
export default handWritten(json, async (h) => {
  const drinker = await h.caster();
  const actor = h.actorOf(drinker);
  const itemId = await h.give(drinker, ITEM);
  await h.pause(1000);
  const item = `${actor}.items.get(${JSON.stringify(itemId)})`;
  const potionLeft = async () => h.script(`return Number(${item}?.system?.uses?.value ?? -1);`);
  const breathsSpent = async () => h.script(
    `return Number(${item}?.system?.activities?.get(${JSON.stringify(BREATHE)})?.uses?.spent ?? -1);`);
  const closeLegality = () => h.script(`for (const app of [...foundry.applications.instances.values()]) {
      if (app.rendered && app.options?.classes?.includes("dnd5e-combat-legality")) await app.close(); }
    return true;`);

  // Not drunk yet (the potion's use still there): used as a player would, the breath meets the not-empty warning.
  const before = await potionLeft();
  await h.playerUse({ caster: drinker, itemId, activityId: BREATHE });
  const warnedFull = await h.warned("notEmpty");
  await h.pause(1500);
  const spentFull = await breathsSpent();
  h.log(`undrunk: potion uses ${before}, warned ${warnedFull}, breaths spent ${spentFull}`);
  h.expect(before === 1 && warnedFull && spentFull === 0,
    "check 1: before drinking, the breath is stopped by the not-empty warning and no breath is spent");
  await closeLegality();

  // Drunk: the Drink activity (a utility with nothing to resolve) spends the potion's one use.
  await h.ctx.use({ tokenId: drinker.id, itemId, activityId: DRINK, targetTokenIds: [] });
  const drunk = await h.until(async () => (await potionLeft()) === 0, 12);
  await h.playerUse({ caster: drinker, itemId, activityId: BREATHE });
  const warnedEmpty = await h.warned("notEmpty", 8);
  h.log(`drunk: ${drunk}, warned ${warnedEmpty}`);
  await closeLegality();
  h.expect(warnedFull && drunk && !warnedEmpty, "check 2: once the potion is drunk, the not-empty warning no longer comes");
});
