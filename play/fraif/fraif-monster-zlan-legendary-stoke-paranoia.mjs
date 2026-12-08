// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import(
  "./fraif-monster-zlan-legendary-stoke-paranoia.json", { with: { type: "json" } })).default;
// Zlan is placed from its compendium actor (uuid first, bare id second, as the generated monster scenarios do); the feature is
// its own embedded item (the id at the end of the input's item uuid).
const CREATURE = ["Compendium.dnd-adventures-faerun.actors.Actor.aifZlan000000000", "aifZlan000000000"];
const ITEM = "8rKGjLScrbdZJ9YW";
const ACTIVITY = "Xi4VfSJc6OACgri5";
const EFFECT = "A4wapI2761h7oSgn";
const VICTIM = "mmBanditCaptain0";

export default handWritten(json, async (h) => {
  const cast = await h.cast({ creature: CREATURE }, { near: "Lanceur", disposition: -1 });
  const creature = cast?.creature;
  const victim = creature ? await h.target(VICTIM) : null;
  if (!creature || !victim) { h.expect(false, "the creatures could not be placed"); return; }
  await h.pause(1000);
  // A combat with Zlan first, then its victim.
  await h.combat(creature, victim);
  await h.pause(800);
  // The effect the failed save places: a copy of the item's own Charmed effect, told by its name.
  const name = await h.script(`const item = ${h.actorOf(creature)}?.items.get(${JSON.stringify(ITEM)});
    return item?.effects.get(${JSON.stringify(EFFECT)})?.name ?? null;`);
  const placed = await h.fresh(victim);
  const there = async () => (await placed()).some((e) => e.name === name);

  // A failed save: the item's own data places the Charmed effect for one minute.
  const failed = await h.useUntil("failedSave", { caster: creature, itemId: ITEM, activityId: ACTIVITY, targets: [victim],
    consume: false }, victim);
  const on = !!name && !!failed && (await h.until(there, 8));
  h.log(`after the failed save: Charmed ${await h.hasStatus(victim, "charmed")}`);
  h.expect(on, "check 1: on a failedSave the item's Charmed effect is on the victim");
  if (!on) return;

  // Zlan is hurt but standing: nothing ends the charm early.
  await h.setHp(creature, 1);
  await h.pause(2000);
  h.expect(await there(), "check 2: with Zlan above 0 HP the charm stays on the victim");

  // Zlan drops to 0 HP: the charm ends at once, long before its minute is over.
  await h.hpThroughActor(creature, 0);
  const gone = await h.until(async () => !(await there()), 12);
  h.log(`after Zlan dropped to 0 HP: Charmed ${await h.hasStatus(victim, "charmed")}`);
  h.expect(gone, "check 3: once Zlan is at 0 HP the charm is gone from the victim");
});
