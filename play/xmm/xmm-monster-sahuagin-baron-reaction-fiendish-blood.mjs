// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import(
  "./xmm-monster-sahuagin-baron-reaction-fiendish-blood.json", { with: { type: "json" } })).default;
// The monster placed from Compendium.dnd-monster-manual.actors.Actor.mmSahuaginBaron0; its feature is its own embedded item
// (Compendium.dnd-monster-manual.actors.Actor.mmSahuaginBaron0.Item.mmFiendishBlood0).
const CREATURE = "mmSahuaginBaron0";
const ITEM = "mmFiendishBlood0";
const ACTIVITY = "9JNSVEpH1x9MUvsZ";
const EFFECT = "f8TOptCnqAuIyOYi";

// covers: a foe that fails the save carries the curse, which the rule makes end on a rest; while cursed, an Invisible condition
// put on the foe is suspended at once; a Short Rest ends the curse and the condition comes back. Without the rule the curse has no
// rest expiry, survives the rest, and the Invisible condition stays active throughout.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const cast = await h.cast({ creature: CREATURE }, { near: "Lanceur", disposition: -1 });
  const creature = cast?.creature;
  const target = creature ? await h.target("mmBanditCaptain0") : null;
  if (!creature || !target) { h.expect(false, "the creature and its target could not be placed"); return; }
  await h.pause(1000);
  const placed = await h.fresh(target);
  // The curse the item's save places: a copy of the item's own effect, told by its name.
  const name = await h.script(`const item = ${h.actorOf(creature)}?.items.get(${JSON.stringify(ITEM)});
    return item?.effects.get(${JSON.stringify(EFFECT)})?.name ?? null;`);
  const curse = async () => (await placed()).find((e) => e.name === name) ?? null;
  // The save is an area: it is laid over the target's own square (the runner places the zone the engine would ask for).
  const area = { shape: "rectangle", ...(await ctx.box(target)) };
  const done = await h.useUntil("failedSave", { caster: creature, itemId: ITEM, activityId: ACTIVITY, targets: [target],
    consume: false, area }, target);
  const on = !!done && (await h.until(async () => !!(await curse()), 8));
  h.expect(!!name && on, "check 1: on a failed save the curse is on the target");
  if (!on) return;

  // The rest expiry the rule writes on the placed curse (dnd5e's own duration.expiry), read on the live actor.
  const cursedId = (await curse())?._id ?? (await curse())?.id;
  const expiry = await h.script(`const e = ${h.actorOf(target)}?.effects.get(${JSON.stringify(cursedId)});
    return e?.duration?.expiry ?? e?._source?.duration?.expiry ?? null;`);
  h.log(`curse ${cursedId}: expiry ${expiry}`);
  h.expect(expiry === "shortRest", "check 2: the curse ends when its bearer finishes a rest");

  // The cursed target turns Invisible: the engine suspends that condition at once.
  await h.status(target, "invisible");
  await h.pause(1500);
  const veiled = !(await h.hasStatus(target, "invisible"));
  h.expect(veiled, "check 3: while cursed, the target does not benefit from the Invisible condition");

  // The target finishes a Short Rest: the curse ends with it, and the Invisible condition is active again.
  await ctx.engine("shortRest", { tokenId: target.id });
  const gone = await h.until(async () => !(await curse()), 12);
  const back = gone && (await h.until(() => h.hasStatus(target, "invisible"), 12));
  h.expect(gone && back, "check 4: a Short Rest ends the curse, and the Invisible condition applies again");
});
