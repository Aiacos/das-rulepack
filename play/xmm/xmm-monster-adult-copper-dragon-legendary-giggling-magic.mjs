// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import(
  "./xmm-monster-adult-copper-dragon-legendary-giggling-magic.json", { with: { type: "json" } })).default;
// The dragon is placed from its compendium actor (its id, as the played monster scenarios do); the feature is its own embedded
// item (the id at the end of the item uuid).
const CREATURE = "mmAdultCopperDra";
const ITEM = "mmGigglingMagic0";
const ACTIVITY = "Ttrajc4RC5Ut7pkj";
const EFFECT = "kJRvXVPZ8vkRrrsa";

export default handWritten(json, async (h) => {
  const cast = await h.cast({ creature: CREATURE }, { near: "Lanceur", disposition: -1 });
  const creature = cast?.creature;
  const target = creature ? await h.target("mmBanditCaptain0") : null;
  if (!creature || !target) { h.expect(false, "the creature and its target could not be placed"); return; }
  await h.pause(1000);
  // A combat with the dragon first, then its target.
  await h.combat(creature, target);
  await h.pause(800);
  // The effect the save places: a copy of the item's own effect, told by its name.
  const name = await h.script(`const item = ${h.actorOf(creature)}?.items.get(${JSON.stringify(ITEM)});
    return item?.effects.get(${JSON.stringify(EFFECT)})?.name ?? null;`);
  const use = { caster: creature, itemId: ITEM, activityId: ACTIVITY, targets: [target], consume: false };

  // A successful save places nothing.
  const placedOnSave = await h.fresh(target);
  const saved = await h.useUntil("savedSave", use, target);
  await h.pause(1500);
  const afterSave = (await placedOnSave()).filter((e) => e.name === name).length;
  h.expect(!!name && !!saved && afterSave === 0, "check 1: on a savedSave the item's effect is not placed");

  // A failed save places the item's effect, which its activity does not link by itself.
  const placed = await h.fresh(target);
  const there = async () => (await placed()).some((e) => e.name === name);
  const failed = await h.useUntil("failedSave", use, target);
  const on = !!failed && (await h.until(there, 8));
  h.expect(!!name && on, "check 2: on a failedSave the item's effect is on the target");
  if (!on) return;

  // The target's own turn comes: by the item's data alone the effect would be gone at this point.
  await h.nextTurn();
  await h.pause(1500);
  h.expect(await there(), "check 3: at the start of the target's turn the effect is still there");

  // The target's turn ends and the dragon's begins: now the effect is over.
  await h.nextTurn();
  const gone = await h.until(async () => !(await there()), 12);
  h.expect(gone, "check 4: once the target's turn has ended the effect is gone");
});
