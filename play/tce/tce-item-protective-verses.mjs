// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./tce-item-protective-verses.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.dnd-tashas-cauldron.tcoe-magic-items.Item.tcoeProtectiveVe";
const VERSES = "dnd5eactivity000";
// An Abjuration spell cast on the caster itself (no concentration), and a Divination one for the counter-check.
const ABJURATION = "Compendium.dnd-players-handbook.spells.Item.phbsplMageArmor0";
const DIVINATION = "Compendium.dnd-players-handbook.spells.Item.phbsplSeeInvisib";
const SPELL_ACTIVITY = "dnd5eactivity000";
// The engine's question, answered with the button that names a creature (its token name), not by position.
const PICK = (name) => `const b = [...document.querySelectorAll('[data-action^="pick"]')]
  .find((x) => x.innerText.trim() === ${JSON.stringify(name)}); if (!b) return false; b.click(); return true;`;

// covers: an Abjuration spell cast by the bearer brings the book's offer; the caster chosen gains 2d10 temporary hit points
// and one charge is spent. A Divination spell brings no offer.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const caster = await h.caster();
  if (!caster) { h.expect(false, "the caster could not be found"); return; }
  const actor = h.actorOf(caster);
  const itemId = await h.give(caster, ITEM);
  const abjId = await h.give(caster, ABJURATION, { spell: true });
  const divId = await h.give(caster, DIVINATION, { spell: true });
  await h.pause(800);
  const item = `${actor}?.items.get(${JSON.stringify(itemId)})`;
  const name = await h.script(`return canvas.scene.tokens.get(${JSON.stringify(caster.id)})?.name ?? null;`);
  // The caster's temporary hit points start at 0 and are put back to 0; the book's charges are refilled at the end.
  const setTemp = (n) => h.script(`await ${actor}.update({ "system.attributes.hp.temp": ${Number(n)} }); return true;`);
  await setTemp(0);
  ctx.restore(() => setTemp(0).catch(() => {}));
  await h.script(`await ${item}?.update({ "system.uses.spent": 0 }); return true;`);
  ctx.restore(() => h.script(`await ${item}?.update({ "system.uses.spent": 0 }); return true;`).catch(() => {}));
  // What the casts leave on the caster (the armor spell's effect) is removed at the end.
  const placed = await h.fresh(caster);
  ctx.restore(async () => {
    const ids = (await placed().catch(() => [])).map((e) => e?._id ?? e?.id);
    if (ids.length) await h.script(`await ${actor}.deleteEmbeddedDocuments("ActiveEffect", ${JSON.stringify(ids)}); return true;`).catch(() => {});
  });
  const state = () => h.script(`return { temp: Number(${actor}.system.attributes.hp.temp) || 0,
    spent: Number(${item}?.system.uses?.spent) || 0 };`);
  const before = await state();
  h.log(`caster ${name}, before: ${JSON.stringify(before)}, verses activity ${VERSES}`);

  // Check 1: the Abjuration spell, not awaited to its end; the engine's question is answered with the caster's own name.
  // The scenario tool's own use brings no after-cast question: the spell is used as a player would, on the caster targeted.
  await h.script(`canvas.tokens.setTargets([${JSON.stringify(caster.id)}]); return true;`);
  await h.playerUse({ caster, itemId: abjId, activityId: SPELL_ACTIVITY });
  const asked = await h.answerLabel(name, 40);
  await h.pause(3000);
  h.log(`question after the Abjuration spell answered with the caster: ${asked}`);
  h.expect(!!name && asked, "check 1: after an Abjuration spell, the engine offers the book's activity on a creature in range");

  // Check 2: 2d10 temporary hit points on the caster, one charge spent.
  let after = null;
  await h.until(async () => { after = await state(); return !!after && after.temp > 0; }, 20);
  h.log(`after the offer: ${JSON.stringify(after)}`);
  h.expect(!!before && !!after && before.temp === 0 && after.temp >= 2 && after.temp <= 20 && after.spent === before.spent + 1,
    "check 2: the creature chosen gains 2d10 temporary hit points and the book spends one charge");

  // Check 3: a Divination spell brings no offer, no temporary hit points and no charge spent.
  await setTemp(0);
  await h.pause(800);
  const mid = await state();
  await h.playerUse({ caster, itemId: divId, activityId: SPELL_ACTIVITY });
  const askedAgain = await h.answer(0, 12);
  await h.pause(3000);
  await h.script(`canvas.tokens.setTargets([]); return true;`);
  const last = await state();
  h.log(`question after the Divination spell: ${askedAgain}, state ${JSON.stringify(last)} (before ${JSON.stringify(mid)})`);
  h.expect(!askedAgain && !!last && !!mid && last.temp === 0 && last.spent === mid.spent,
    "check 3: a spell of another school brings no offer and spends no charge");
});
