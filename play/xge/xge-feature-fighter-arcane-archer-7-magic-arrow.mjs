// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./xge-feature-fighter-arcane-archer-7-magic-arrow.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.world.ddb-base-world-ddb-classes.Item.6S5pIU6p4c61cXp2";
const ACTIVITY = "enchantMaArclass";
const BOW = "Compendium.dnd-players-handbook.equipment.Item.phbwepLongbow000";
const FOE = "mmBanditCaptain0";
const MODULE_ID = "dnd5e-combat";

// covers: the feature's enchantment lands on the archer's own longbow and makes it magical, then drops after one shot.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const archer = await h.caster();
  const foe = await h.target(FOE);
  if (!archer || !foe) { h.expect(false, "the creatures could not be placed"); return; }
  const actor = h.actorOf(archer);
  const itemId = await h.give(archer, ITEM);
  const bowId = await h.give(archer, BOW);
  await h.setHp(foe, 200);
  const wasEquipped = await h.script(`const i = ${actor}.items.get(${JSON.stringify(bowId)});
    const was = i.system.equipped === true; await i.update({ "system.equipped": true }); return was;`);
  ctx.restore(() => h.script(`await ${actor}.items.get(${JSON.stringify(bowId)})?.update({ "system.equipped": ${wasEquipped === true} });
    return true;`).catch(() => {}));
  const arrows = await h.script(`const [it] = await ${actor}.createEmbeddedDocuments("Item", [{ name: "Test Arrows (magic-arrow)",
    type: "consumable", system: { type: { value: "ammo", subtype: "arrow" }, quantity: 20 } }]); return it.id;`);
  if (!arrows) { h.expect(false, "the test arrows could not be made"); return; }
  ctx.restore(() => h.script(`await ${actor}.items.get(${JSON.stringify(arrows)})?.delete(); return true;`).catch(() => {}));
  await h.pause(1000);
  const bowUuid = await h.script(`return ${actor}.items.get(${JSON.stringify(bowId)})?.uuid ?? null;`);
  // The bow's enchantments that come from the lent feature, and whether the bow counts as magical.
  const state = () => h.script(`const b = ${actor}.items.get(${JSON.stringify(bowId)});
    const own = (b?.effects ?? []).filter((e) => String(e.origin ?? "").includes(${JSON.stringify(`Item.${itemId}`)}));
    return { enchantments: own.map((e) => e.name), magical: b?.system.properties?.has?.("mgc") ?? false };`);

  if (!(await h.combat(archer, foe))) return;
  const before = await state();
  // The feature's enchant activity, its weapon named as the engine's weapon picker would (an enchant settles nothing: not awaited).
  await ctx.use({ tokenId: archer.id, itemId, activityId: ACTIVITY,
    usageConfig: { [MODULE_ID]: { enchantItem: bowUuid, confirmed: true } } }).catch((e) => h.log(`use: ${e.message}`));
  let on = null;
  await h.until(async () => { on = await state(); return on.enchantments.length > 0; }, 30);
  h.log(`bow before ${JSON.stringify(before)}, after the feature ${JSON.stringify(on)}`);
  h.expect(!before.magical && on?.enchantments.length > 0 && on.magical,
    "check 1: the feature enchants the archer's own longbow, which now counts as magical");

  // One shot with the bow, hit or miss: the enchantment is gone after it.
  const used = await ctx.use({ tokenId: archer.id, itemId: bowId, activityType: "attack", targetTokenIds: [foe.id],
    usageConfig: { [MODULE_ID]: { ammunition: arrows, cost: "free" } } });
  if (used?.usageMessageId) await ctx.settle(used.usageMessageId, { timeoutMs: 45000 }).catch(() => null);
  let off = null;
  await h.until(async () => { off = await state(); return off.enchantments.length === 0; }, 20);
  h.log(`bow after one shot ${JSON.stringify(off)}`);
  h.expect(off?.enchantments.length === 0 && !off.magical, "check 2: the enchantment drops after one attack with the bow");
});
