// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./rhw-monster-cthulhu-bonus-warp.json", { with: { type: "json" } })).default;
// The monster placed from its compendium actor; its feature is its own embedded item
// (Compendium.dnd-ravenloft-horrors-within.actors.Actor.rhwCthulhu000000.Item.GSx10MvvKK9gPDxo).
const CREATURE = ["Compendium.dnd-ravenloft-horrors-within.actors.Actor.rhwCthulhu000000", "rhwCthulhu000000"];
const ITEM = "GSx10MvvKK9gPDxo";
const ACTIVITY = "To4WianQcO4caCR2";
// A Medium foe the Prone rider may take, and a Huge one it may not.
const SMALL = "mmBanditCaptain0";
const BIG = "mmGiantApe000000";

// covers: on a failed Strength save a Medium foe ends up Prone, while a Huge foe that also fails takes the damage
// and stays standing. Without the rule the item's data lays Prone on the Huge foe as well.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const cast = await h.cast({ creature: CREATURE }, { near: "Lanceur", disposition: -1 });
  const creature = cast?.creature;
  const others = creature ? await h.cast({ small: SMALL, big: BIG }, { near: "Cible", disposition: 1 }) : null;
  const { small, big } = others ?? {};
  if (!creature || !small || !big) { h.expect(false, "the creatures could not be placed"); return; }
  await h.pause(1000);

  // The burst is an area: it is laid over each foe's own squares in turn (the runner places the zone the engine would ask for).
  const useOn = async (foe) => ({ caster: creature, itemId: ITEM, activityId: ACTIVITY, targets: [foe], consume: false,
    area: { shape: "rectangle", ...(await ctx.box(foe)) } });

  // 1. The Medium foe fails its save: it is knocked Prone.
  const one = await h.useUntil("failedSave", await useOn(small), small);
  if (!one) return;
  const down = await h.until(() => h.hasStatus(small, "prone"), 8);
  h.log(`medium foe after a failed save: prone ${down}, hit points ${await h.hp(small)}`);
  h.expect(down, "check 1: a Medium creature that fails the save is Prone");

  // 2. The Huge foe fails its save: it takes the damage but is not knocked Prone.
  const two = await h.useUntil("failedSave", await useOn(big), big);
  if (!two) return;
  const fell = await h.until(() => h.hasStatus(big, "prone"), 8);
  h.log(`huge foe after a failed save: prone ${fell}, hit points ${await h.hp(big)}`);
  h.expect(!fell, "check 2: a Huge creature that fails the save is not Prone");
});
