// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import(
  "./rhw-monster-shoggoth-action-suction-burst.json", { with: { type: "json" } })).default;
// The monster is placed from its actor (Compendium.dnd-ravenloft-horrors-within.actors.Actor.rhwShoggoth00000), its own
// feature used (Compendium.dnd-ravenloft-horrors-within.actors.Actor.rhwShoggoth00000.Item.tU1l51Dhxm0OMgFS).
const CREATURE = "Compendium.dnd-ravenloft-horrors-within.actors.Actor.rhwShoggoth00000";
const ITEM = "tU1l51Dhxm0OMgFS";
const ACTIVITY = "3IpX2jcPVu1OXaVk";
const EFFECT = "wpXDGfPuQMjlX3nY";

export default handWritten(json, async (h) => {
  const cast = await h.cast({ creature: CREATURE }, { near: "Lanceur", disposition: -1 });
  const creature = cast?.creature;
  const target = await h.target("mmBanditCaptain0");
  if (!creature || !target) { h.expect(false, "the creature and its target could not be placed"); return; }
  await h.pause(1000);
  // A combat with the shoggoth first, then its target: the burst is used on the shoggoth's turn.
  await h.combat(creature, target);
  await h.pause(800);
  const placed = await h.fresh(target);
  // The item's own effect, told by its name (a use places a copy whose origin is the monster's item).
  const name = await h.script(`const item = ${h.actorOf(creature)}?.items.get(${JSON.stringify(ITEM)});
    return item?.effects.get(${JSON.stringify(EFFECT)})?.name ?? null;`);
  const mine = async () => (await placed()).filter((e) => e.name === name);
  const there = async () => (await mine()).length > 0;
  const done = await h.useUntil("failedSave", { caster: creature, itemId: ITEM, activityId: ACTIVITY, targets: [target],
    consume: false }, target);
  const on = !!done && (await h.until(there, 8));
  h.expect(!!name && on && (await h.hasStatus(target, "stunned")), "check 1: on a failed save the target carries the stunning effect");
  if (!on) return;

  // The target's own turn starts: the item's data alone (one round, ending at a turn start) would have dropped it here.
  await h.nextTurn();
  await h.pause(1500);
  h.expect(await there(), "check 2: at the start of the target's turn the effect is still there");

  // The target's turn ends and the shoggoth's begins: now the effect is over.
  await h.nextTurn();
  const gone = await h.until(async () => !(await there()), 12);
  h.expect(gone, "check 3: once the target's turn has ended the effect is gone");
});
