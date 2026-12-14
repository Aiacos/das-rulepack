// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./wow-spell-tree-of-life.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.dnd-world-warcraft.spells.Item.wowsplTreeLife00";
const ENHANCED = "bCyb8Jbh07eq1sGM";
const EFFECT = "tZiRCild4k5A7p3X";
// A Druid spell attack of the Player's Handbook 2024: Thorn Whip, its melee spell attack.
const WHIP = "Compendium.dnd-players-handbook.spells.Item.phbsplThornWhip0";
const WHIP_ATTACK = "B9qItxRUVxoUGst3";
const FOE = "mmBanditCaptain0";
// A page script: the advantage mode of each attack roll a token has made so far (1 is Advantage in dnd5e's D20Roll).
const ATTACKS = (tokenId) => `return game.messages.contents
  .filter((x) => x.type === "attack" && x.speaker?.token === ${JSON.stringify(tokenId)})
  .map((m) => m.rolls?.[0]?.options?.advantageMode ?? null);`;

// covers: a druid's Thorn Whip attack has no Advantage before; once the spell's Spells Enhanced effect is on the druid, the
// same attack is rolled with Advantage.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const druid = await h.caster();
  const foe = await h.target(FOE);
  if (!druid || !foe) { h.expect(false, "the creatures could not be placed"); return; }
  const actor = h.actorOf(druid);

  // Druid levels for the run (removed at the end): the attack spell counts as a Druid spell.
  const cls = await h.script(`const [it] = await ${actor}.createEmbeddedDocuments("Item", [{ name: "Test Druid (tree of life)",
    type: "class", system: { identifier: "druid", levels: 15 } }]); return it?.id ?? null;`);
  if (cls) ctx.restore(() => h.script(`await ${actor}.items.get(${JSON.stringify(cls)})?.delete(); return true;`).catch(() => {}));
  const itemId = await h.give(druid, ITEM, { spell: true });
  const whipId = await h.give(druid, WHIP, { spell: true });
  await h.pause(1000);

  const swing = async () => {
    await h.setHp(foe, 100);
    const seen = ((await h.script(ATTACKS(druid.id))) ?? []).length;
    await h.use({ caster: druid, itemId: whipId, activityId: WHIP_ATTACK, targets: [foe], consume: false });
    await h.until(async () => ((await h.script(ATTACKS(druid.id))) ?? []).length > seen, 10);
    return ((await h.script(ATTACKS(druid.id))) ?? []).slice(seen)[0] ?? null;
  };

  if (!(await h.combat(druid, foe))) return;
  await h.pause(800);

  // Check 1: before the spell's benefit, the Druid spell attack is not made with Advantage.
  const plain = await swing();
  h.log(`attack before the spell: advantage mode ${plain}`);
  h.expect(plain !== null && plain !== 1, "check 1: before the spell's effect the Druid spell attack has no Advantage");

  // Check 2: the Spells Enhanced activity places the item's effect on the druid (read among the effects new on it).
  const name = await h.script(`return ${actor}.items.get(${JSON.stringify(itemId)})?.effects.get(${JSON.stringify(EFFECT)})?.name ?? null;`);
  const placed = await h.fresh(druid);
  const enhanced = async () => (await placed()).filter((e) => e.name === name
    || String(e?.origin ?? "").includes(`Item.${itemId}`));
  const used = await ctx.use({ tokenId: druid.id, itemId, activityId: ENHANCED, targetTokenIds: [druid.id], consume: false });
  if (used?.usageMessageId) await ctx.settle(used.usageMessageId).catch(() => null);
  const on = await h.until(async () => (await enhanced()).length > 0, 16);
  h.log(`effect name: ${name}, effects placed: ${(await enhanced()).length}`);
  h.expect(!!name && on, "check 2: the spell's Spells Enhanced effect is on the druid");
  if (!on) return;

  // Check 3: the same attack now has Advantage.
  const boosted = await swing();
  h.log(`attack under the spell: advantage mode ${boosted}`);
  h.expect(boosted === 1, "check 3: under the spell the Druid spell attack is rolled with Advantage");
});
