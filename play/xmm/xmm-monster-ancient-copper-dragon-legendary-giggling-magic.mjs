// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import(
  "./xmm-monster-ancient-copper-dragon-legendary-giggling-magic.json", { with: { type: "json" } })).default;
// The monster is placed from its actor (Compendium.dnd-monster-manual.actors.Actor.mmAncientCopperD), its own feature used
// (Compendium.dnd-monster-manual.actors.Actor.mmAncientCopperD.Item.mmGigglingMagic0).
const CREATURE = "mmAncientCopperD";
const ITEM = "mmGigglingMagic0";
const ACTIVITY = "Ttrajc4RC5Ut7pkj";
const EFFECT = "3W5EIHf9CRJQ3NyK";

export default handWritten(json, async (h) => {
  const cast = await h.cast({ creature: CREATURE }, { near: "Lanceur", disposition: -1 });
  const creature = cast?.creature;
  const target = await h.target("mmBanditCaptain0");
  if (!creature || !target) { h.expect(false, "the creature and its target could not be placed"); return; }
  await h.pause(1000);
  // A combat with the creature first, then its target.
  await h.combat(creature, target);
  await h.pause(800);
  const placed = await h.fresh(target);
  // The item's own effect, told by its name: the save activity of the data cites none, the rule links it.
  const name = await h.script(`const item = ${h.actorOf(creature)}?.items.get(${JSON.stringify(ITEM)});
    return item?.effects.get(${JSON.stringify(EFFECT)})?.name ?? null;`);
  const mine = async () => (await placed()).filter((e) => e.name === name);
  const there = async () => (await mine()).length > 0;
  const done = await h.useUntil("failedSave", { caster: creature, itemId: ITEM, activityId: ACTIVITY, targets: [target],
    consume: false }, target);
  const on = !!done && (await h.until(there, 8));
  h.expect(!!name && on, "check 1: on a failed save the item's effect is on the target");
  if (!on) return;

  // The penalty die is a d8, not the d6 of the data.
  const changes = (await mine()).flatMap((e) => e.system?.changes ?? e.changes ?? []);
  const values = changes.map((c) => String(c.value).replace(/\s+/g, ""));
  h.log(`penalty changes: ${JSON.stringify(values)}`);
  h.expect(values.length === 5 && values.every((v) => v === "-1d8"), "check 2: every penalty of the effect is a d8");

  // The target's own turn comes: by the item's data alone the effect would be gone at this point.
  await h.nextTurn();
  await h.pause(1500);
  h.expect(await there(), "check 3: at the start of the target's turn the effect is still there");

  // The target's turn ends and the creature's begins: now the effect is over.
  await h.nextTurn();
  const gone = await h.until(async () => !(await there()), 12);
  h.expect(gone, "check 4: once the target's turn has ended the effect is gone");
});
