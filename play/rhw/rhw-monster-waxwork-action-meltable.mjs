// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import(
  "./rhw-monster-waxwork-action-meltable.json", { with: { type: "json" } })).default;
// The monster is placed from its compendium actor (its uuid, then its id, as the generated monster scenarios do); the feature is
// its own embedded item (the id at the end of the item uuid).
const ACTOR_UUID = "Compendium.dnd-ravenloft-horrors-within.actors.Actor.rhwWaxwork000000";
const CREATURE = "rhwWaxwork000000";
const ITEM = "qezDHCo0SVdY9OGu";
const EFFECT = "3R2OJyxpf7nK3yfG";
const OTHER = "mmBanditCaptain0";
const SAVE_MODES = /^system\.abilities\.(str|dex|con|int|wis|cha)\.save\.roll\.mode$/;

// covers: other damage places nothing; fire damage places the slowing effect with save Disadvantage, kept until the waxwork's turn ends.
export default handWritten(json, async (h) => {
  const cast = await h.cast({ creature: [ACTOR_UUID, CREATURE] }, { near: "Lanceur", disposition: -1 });
  const wax = cast?.creature;
  const other = wax ? await h.target(OTHER) : null;
  if (!wax || !other) { h.expect(false, "the creatures could not be placed"); return; }
  await h.pause(1000);
  // A combat with the other creature first, then the waxwork: the damage comes during the other creature's turn.
  await h.combat(other, wax);
  await h.pause(800);
  await h.setHp(wax, 100);
  const name = await h.script(`const item = ${h.actorOf(wax)}?.items.get(${JSON.stringify(ITEM)});
    return item?.effects.get(${JSON.stringify(EFFECT)})?.name ?? null;`);
  const hurt = (type) => h.script(`await ${h.actorOf(wax)}.applyDamage([{ value: 6, type: ${JSON.stringify(type)} }]);
    return true;`);
  const placed = await h.fresh(wax);
  const mine = async () => (await placed()).filter((e) => e.name === name);

  // Damage of another type places nothing.
  await hurt("bludgeoning");
  await h.pause(1500);
  h.expect(!!name && (await mine()).length === 0, "check 1: bludgeoning damage leaves the feature's effect off the waxwork");

  // Fire damage places the feature's effect on the waxwork itself.
  await hurt("fire");
  const on = await h.until(async () => (await mine()).length === 1, 10);
  h.expect(on, "check 2: fire damage puts the feature's effect on the waxwork");
  if (!on) return;
  // The changes of the placed copy, read on the waxwork's own actor (dnd5e keeps them under system.changes, else changes).
  const changes = (await h.script(`const e = ${h.actorOf(wax)}?.effects.find((x) => !x.disabled && x.name === ${JSON.stringify(name)});
    return (e?._source?.system?.changes ?? e?._source?.changes ?? []).map((c) => ({ key: c.key, value: String(c.value) }));`)) ?? [];
  const modes = changes.filter((c) => SAVE_MODES.test(String(c.key)) && String(c.value).trim() === "-1");
  h.log(`the placed effect carries ${modes.length} save roll-mode change(s) of ${changes.length}`);
  h.expect(modes.length === 6, "check 3: the effect gives Disadvantage on the saving throws of all six abilities");

  // The waxwork's own turn starts: by the item's data alone (one round, ending at a turn's start) the effect would be over.
  await h.nextTurn();
  await h.pause(1500);
  h.expect((await mine()).length === 1, "check 4: when the waxwork's turn starts the effect is still there");

  // The waxwork's turn ends: now it is gone.
  await h.nextTurn();
  const gone = await h.until(async () => (await mine()).length === 0, 12);
  h.expect(gone, "check 5: once the waxwork's turn has ended the effect is gone");
});
