// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./xphb-feature-wizard-diviner-6-expert-divination.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.dnd-players-handbook.classes.Item.phbwzdExpertDivi";
// A level 2 Divination spell on the caster alone, no concentration, no ritual.
const SPELL = "Compendium.dnd-players-handbook.spells.Item.phbsplSeeInvisib";
const SPELL_ACTIVITY = "dnd5eactivity000";

// covers: a level 2 Divination spell cast from a slot brings the offer; taken, a spent level 1 slot comes back. The same
// spell cast at will (no slot) brings no offer.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const wizard = await h.caster();
  if (!wizard) { h.expect(false, "the caster could not be found"); return; }
  const actor = h.actorOf(wizard);
  await h.give(wizard, ITEM);
  const spellId = await h.give(wizard, SPELL, { spell: true });
  await h.pause(800);

  // The lent spell is made a prepared spell cast with slots (the lending makes it at will), and the slots set for the run:
  // two level 1 slots both spent, one level 2 slot left, none above (the caster's slots are put back by the lending).
  const setMethod = (method) => h.script(`await ${actor}.items.get(${JSON.stringify(spellId)})?.update({
    "system.method": ${JSON.stringify(method)}, "system.prepared": 1 }); return true;`);
  await setMethod("spell");
  const levels = {};
  for (let n = 1; n <= 9; n++) {
    const max = n === 1 ? 2 : (n === 2 ? 1 : 0);
    const value = n === 2 ? 1 : 0;
    levels[`system.spells.spell${n}.override`] = max;
    levels[`system.spells.spell${n}.value`] = value;
  }
  await h.script(`await ${actor}.update(${JSON.stringify(levels)}); return true;`);
  await h.pause(800);
  const slots = () => h.script(`const s = ${actor}.system.spells;
    return { one: Number(s.spell1?.value) || 0, two: Number(s.spell2?.value) || 0 };`);
  const before = await slots();
  h.log(`slots before the cast: ${JSON.stringify(before)}`);

  // The spell cast from its level 2 slot, not awaited to its end: the engine's question comes right after its card.
  const cast = await ctx.use({ tokenId: wizard.id, itemId: spellId, activityId: SPELL_ACTIVITY, targetTokenIds: [] });
  if (cast?.used === false || !cast?.usageMessageId) {
    h.expect(false, `the spell could not be cast (${cast?.reason ?? cast?.error ?? "no usage message"})`);
    return;
  }
  // Options of the question: 0 "No", 1 "Yes" (the item's refund activity).
  const asked = await h.answer(1);
  await ctx.settle(cast.usageMessageId).catch(() => null);
  h.log(`question after the slot cast answered: ${asked}`);
  h.expect(asked, "check 1: after a level 2 Divination spell cast from a slot, the engine offers the refund");

  let after = null;
  await h.until(async () => { after = await slots(); return !!after && after.one === 1; }, 16);
  h.log(`slots after the refund: ${JSON.stringify(after)} (before ${JSON.stringify(before)})`);
  h.expect(!!before && !!after && before.one === 0 && before.two === 1 && after.two === 0 && after.one === 1,
    "check 2: the level 2 slot is spent and one spent level 1 slot is regained");

  // The same spell cast at will: no slot, so no offer (a question that opens anyway is answered No).
  await setMethod("atwill");
  await h.pause(800);
  const free = await ctx.use({ tokenId: wizard.id, itemId: spellId, activityId: SPELL_ACTIVITY, targetTokenIds: [] });
  if (free?.used === false || !free?.usageMessageId) {
    h.expect(false, `the spell could not be cast at will (${free?.reason ?? free?.error ?? "no usage message"})`);
    return;
  }
  const askedFree = await h.answer(0, 12);
  await ctx.settle(free.usageMessageId).catch(() => null);
  const last = await slots();
  h.log(`question after the cast at will: ${askedFree}, slots ${JSON.stringify(last)}`);
  h.expect(!askedFree && !!last && last.one === 1, "check 3: a cast at will brings no offer and no slot back");
});
