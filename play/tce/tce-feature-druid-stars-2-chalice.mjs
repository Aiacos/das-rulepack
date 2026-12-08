// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./tce-feature-druid-stars-2-chalice.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.dnd-tashas-cauldron.tcoe-character-options.Item.tcoeStarrychalic";
// A level 1 spell that restores hit points, cast with a slot.
const SPELL = "Compendium.dnd-players-handbook.spells.Item.phbsplCureWounds";

// covers: a healing spell cast from a slot brings the question; the druid, chosen, regains 1d8 plus its Wisdom modifier.
// The same spell cast at will (no slot) brings no question.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const druid = await h.caster();
  const foe = druid ? await h.target("mmBanditCaptain0") : null;
  if (!druid || !foe) { h.expect(false, "the creatures could not be placed"); return; }
  const actor = h.actorOf(druid);
  await h.give(druid, ITEM);
  const spellId = await h.give(druid, SPELL, { spell: true });
  await h.pause(800);
  const healId = await h.script(`return ${actor}.items.get(${JSON.stringify(spellId)})?.system.activities
    .find((a) => a.type === "heal")?.id ?? null;`);
  if (!healId) { h.expect(false, "the lent spell has no heal activity"); return; }

  // The lent spell made a prepared spell cast with slots (the lending makes it at will), two level 1 slots, none above
  // (the caster's slots are put back by the lending).
  const setMethod = (method) => h.script(`await ${actor}.items.get(${JSON.stringify(spellId)})?.update({
    "system.method": ${JSON.stringify(method)}, "system.prepared": 1 }); return true;`);
  await setMethod("spell");
  const levels = {};
  for (let n = 1; n <= 9; n++) {
    levels[`system.spells.spell${n}.override`] = n === 1 ? 2 : 0;
    levels[`system.spells.spell${n}.value`] = n === 1 ? 2 : 0;
  }
  await h.script(`await ${actor}.update(${JSON.stringify(levels)}); return true;`);
  // Wisdom 16 for the run (modifier +3), put back afterwards.
  const wisWas = await h.script(`return ${actor}.system.abilities.wis.value;`);
  ctx.restore(() => h.script(`await ${actor}.update({ "system.abilities.wis.value": ${Number(wisWas) || 10} }); return true;`));
  await h.script(`await ${actor}.update({ "system.abilities.wis.value": 16 }); return true;`);
  await h.pause(800);
  const wis = Number(await h.script(`return ${actor}.system.abilities.wis.mod;`));
  const max = Number(await h.script(`return ${actor}.system.attributes.hp.max;`));
  const hpOf = async () => { const v = await h.hp(druid); return typeof v === "number" ? v : Number(v?.value); };

  // Cast from a slot on the foe: the druid's own hit points move only through the feature.
  await h.setHp(druid, 1);
  await h.pause(800);
  const before = await hpOf();
  const cast = await ctx.use({ tokenId: druid.id, itemId: spellId, activityId: healId, targetTokenIds: [foe.id], rollDamage: true,
    usageConfig: { "dnd5e-combat": { autoReact: false } } });
  if (cast?.used === false || !cast?.usageMessageId) {
    h.expect(false, `the spell could not be cast (${cast?.reason ?? cast?.error ?? "no usage message"})`);
    return;
  }
  const druidName = await h.script(`return canvas.scene.tokens.get(${JSON.stringify(druid.id)})?.name ?? null;`);
  const asked = await h.answerLabel(druidName, 30);
  h.log(`question after the slot cast answered with the druid: ${asked}`);
  h.expect(asked, "check 1: after a healing spell cast from a slot, the engine offers the heal to a creature, the druid among them");
  let after = before;
  await h.until(async () => { after = await hpOf(); return after > before; }, 20);
  await ctx.settle(cast.usageMessageId).catch(() => null);
  const gained = after - before;
  const lo = Math.min(max - before, 1 + wis);
  const hi = Math.min(max - before, 8 + wis);
  h.log(`druid hit points ${before} -> ${after} (Wisdom modifier ${wis}, maximum ${max})`);
  h.expect(gained >= lo && gained <= hi && gained > 0, "check 2: the druid regains 1d8 plus its Wisdom modifier");

  // The same spell cast at will: no slot, no question (one that opens anyway is answered with nobody).
  await setMethod("atwill");
  await h.pause(800);
  const free = await ctx.use({ tokenId: druid.id, itemId: spellId, activityId: healId, targetTokenIds: [foe.id], rollDamage: true,
    usageConfig: { "dnd5e-combat": { autoReact: false } } });
  if (free?.used === false || !free?.usageMessageId) {
    h.expect(false, `the spell could not be cast at will (${free?.reason ?? free?.error ?? "no usage message"})`);
    return;
  }
  const askedFree = await h.answer(0, 12);
  await ctx.settle(free.usageMessageId).catch(() => null);
  h.log(`question after the cast at will: ${askedFree}`);
  h.expect(!askedFree, "check 3: a cast at will brings no question");
});
