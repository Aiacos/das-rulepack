// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";
import { isTarget, outcomeOf } from "../lib/steps.mjs";

const json = (await import("./frhof-feature-fighter-banneret-15-shared-resilience.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.dnd-heroes-faerun.options.Item.hofPdkSharedResi";
const ACTIVITY = "odvr99wLYvE8pPWI";
// The feature pays with a use of Indomitable: the official Fighter feature, lent first, one use, none spent.
const INDOMITABLE = "Compendium.dnd-players-handbook.classes.Item.phbftrIndomitabl";
// A level 1 Wisdom-save spell the foe casts on the ally (at will once lent).
const COMMAND = "Compendium.dnd-players-handbook.spells.Item.phbsplCommand000";
const ALLY = "mmBerserker00000";
const FOE = "mmBanditCaptain0";
// The Fighter class of the same package, found by its identifier: its levels are the bonus the rule adds.
const FIGHTER_CLASS = `const pack = game.packs.get("dnd-players-handbook.classes");
  const index = await pack?.getIndex({ fields: ["system.identifier"] });
  return index?.find((e) => e.type === "class" && e.system?.identifier === "fighter")?.uuid ?? null;`;
// The engine's cards for this feature's reroll, posted since `t0` (the page's clock).
const CARDS = (t0) => `return game.messages.contents.filter((m) => (m.timestamp >= ${Number(t0) || 0})
  && m.flags?.["dnd5e-combat"]?.rollBonus?.item === "shared-resilience")
  .map((m) => m.flags["dnd5e-combat"].rollBonus);`;
// An open engine question whose window names `name`, with a second option.
const ASKED = (name) => `return [...document.querySelectorAll("dialog, .application")].some((e) =>
  e.innerText.includes(${JSON.stringify(String(name ?? ""))}) && !!e.querySelector('[data-action="pick1"]'));`;

// covers: an ally near the bearer fails a foe's save on a natural 1; the bearer is asked, accepts, Indomitable pays, the ally
// rerolls (a 20) with the Fighter level added, and the save then succeeds.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const bearer = await h.caster();
  const cast = bearer ? await h.cast({ ally: ALLY }, { near: "Lanceur", disposition: 1 }) : null;
  const ally = cast?.ally;
  const foe = ally ? await h.target(FOE) : null;
  if (!bearer || !ally || !foe) { h.expect(false, "the creatures could not be placed"); return; }
  const actor = h.actorOf(bearer);

  // Fighter levels, then Indomitable (one use), then the feature, then the foe's spell.
  const fighter = await h.script(FIGHTER_CLASS);
  if (fighter) await h.give(bearer, fighter);
  const indomitable = await h.give(bearer, INDOMITABLE);
  await h.pause(800);
  await h.script(`await ${actor}.items.get(${JSON.stringify(indomitable)})?.update({ "system.uses.max": "1",
    "system.uses.spent": 0 }); return true;`);
  const itemId = await h.give(bearer, ITEM);
  const commandId = await h.give(foe, COMMAND, { spell: true });
  await h.setHp(ally, 100);
  await h.pause(1000);
  const name = await h.script(`return ${actor}.items.get(${JSON.stringify(itemId)})?.name ?? null;`);
  const levels = await h.script(`return Number(${actor}.getRollData()?.classes?.fighter?.levels) || 0;`);
  const target = await h.script(`return ${actor}.items.get(${JSON.stringify(itemId)})?.system.activities
    .get(${JSON.stringify(ACTIVITY)})?.consumption?.targets?.[0]?.target ?? null;`);
  const spent = () => h.script(`return ${actor}.items.get(${JSON.stringify(indomitable)})?.system.uses.spent ?? null;`);
  const before = await spent();
  const t0 = await h.script("return Date.now();");
  h.log(`fighter class ${fighter}, levels ${levels}, consumption target ${target} (Indomitable ${indomitable}), spent ${before}`);

  // The ally's save forced to a natural 1; the foe's cast is not awaited to its end: the bearer's question comes first.
  await ctx.engine("rigD20", { face: 1, count: 1 });
  const used = await ctx.use({ tokenId: foe.id, itemId: commandId, targetTokenIds: [ally.id], consume: false });
  if (used?.used === false || !used?.usageMessageId) {
    h.expect(false, `the foe's spell could not be cast (${used?.reason ?? used?.error ?? "no usage message"})`);
    return;
  }
  const open = await h.until(async () => (await h.script(ASKED(name))) === true, 30);
  // The reroll forced to a 20; options of the question: 0 "No", 1 the reroll.
  if (open) await ctx.engine("rigD20", { face: 20, count: 1 });
  const asked = open && await h.answer(1);
  h.log(`question for ${name} open: ${open}, answered: ${asked}`);
  h.expect(asked, "check 1: the ally's failed save opens the bearer's question for this feature");

  let card = null;
  await h.until(async () => { card = (await h.script(CARDS(t0)))?.[0] ?? null; return !!card; }, 20);
  h.log(`reroll card ${JSON.stringify(card)}`);
  h.expect(!!card && card.kind === "save" && card.reroll?.old === 1 && levels >= 1 && card.reroll?.new === 20 + levels,
    "check 2: the save's d20 is rerolled and the bearer's Fighter level is added to the new roll");

  const resolution = await ctx.settle(used.usageMessageId).catch(() => null);
  const outcome = outcomeOf(resolution, (resolution?.targets ?? []).find((x) => isTarget(x, ally)));
  h.log(`ally outcome ${outcome}`);
  h.expect(outcome === "savedSave", "check 3: the new roll stands and the ally's save succeeds");

  const after = await spent();
  h.log(`Indomitable spent ${before} -> ${after}`);
  h.expect(Number.isFinite(before) && after === before + 1, "check 4: one use of Indomitable is spent");
});
