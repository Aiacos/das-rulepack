// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import(
  "./rhw-monster-ez-davenir-bonus-curse-of-the-all-seeing-eye.json", { with: { type: "json" } })).default;
// The monster is placed from its compendium actor; the curse is its own embedded item (the id at the end of the item uuid
// Compendium.dnd-ravenloft-horrors-within.actors.Actor.rhwEzdAvenir0000.Item.lQejcNiAniKkjxS1).
const CREATURE = ["Compendium.dnd-ravenloft-horrors-within.actors.Actor.rhwEzdAvenir0000", "rhwEzdAvenir0000"];
const ITEM = "lQejcNiAniKkjxS1";
const ACTIVITY = "NcSG2KonlusfZLFX";
const FIRST = "mmKnight00000000";
const SECOND = "mmOgre0000000000";
// The engine asks which damage type: with this many options its window shows a list and one button that confirms it.
const ANSWER = `const list = document.querySelector("select.dnd5e-combat-choice-list");
  if (list) {
    list.value = "0";
    const ok = list.closest("form, dialog, .application")?.querySelector('[data-action="list"]');
    if (!ok) return false;
    ok.click();
    return true;
  }
  const b = document.querySelector('[data-action="pick0"]');
  if (!b) return false;
  b.click();
  return true;`;

// covers: the curse lands on a knight on a failed save; used next on an ogre, the ogre is cursed and the knight's curse is gone.
export default handWritten(json, async (h) => {
  const cast = await h.cast({ ez: CREATURE }, { near: "Lanceur", disposition: -1 });
  const ez = cast?.ez;
  const others = ez ? await h.cast({ first: FIRST, second: SECOND }, { near: "Cible", disposition: 1 }) : null;
  const { first, second } = others ?? {};
  if (!ez || !first || !second) { h.expect(false, "the creatures could not be placed"); return; }
  await h.pause(1000);
  const curses = async (token) => (await h.effects(token)).filter((e) => !e.disabled && (e.statuses ?? []).includes("cursed"));
  // The engine's question is answered for as long as the curse is being tried.
  const cursing = async (token) => {
    let asking = true;
    const answering = (async () => {
      while (asking) {
        await h.pause(500);
        await h.script(ANSWER);
      }
    })();
    const done = await h.useUntil("failedSave", { caster: ez, itemId: ITEM, activityId: ACTIVITY, targets: [token], consume: false },
      token);
    const on = !!done && (await h.until(async () => (await curses(token)).length === 1, 30));
    asking = false;
    await answering;
    return on;
  };

  // First use: the knight fails its save and is cursed.
  const firstCursed = await cursing(first);
  const firstIds = new Set((await curses(first)).map((e) => e._id ?? e.id));
  h.log(`knight cursed: ${firstCursed} (${firstIds.size} effect)`);
  h.expect(firstCursed && firstIds.size === 1, "check 1: a failed save leaves one curse effect on the first creature");
  if (!firstCursed) return;

  // Second use, on the ogre: it is cursed, and the knight's curse ends.
  const secondCursed = await cursing(second);
  const firstFreed = await h.until(async () => !(await h.effects(first)).some((e) => firstIds.has(e._id ?? e.id)), 16);
  h.log(`ogre cursed: ${secondCursed}; knight's curse gone: ${firstFreed}`);
  h.expect(secondCursed && firstFreed, "check 2: used again on another creature, the curse lands there and the first one ends");
});
