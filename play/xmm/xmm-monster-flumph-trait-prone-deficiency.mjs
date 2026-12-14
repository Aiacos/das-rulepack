// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./xmm-monster-flumph-trait-prone-deficiency.json", { with: { type: "json" } })).default;
// The monster is placed from its compendium actor (Compendium.dnd-monster-manual.actors.Actor.mmFlumph00000000); the trait is its
// own embedded item, the id at the end of the item uuid (...Item.mmProneDeficienc).
const CREATURE = "mmFlumph00000000";
const ITEM = "mmProneDeficienc";
// The trait's own Incapacitated effect (placed by its "Roll a Die" activity after an odd roll).
const EFFECT = "SUf1iDoWmclRnYZf";
const OTHER = "mmBanditCaptain0";

// covers: the trait's Incapacitated effect placed on the flumph is kept when its Dexterity save at the end of its turn fails,
// and ends when the save at the end of its next turn passes. The saves are forced (a large malus, then a large bonus), and the
// effect is placed as the item's own apply button would (the die roll on falling Prone is left to the table).
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const cast = await h.cast({ creature: CREATURE }, { near: "Lanceur", disposition: -1 });
  const flumph = cast?.creature;
  const other = flumph ? await h.target(OTHER) : null;
  if (!flumph || !other) { h.expect(false, "the creatures could not be placed"); return; }
  const actor = h.actorOf(flumph);
  await h.pause(1000);

  // The flumph's Dexterity saves forced; put back after the run.
  const was = await h.script(`return ${actor}?.system?.abilities?.dex?.bonuses?.save ?? "";`);
  ctx.restore(() => h.script(`await ${actor}.update({ "system.abilities.dex.bonuses.save": ${JSON.stringify(String(was ?? ""))} });
    return true;`).catch(() => null));
  const forceSave = (bonus) => h.script(`await ${actor}.update({ "system.abilities.dex.bonuses.save": ${JSON.stringify(bonus)} });
    return true;`);
  const INCAPACITATED = `return (${actor}?.effects?.contents ?? [])
    .filter((e) => !e.disabled && e.statuses?.has("incapacitated")).map((e) => e.id);`;
  const incapacitated = async () => (await h.script(INCAPACITATED)) ?? [];
  ctx.restore(() => h.script(`const a = ${actor}; const ids = (a?.effects?.contents ?? [])
    .filter((e) => e.statuses?.has("incapacitated")).map((e) => e.id);
    if (ids.length) await a.deleteEmbeddedDocuments("ActiveEffect", ids); return true;`).catch(() => null));
  const resaves = async (mark) => (await ctx.engineLog()).slice(mark)
    .filter((l) => /repeats the saving throw \(endOfTurn\)/.test(l)).length;

  // The other creature acts first, then the flumph.
  if (!(await h.combat(other, flumph))) return;
  await h.pause(800);
  await forceSave("-40");
  await h.pause(500);

  // Check 1: the trait's effect placed on the flumph (as the activity's apply button places it) makes it Incapacitated.
  const put = await ctx.engine("placeItemEffect", { tokenId: flumph.id, casterId: flumph.id, itemId: ITEM, effectId: EFFECT })
    .catch(() => null);
  const on = await h.until(async () => (await incapacitated()).length === 1, 10);
  h.log(`placed: ${JSON.stringify(put)}, incapacitated effects ${JSON.stringify(await incapacitated())}`);
  h.expect(on, "check 1: the trait's effect is on the flumph, Incapacitated");
  if (!on) return;

  // Check 2: the flumph's turn starts, then ends with its save forced to fail: the save is made, the effect stays.
  await h.nextTurn();
  await h.pause(1000);
  const mark = (await ctx.engineLog()).length;
  await h.nextTurn();
  const saved = await h.until(async () => (await resaves(mark)) > 0, 20);
  await h.pause(2500);
  const kept = (await incapacitated()).length;
  h.log(`first turn end: repeated save seen ${saved}, incapacitated effects ${kept}`);
  h.expect(saved && kept === 1, "check 2: at the end of the flumph's turn it saves again, fails, and stays Incapacitated");

  // Check 3: its next turn ends with the save forced to pass: the effect ends.
  await forceSave("+40");
  await h.pause(800);
  await h.nextTurn();
  await h.pause(1000);
  const mark2 = (await ctx.engineLog()).length;
  await h.nextTurn();
  const again = await h.until(async () => (await resaves(mark2)) > 0, 20);
  const freed = await h.until(async () => (await incapacitated()).length === 0, 20);
  h.log(`second turn end: repeated save seen ${again}, freed ${freed}`);
  h.expect(again && freed, "check 3: a passed save at the end of its next turn ends the Incapacitated effect");
});
