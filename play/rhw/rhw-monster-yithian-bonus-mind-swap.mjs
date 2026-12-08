// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./rhw-monster-yithian-bonus-mind-swap.json", { with: { type: "json" } })).default;
// The Yithian is placed from its compendium actor (uuid first, bare id second, as the played monster scenarios do); the
// feature is its own embedded item, the id at the end of the input's item uuid
// (Compendium.dnd-ravenloft-horrors-within.actors.Actor.rhwYithian000000.Item.uQPa2pcKxMBowuP9).
const CREATURE = ["Compendium.dnd-ravenloft-horrors-within.actors.Actor.rhwYithian000000", "rhwYithian000000"];
const ITEM = "uQPa2pcKxMBowuP9";
const ACTIVITY = "obyN9zvNjxPw43W3";
const HELD = "85JrJnm2V1v8ByrJ";   // the item's Incapacitated effect: the possession
const DAZED = "JlZ1oQFInMVDgE5H";  // the item's Stunned effect: after the possession
// Two Humanoids and one Giant.
const FIRST = "mmBanditCaptain0";
const SECOND = "mmKnight00000000";
const GIANT = "mmOgre0000000000";

// covers: a Humanoid that fails is held without the stun, and is stunned once the hold ends; a Giant that fails gets
// nothing; a held Humanoid dropped to 0 HP is released without the stun.
export default handWritten(json, async (h) => {
  const cast = await h.cast({ creature: CREATURE }, { near: "Lanceur", disposition: -1 });
  const creature = cast?.creature;
  const others = creature ? await h.cast({ first: FIRST, second: SECOND, giant: GIANT }, { near: "Cible", disposition: 1 }) : null;
  const { first, second, giant } = others ?? {};
  if (!creature || !first || !second || !giant) { h.expect(false, "the creatures could not be placed"); return; }
  await h.pause(1000);

  // The names of the item's two effects, read on the placed Yithian's own item.
  const names = await h.script(`const item = ${h.actorOf(creature)}?.items.get(${JSON.stringify(ITEM)});
    return { held: item?.effects.get(${JSON.stringify(HELD)})?.name ?? null, dazed: item?.effects.get(${JSON.stringify(DAZED)})?.name ?? null };`);
  if (!names?.held || !names?.dazed) { h.expect(false, "the item's effects could not be read"); return; }
  const use = (target) => ({ caster: creature, itemId: ITEM, activityId: ACTIVITY, targets: [target], consume: false });
  const named = async (list, name) => (await list()).filter((e) => e.name === name);

  // 1. The bandit captain fails: the hold is on it, and the stun is not (the item's data would place both at once).
  const onFirst = await h.fresh(first);
  if (!(await h.useUntil("failedSave", use(first), first))) return;
  const held = await h.until(async () => (await named(onFirst, names.held)).length === 1, 12);
  h.log(`first humanoid after a failed save: held ${held}`);
  h.expect(held, "check 1: a Humanoid that fails the save carries the item's Incapacitated effect");
  if (!held) return;
  await h.pause(2000);
  const early = (await named(onFirst, names.dazed)).length;
  h.log(`first humanoid stunned while held: ${early}`);
  h.expect(early === 0, "check 2: the Stunned effect is not placed while the possession lasts");

  // 2. The Yithian leaves the body (the GM removes the hold): the stun follows.
  const holdId = (await named(onFirst, names.held))[0]?._id ?? (await named(onFirst, names.held))[0]?.id;
  await h.script(`await ${h.actorOf(first)}?.effects.get(${JSON.stringify(holdId)})?.delete(); return true;`);
  const stunned = await h.until(async () => (await named(onFirst, names.dazed)).length === 1, 12);
  h.log(`first humanoid after the hold ended: stunned ${stunned}`);
  h.expect(stunned, "check 3: when the hold ends the item's Stunned effect is placed on the former host");

  // 3. The ogre (a Giant) fails: no effect of the item reaches it.
  const onGiant = await h.fresh(giant);
  if (!(await h.useUntil("failedSave", use(giant), giant))) return;
  await h.pause(2500);
  const giantHeld = (await named(onGiant, names.held)).length + (await named(onGiant, names.dazed)).length;
  h.log(`giant after a failed save: item effects ${giantHeld}`);
  h.expect(giantHeld === 0, "check 4: a creature that is not a Humanoid gets none of the item's effects");

  // 4. The knight fails and is held, then its body drops to 0 HP: the hold ends and no stun follows.
  const onSecond = await h.fresh(second);
  if (!(await h.useUntil("failedSave", use(second), second))) return;
  const secondHeld = await h.until(async () => (await named(onSecond, names.held)).length === 1, 12);
  h.expect(secondHeld, "check 5: a second Humanoid that fails the save is held");
  if (!secondHeld) return;
  await h.hpThroughActor(second, 0);
  const released = await h.until(async () => (await named(onSecond, names.held)).length === 0, 16);
  await h.pause(2000);
  const after = (await named(onSecond, names.dazed)).length;
  h.log(`second humanoid at 0 HP: released ${released}, stunned ${after}`);
  h.expect(released && after === 0, "check 6: at 0 HP the host is released, and no stun follows");
});
