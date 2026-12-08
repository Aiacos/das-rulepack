// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./xdmg-item-tome-of-the-stilled-tongue.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.dnd-dungeon-masters-guide.equipment.Item.dmgTomeOfTheStil";
// The book's bonus-action power (a utility activity that spends its daily use).
const POWER = "0rgdvjQJsCN1p2Fa";
// A level 2 spell on the caster alone, no concentration (it stands for a spell written in the book).
const SPELL = "Compendium.dnd-players-handbook.spells.Item.phbsplSeeInvisib";
const SPELL_ACTIVITY = "dnd5eactivity000";

// covers: the power used holds a free cast on the bearer; a level 2 spell prepared with slots, cast next, spends no slot, and
// the hold is cleared.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const bearer = await h.caster();
  if (!bearer) { h.expect(false, "the caster could not be found"); return; }
  const actor = h.actorOf(bearer);
  const bookId = await h.give(bearer, ITEM);
  const spellId = await h.give(bearer, SPELL, { spell: true });
  await h.pause(800);
  // The book held and attuned, as its power asks.
  await h.script(`await ${actor}.items.get(${JSON.stringify(bookId)})?.update({ "system.equipped": true, "system.attuned": true });
    return true;`);
  // Whatever the run leaves of the engine's hold is taken away at the end.
  ctx.restore(() => h.script(`await ${actor}?.unsetFlag("dnd5e-combat", "freeCast"); return true;`).catch(() => {}));
  await h.script(`await ${actor}?.unsetFlag("dnd5e-combat", "freeCast"); return true;`);

  // The lent spell made a prepared spell cast with slots, one level 2 slot left and none of any other level (the caster's slots
  // are put back by the lending).
  await h.script(`await ${actor}.items.get(${JSON.stringify(spellId)})?.update({ "system.method": "spell", "system.prepared": 1 });
    return true;`);
  const levels = {};
  for (let n = 1; n <= 9; n++) {
    levels[`system.spells.spell${n}.override`] = n === 2 ? 1 : 0;
    levels[`system.spells.spell${n}.value`] = n === 2 ? 1 : 0;
  }
  await h.script(`await ${actor}.update(${JSON.stringify(levels)}); return true;`);
  await h.pause(800);
  const slot = () => h.script(`return Number(${actor}.system.spells.spell2?.value) || 0;`);
  const held = () => h.script(`return ${actor}?.getFlag("dnd5e-combat", "freeCast")?.item ?? null;`);
  // A utility with nothing to resolve does not settle: the use is made, its result read on the actor.
  const useOnce = async (itemId, activityId, extra = {}) => {
    const used = await ctx.use({ tokenId: bearer.id, itemId, activityId, targetTokenIds: [], ...extra });
    if (used?.usageMessageId) await ctx.settle(used.usageMessageId).catch(() => null);
    return used?.used !== false && !!used?.usageMessageId;
  };

  const opened = await useOnce(bookId, POWER, { consume: false });
  const holding = await h.until(async () => (await held()) === bookId, 16);
  h.log(`power used: ${opened}, hold: ${await held()}`);
  h.expect(opened && holding, "check 1: using the book's power leaves a free cast held on the bearer, named after the book");
  if (!holding) return;

  const before = await slot();
  const cast = await useOnce(spellId, SPELL_ACTIVITY);
  const cleared = await h.until(async () => (await held()) === null, 16);
  await h.pause(1000);
  const after = await slot();
  h.log(`spell cast: ${cast}, level 2 slots ${before} -> ${after}, hold after: ${await held()}`);
  h.expect(cast && before === 1 && after === 1, "check 2: the spell cast next spends no spell slot");
  h.expect(cast && cleared, "check 3: the cast takes the held free cast, and the hold is cleared");
});
