// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./wow-item-cinnamon-dragon.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.dnd-world-warcraft.classes.Item.wowmnkCinnamDrag";
const DRINK = "KZVTH5739Saw4jc6";
const PROFILE = "yRfrHqbk50wMJBGU";
const BREATH = "Y0kRoVSGxfQ3IQOI";
const FOE = "mmBanditCaptain0";

// covers: after drinking, the breath is used on a foe certain to fail its Dexterity save; it is Poisoned, still Poisoned as its
// own turn starts, and no longer Poisoned once that turn ends. Without the rule the engine reads no such status or end.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const monk = await h.caster();
  const foe = await h.target(FOE);
  if (!monk || !foe) { h.expect(false, "the creatures could not be placed"); return; }
  const actor = h.actorOf(monk);
  const foeActor = h.actorOf(foe);
  const itemId = await h.give(monk, ITEM);
  await h.pause(1000);

  // Check 1: the engine reads the rule on the lent item (a status on a failed save, ended at the bearer's turn end).
  const read = await h.script(`const item = ${actor}?.items.get(${JSON.stringify(itemId)});
    const e = item ? game.modules.get("dnd5e-combat").api.content.of(item).entry : null;
    return e ? { ends: e.effectEnds?.["status:poisoned"] ?? null,
      status: (e.triggers ?? []).some((d) => [].concat(d.on).includes("failedSave")
        && (d.do ?? []).some((s) => s.type === "status" && s.status === "poisoned")) } : null;`);
  h.log(`rule read: ${JSON.stringify(read)}`);
  h.expect(read?.ends === "bearerTurnEnd" && read?.status === true, "check 1: the engine reads the Poisoned step and its end on the item");

  // The drink first (its self-enchantment; the engine's probe lays it if the use alone did not). Logged, not a check.
  const drunk = await ctx.use({ tokenId: monk.id, itemId, activityId: DRINK, targetTokenIds: [], consume: false })
    .catch((err) => ({ error: err.message }));
  if (drunk?.usageMessageId) await ctx.settle(drunk.usageMessageId).catch(() => null);
  const enchanted = `const it = ${actor}?.items.get(${JSON.stringify(itemId)});
    return !!it?.effects.some((e) => e.type === "enchantment" && !e.disabled
      && (e.isAppliedEnchantment === true || e.flags?.dnd5e?.enchantmentProfile === e.id));`;
  if (!(await h.until(async () => (await h.script(enchanted)) === true, 6))) {
    const laid = await ctx.engine("enchant", { tokenId: monk.id, itemId, activityId: DRINK, targetItemId: itemId, profile: PROFILE })
      .catch((err) => ({ error: err.message }));
    h.log(`enchant probe: ${JSON.stringify(laid)}`);
  }
  // The breath: the save activity on the item (a rider copy when the drink made one, else the item's own).
  const breathId = await h.script(`const it = ${actor}?.items.get(${JSON.stringify(itemId)});
    const saves = it ? it.system.activities.filter((a) => a.type === "save") : [];
    return (saves.find((a) => a.flags?.dnd5e?.dependentOn) ?? saves.find((a) => a.id === ${JSON.stringify(BREATH)}) ?? saves[0])?.id ?? null;`);
  h.log(`drink: ${JSON.stringify(drunk?.used ?? drunk?.error ?? null)}, breath activity: ${breathId}`);
  if (!breathId) { h.expect(false, "the item has no save activity"); return; }

  // The foe sure to fail its Dexterity saves (put back after the run).
  const was = await h.script(`return ${foeActor}?.system.abilities.dex.bonuses?.save ?? "";`);
  ctx.restore(() => h.script(`await ${foeActor}?.update({ "system.abilities.dex.bonuses.save": ${JSON.stringify(String(was ?? ""))} }); return true;`));
  await h.script(`await ${foeActor}?.update({ "system.abilities.dex.bonuses.save": "-40" }); return true;`);
  await h.pause(800);

  if (!(await h.combat(monk, foe))) return;
  await h.pause(800);

  // Check 2: the breath, laid over the foe's own squares, until the foe fails; the foe is then Poisoned.
  const box = { shape: "rectangle", ...(await ctx.box(foe)) };
  const use = { caster: monk, itemId, activityId: breathId, targets: [foe], consume: false, area: box };
  if (!(await h.useUntil("failedSave", use, foe))) return;
  const poisoned = await h.until(() => h.hasStatus(foe, "poisoned"), 10);
  h.expect(poisoned, "check 2: the foe that failed the save is Poisoned");
  if (!poisoned) return;

  // Check 3: the condition is still there as the foe's own turn starts.
  await h.nextTurn();   // the foe's turn
  await h.pause(1500);
  h.expect(await h.hasStatus(foe, "poisoned"), "check 3: the foe is still Poisoned at the start of its turn");

  // Check 4: once that turn ends, the condition is gone.
  await h.nextTurn();   // the foe's turn ends
  const ended = await h.until(async () => !(await h.hasStatus(foe, "poisoned")), 30);
  h.expect(ended, "check 4: the Poisoned condition ends when the foe's turn ends");
});
