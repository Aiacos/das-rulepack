// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./wow-feature-cleric-discipline-domain-3-atonement.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.dnd-world-warcraft.classes.Item.wowclcAtonement0";
const BLESSING = "7s57BddUi4c6HoCi";
// A level 1 spell that restores hit points, cast with a slot; then a cantrip that heals nobody.
const HEAL_SPELL = "Compendium.dnd-players-handbook.spells.Item.phbsplCureWounds";
const OTHER_SPELL = "Compendium.dnd-players-handbook.spells.Item.phbsplFireBolt00";

// covers: a level 1 healing spell on a creature brings the question; that creature, chosen, carries the blessing effect.
// A cantrip that heals nobody brings no question and no blessing.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const cleric = await h.caster();
  const foe = cleric ? await h.target("mmBanditCaptain0") : null;
  if (!cleric || !foe) { h.expect(false, "the creatures could not be placed"); return; }
  const actor = h.actorOf(cleric);
  const itemId = await h.give(cleric, ITEM);
  const healSpellId = await h.give(cleric, HEAL_SPELL, { spell: true });
  const otherSpellId = await h.give(cleric, OTHER_SPELL, { spell: true });
  await h.pause(800);
  const activityOf = (spellId, type) => h.script(`return ${actor}.items.get(${JSON.stringify(spellId)})?.system.activities
    .find((a) => a.type === ${JSON.stringify(type)})?.id ?? null;`);
  const healId = await activityOf(healSpellId, "heal");
  const boltId = await activityOf(otherSpellId, "attack");
  if (!healId || !boltId) { h.expect(false, "a lent spell lacks the activity the play needs"); return; }
  // The name of the item's own effect, read from the lent item: the copy the activity places carries it.
  const name = await h.script(`return ${actor}.items.get(${JSON.stringify(itemId)})?.effects.get(${JSON.stringify(BLESSING)})?.name ?? null;`);

  // The healing spell made a prepared spell cast with slots (the lending makes it at will), two level 1 slots, none above
  // (the caster's slots are put back by the lending).
  await h.script(`await ${actor}.items.get(${JSON.stringify(healSpellId)})?.update({ "system.method": "spell", "system.prepared": 1 });
    return true;`);
  const levels = {};
  for (let n = 1; n <= 9; n++) {
    levels[`system.spells.spell${n}.override`] = n === 1 ? 2 : 0;
    levels[`system.spells.spell${n}.value`] = n === 1 ? 2 : 0;
  }
  await h.script(`await ${actor}.update(${JSON.stringify(levels)}); return true;`);
  await h.setHp(foe, 20);
  await h.pause(800);

  const placed = await h.fresh(foe);
  const blessings = async () => (await placed()).filter((e) => (!!name && e.name === name)
    || String(e?.origin ?? "").includes(`Item.${itemId}`));
  const quiet = { "dnd5e-combat": { autoReact: false } };

  // The healing spell from a slot on the foe: the question offers its targets; the foe is chosen.
  const cast = await ctx.use({ tokenId: cleric.id, itemId: healSpellId, activityId: healId, targetTokenIds: [foe.id], rollDamage: true,
    usageConfig: quiet });
  if (cast?.used === false || !cast?.usageMessageId) {
    h.expect(false, `the healing spell could not be cast (${cast?.reason ?? cast?.error ?? "no usage message"})`);
    return;
  }
  const foeName = await h.script(`return canvas.scene.tokens.get(${JSON.stringify(foe.id)})?.name ?? null;`);
  const asked = await h.answerLabel(foeName, 30);
  h.log(`question after the healing spell answered with ${foeName}: ${asked}`);
  h.expect(asked, "check 1: after a level 1 healing spell, the engine offers the blessing to the healed creature");
  const blessed = await h.until(async () => (await blessings()).length === 1, 20);
  await ctx.settle(cast.usageMessageId).catch(() => null);
  h.log(`effect name: ${name}, blessings on the foe: ${(await blessings()).length}`);
  h.expect(blessed, "check 2: the healed creature carries the blessing effect of the feature");

  // A cantrip that heals nobody: no question (one that opens anyway is answered with nobody), no second blessing.
  const bolt = await ctx.use({ tokenId: cleric.id, itemId: otherSpellId, activityId: boltId, targetTokenIds: [foe.id], usageConfig: quiet });
  if (bolt?.used === false || !bolt?.usageMessageId) {
    h.expect(false, `the cantrip could not be cast (${bolt?.reason ?? bolt?.error ?? "no usage message"})`);
    return;
  }
  const askedBolt = await h.answer(0, 12);
  await ctx.settle(bolt.usageMessageId).catch(() => null);
  const count = (await blessings()).length;
  h.log(`question after the cantrip: ${askedBolt}, blessings on the foe: ${count}`);
  h.expect(!askedBolt && count === 1, "check 3: a cantrip that heals nobody brings no question and no new blessing");
});
