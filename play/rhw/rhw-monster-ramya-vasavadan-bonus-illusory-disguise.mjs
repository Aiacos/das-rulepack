// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import(
  "./rhw-monster-ramya-vasavadan-bonus-illusory-disguise.json", { with: { type: "json" } })).default;
// The monster is placed from its actor, its own feature used
// (Compendium.dnd-ravenloft-horrors-within.actors.Actor.rhwRamyaVasavada.Item.87Im8T56aRP1Orly).
const CREATURE = "Compendium.dnd-ravenloft-horrors-within.actors.Actor.rhwRamyaVasavada";
const ITEM = "87Im8T56aRP1Orly";
const ACTIVITY = "23KKdtNkXWeeUrXZ";
const EFFECT = "q7Dlvc0CvkhxS34Z";
const ABILITIES = ["str", "dex", "con", "int", "wis", "cha"];

// covers: a creature that fails the burst's save is Frightened, and the placed fear carries Disadvantage on all six saves.
export default handWritten(json, async (h) => {
  const cast = await h.cast({ creature: CREATURE }, { near: "Lanceur", disposition: -1 });
  const creature = cast?.creature;
  const target = await h.target("mmBanditCaptain0");
  if (!creature || !target) { h.expect(false, "the creature and its target could not be placed"); return; }
  await h.pause(1000);
  const placed = await h.fresh(target);
  // The effect the activity places: a copy of the item's own effect, told by its name.
  const name = await h.script(`const item = ${h.actorOf(creature)}?.items.get(${JSON.stringify(ITEM)});
    return item?.effects.get(${JSON.stringify(EFFECT)})?.name ?? null;`);
  const mine = async () => (await placed()).filter((e) => e.name === name);
  const there = async () => (await mine()).length > 0;
  // The burst is an area around the creature: it is laid over the target's own square (the runner places the zone).
  const area = { shape: "rectangle", ...(await h.ctx.box(target)) };
  const done = await h.useUntil("failedSave", { caster: creature, itemId: ITEM, activityId: ACTIVITY, targets: [target],
    consume: false, area }, target);
  const on = !!done && (await h.until(there, 8));
  h.expect(!!name && on && (await h.hasStatus(target, "frightened")), "check 1: on a failed save the target is Frightened");
  if (!on) return;

  // The fear carries Disadvantage on every saving throw: one roll-mode change per ability.
  const changes = (await mine()).flatMap((e) => e.system?.changes ?? e.changes ?? []);
  h.log(`fear changes: ${JSON.stringify(changes.map((c) => [c.key, String(c.value)]))}`);
  const lowered = ABILITIES.every((a) => changes.some((c) => c.key === `system.abilities.${a}.save.roll.mode`
    && Number(c.value) === -1));
  h.expect(lowered, "check 2: the fear gives Disadvantage on all six saving throws");
});
