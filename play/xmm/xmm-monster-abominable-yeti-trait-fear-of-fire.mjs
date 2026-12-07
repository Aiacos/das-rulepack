// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import(
  "./xmm-monster-abominable-yeti-trait-fear-of-fire.json", { with: { type: "json" } })).default;
// The monster is placed from its compendium actor (its id, as the played monster scenarios do); the trait is its own embedded
// item (the id at the end of the item uuid).
const CREATURE = "mmAbominableYeti";
const ITEM = "mmFearOfFire0000";
const EFFECT = "DlLIQcFMyuDN66X0";
const OTHER = "mmBanditCaptain0";
const ROLL_MODES = /^system\.abilities\.(str|dex|con|int|wis|cha)\.(attack|check)\.roll\.mode$/;

export default handWritten(json, async (h) => {
  const cast = await h.cast({ creature: CREATURE }, { near: "Lanceur", disposition: -1 });
  const yeti = cast?.creature;
  const other = yeti ? await h.target(OTHER) : null;
  if (!yeti || !other) { h.expect(false, "the creatures could not be placed"); return; }
  await h.pause(1000);
  // A combat with the other creature first, then the yeti: the damage comes during the other creature's turn.
  await h.combat(other, yeti);
  await h.pause(800);
  await h.setHp(yeti, 100);
  const name = await h.script(`const item = ${h.actorOf(yeti)}?.items.get(${JSON.stringify(ITEM)});
    return item?.effects.get(${JSON.stringify(EFFECT)})?.name ?? null;`);
  const hurt = (type) => h.script(`await ${h.actorOf(yeti)}.applyDamage([{ value: 6, type: ${JSON.stringify(type)} }]);
    return true;`);
  const placed = await h.fresh(yeti);
  const mine = async () => (await placed()).filter((e) => e.name === name);

  // Damage of another type places nothing.
  await hurt("bludgeoning");
  await h.pause(1500);
  const before = (await mine()).length;
  h.expect(!!name && before === 0, "check 1: bludgeoning damage leaves the trait's effect off the yeti");

  // Fire damage places the trait's effect on the yeti itself, with Disadvantage on its attack rolls and ability checks.
  await hurt("fire");
  const on = await h.until(async () => (await mine()).length === 1, 10);
  h.expect(on, "check 2: fire damage puts the trait's effect on the yeti");
  if (!on) return;
  // The changes of the placed copy, read on the yeti's own actor (dnd5e keeps them under system.changes, else changes).
  const changes = (await h.script(`const e = ${h.actorOf(yeti)}?.effects.find((x) => !x.disabled && x.name === ${JSON.stringify(name)});
    return (e?._source?.system?.changes ?? e?._source?.changes ?? []).map((c) => ({ key: c.key, value: String(c.value) }));`)) ?? [];
  const modes = changes.filter((c) => ROLL_MODES.test(String(c.key)) && String(c.value).trim() === "-1");
  h.log(`the placed effect carries ${modes.length} roll-mode change(s) of ${changes.length}`);
  h.expect(modes.length === 12, "check 3: the effect gives Disadvantage on the attack rolls and checks of all six abilities");

  // The yeti's own turn starts: by the item's data alone (one turn, ending at a turn's start) the effect would be over.
  await h.nextTurn();
  await h.pause(1500);
  h.expect((await mine()).length === 1, "check 4: when the yeti's turn starts the effect is still there");

  // The yeti's turn ends: now it is gone.
  await h.nextTurn();
  const gone = await h.until(async () => (await mine()).length === 0, 12);
  h.expect(gone, "check 5: once the yeti's turn has ended the effect is gone");
});
