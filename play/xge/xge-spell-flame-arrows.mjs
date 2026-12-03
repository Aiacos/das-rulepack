// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./xge-spell-flame-arrows.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.world.ddb-base-world-ddb-spells.Item.ddbFlameArrows14";
const CAST = "damageFlameArrow";
const BOW = "Compendium.dnd-players-handbook.equipment.Item.phbwepLongbow000";
const FOE = "mmBanditCaptain0";
const MODULE_ID = "dnd5e-combat";

// covers: the cast puts twelve fire charges on a stack of test arrows; one longbow hit with them adds a fire d6 and spends one.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const caster = await h.caster();
  const foe = await h.target(FOE);
  if (!caster || !foe) { h.expect(false, "the creatures could not be placed"); return; }
  const actor = h.actorOf(caster);
  const spellId = await h.give(caster, ITEM, { spell: true });
  const bowId = await h.give(caster, BOW);
  await h.setHp(foe, 100);

  // The longbow is held ready for the run (put back as it was).
  const wasEquipped = await h.script(`const i = ${actor}.items.get(${JSON.stringify(bowId)});
    const was = i.system.equipped === true; await i.update({ "system.equipped": true }); return was;`);
  ctx.restore(() => h.script(`await ${actor}.items.get(${JSON.stringify(bowId)})?.update({ "system.equipped": ${wasEquipped === true} });
    return true;`).catch(() => {}));

  // A stack of arrows made for the run, removed at the end (its coating goes with it).
  const arrows = await h.script(`const [it] = await ${actor}.createEmbeddedDocuments("Item", [{ name: "Test Arrows (flame-arrows)",
    type: "consumable", system: { type: { value: "ammo", subtype: "arrow" }, quantity: 60 } }]); return it.id;`);
  if (!arrows) { h.expect(false, "the test arrows could not be made"); return; }
  ctx.restore(() => h.script(`await ${actor}.items.get(${JSON.stringify(arrows)})?.delete(); return true;`).catch(() => {}));
  await h.pause(800);

  const coatingOf = (itemId) => h.script(`return ${actor}.items.get(${JSON.stringify(itemId)})
    ?.getFlag(${JSON.stringify(MODULE_ID)}, "coating") ?? null;`);

  // The cast, the arrows named as what it marks (the engine's own choice key, so no question opens).
  const cast = await ctx.use({ tokenId: caster.id, itemId: spellId, activityId: CAST, targetTokenIds: [],
    usageConfig: { [MODULE_ID]: { coatItem: arrows } } });
  if (!cast?.usageMessageId) { h.expect(false, `the cast was refused (${cast?.reason ?? cast?.error ?? "no usage message"})`); return; }
  await ctx.settle(cast.usageMessageId, { timeoutMs: 10000 }).catch(() => null);
  await h.until(async () => !!(await coatingOf(arrows)), 16);
  const coat = await coatingOf(arrows);
  const onBow = await coatingOf(bowId);
  h.log(`after the cast: arrows ${JSON.stringify(coat)}, bow ${JSON.stringify(onBow)}`);
  h.expect(!!coat && /^1d6/.test(String(coat.formula)) && coat.damageType === "fire" && coat.charges === 12
    && (coat.deliveredBy ?? []).includes("piercing") && !onBow,
    "check 1: the cast marks the arrows (not the bow) with a fire d6 and twelve charges");
  if (!coat) return;

  // Longbow shots with those arrows until one hits (a miss spends nothing, so only the hit is read).
  let hitId = null;
  for (let i = 1; i <= 20 && !hitId; i++) {
    await h.setHp(foe, 100);
    const shot = await ctx.use({ tokenId: caster.id, itemId: bowId, activityType: "attack", targetTokenIds: [foe.id],
      usageConfig: { [MODULE_ID]: { ammunition: arrows } } });
    if (!shot?.usageMessageId) continue;
    const res = await ctx.settle(shot.usageMessageId).catch(() => null);
    const t = (res?.targets ?? []).find((x) => String(x?.token ?? "").endsWith(`.Token.${foe.id}`)) ?? null;
    h.log(`shot ${i}: ${t?.hit === true ? "hit" : "miss"}`);
    if (t?.hit === true) hitId = shot.usageMessageId;
  }
  if (!hitId) { h.expect(false, "no longbow hit in 20 shots"); return; }

  // The damage rolls posted after that hit, each with its formula and type.
  const rollsAfter = () => h.script(`const all = game.messages.contents;
    const i = all.findIndex((m) => m.id === ${JSON.stringify(hitId)});
    return all.slice(i + 1).flatMap((m) => (m.rolls ?? []).filter((r) => r.options?.type || r.options?.types)
      .map((r) => ({ formula: r.formula, type: r.options?.type ?? (r.options?.types ?? [])[0] ?? null })));`);
  await h.until(async () => ((await rollsAfter()) ?? []).length > 0, 16);
  await h.pause(1500);
  const rolls = (await rollsAfter()) ?? [];
  h.log(`damage after the hit: ${rolls.map((r) => `${r.formula} ${r.type}`).join(" | ") || "none"}`);
  h.expect(rolls.some((r) => r.type === "fire" && /\dd6/.test(String(r.formula))),
    "check 2: the hit with a marked arrow adds a fire d6 to the longbow's damage");

  await h.pause(800);
  const left = await coatingOf(arrows);
  h.log(`after the hit: arrows ${JSON.stringify(left)}`);
  h.expect(left?.charges === 11, "check 3: that hit spends one of the twelve charges");
});
