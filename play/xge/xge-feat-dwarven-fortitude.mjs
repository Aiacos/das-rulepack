// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./xge-feat-dwarven-fortitude.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.world.ddb-base-world-ddb-feats.Item.5UhqtVZPWeVHnur9";
const HEAL = "utilityDwaFofNe0";
const FOE = "mmBanditCaptain0";
// Lent only when the arena's caster has no class at all, so that it has Hit Dice to spend (five levels, as in Hand of Harm).
const HERO = "Héros";
const CLASS = "Compendium.dnd-players-handbook.classes.Item.phbmnkMonk000000";

// covers: on the caster's own turn in combat, the feat's heal is used: the caster is now Dodging, its action is spent, and
// one Hit Die buys back hit points.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  // A player character: dnd5e spends a Hit Die of a class, and the arena's caster is an NPC (its use spends none).
  const caster = await ctx.token(HERO).catch(() => null);
  const foe = await h.target(FOE);
  if (!caster || !foe) { h.expect(false, "the creatures could not be placed"); return; }
  const actor = h.actorOf(caster);

  // The caster's classes, with their Hit Dice spent; none: a class is lent for the run.
  const CLASSES = `return (${actor}?.items.filter((i) => i.type === "class") ?? [])
    .map((c) => ({ id: c.id, spent: c.system.hd?.spent ?? 0, levels: c.system.levels }));`;
  let classes = (await h.script(CLASSES)) ?? [];
  if (!classes.length) {
    await ctx.ensureItem(caster, CLASS, { system: { levels: 5 } });
    await h.pause(1500);
    classes = (await h.script(CLASSES)) ?? [];
  }
  // Every Hit Die available for the run, put back as it was.
  ctx.restore(() => h.script(`const a = ${actor};
    for (const c of ${JSON.stringify(classes)}) await a?.items.get(c.id)?.update({ "system.hd.spent": c.spent });
    return true;`).catch(() => null));
  await h.script(`const a = ${actor};
    for (const c of a?.items.filter((i) => i.type === "class") ?? []) await c.update({ "system.hd.spent": 0 });
    return true;`);
  const hitDice = () => h.script(`return ${actor}?.system.attributes?.hd?.value ?? null;`);

  const itemId = await h.give(caster, ITEM);
  await h.pause(1000);
  if (!(await h.combat(caster, foe))) return;

  const budgetBefore = await ctx.engine("budget", { tokenId: caster.id }).catch(() => null);
  const dodgingBefore = await h.hasStatus(caster, "dodging");
  await h.setHp(caster, 1);
  const diceBefore = await hitDice();

  // The heal on itself; read on the caster once used.
  const used = await ctx.use({ tokenId: caster.id, itemId, activityId: HEAL, targetTokenIds: [], rollDamage: true });
  if (used?.usageMessageId) await ctx.settle(used.usageMessageId).catch(() => null);
  const dodging = await h.until(() => h.hasStatus(caster, "dodging"), 16);
  await h.until(async () => (await h.hp(caster)) > 1, 12);
  const budgetAfter = await ctx.engine("budget", { tokenId: caster.id }).catch(() => null);
  const hp = await h.hp(caster);
  const diceAfter = await hitDice();
  h.log(`use ${used?.used !== false && !!used?.usageMessageId}; dodging ${dodgingBefore} -> ${dodging};`
    + ` action ${budgetBefore?.action} -> ${budgetAfter?.action}, budget dodging ${budgetAfter?.dodging};`
    + ` hp 1 -> ${hp}; hit dice ${diceBefore} -> ${diceAfter}`);

  h.expect(!dodgingBefore && dodging, "check 1: using the heal puts the Dodging condition on the caster");
  h.expect(budgetBefore?.action >= 1 && budgetAfter?.action === 0 && budgetAfter?.dodging === true,
    "check 2: the use spends the turn's action as the Dodge action");
  h.expect(hp > 1 && Number.isFinite(diceBefore) && diceAfter === diceBefore - 1,
    "check 3: one Hit Die is spent and the caster regains hit points");
});
