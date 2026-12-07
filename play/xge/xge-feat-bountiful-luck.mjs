// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";
import { isTarget, outcomeOf } from "../lib/steps.mjs";

const json = (await import("./xge-feat-bountiful-luck.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.world.ddb-base-world-ddb-feats.Item.sKtcA2gbOYAB2DK8";
// A level 1 Wisdom-save spell the foe casts on the ally (at will once lent), as the played Shared Resilience scenario does.
const COMMAND = "Compendium.dnd-players-handbook.spells.Item.phbsplCommand000";
const ALLY = "mmBerserker00000";
const FOE = "mmBanditCaptain0";
// The engine's reroll cards posted since `t0` (the page's clock): a `rollBonus` flag with a `reroll` record.
const CARDS = (t0) => `return game.messages.contents.filter((m) => (m.timestamp >= ${Number(t0) || 0})
  && m.flags?.["dnd5e-combat"]?.rollBonus?.reroll)
  .map((m) => m.flags["dnd5e-combat"].rollBonus);`;
// An open engine question whose window names `name`, with a second option.
const ASKED = (name) => `return [...document.querySelectorAll("dialog, .application")].some((e) =>
  e.innerText.includes(${JSON.stringify(String(name ?? ""))}) && !!e.querySelector('[data-action="pick1"]'));`;

// covers: an ally beside the bearer rolls a forced natural 1 on a foe's save; the bearer is asked, accepts, the ally's d20 is
// rerolled (forced to 20), the new roll stands and the save succeeds. Without the rule nobody is asked and no reroll is made.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const bearer = await h.caster();
  const cast = bearer ? await h.cast({ ally: ALLY }, { near: "Lanceur", disposition: 1 }) : null;
  const ally = cast?.ally;
  const foe = ally ? await h.target(FOE) : null;
  if (!bearer || !ally || !foe) { h.expect(false, "the creatures could not be placed"); return; }
  const actor = h.actorOf(bearer);

  const itemId = await h.give(bearer, ITEM);
  const commandId = await h.give(foe, COMMAND, { spell: true });
  await h.setHp(ally, 100);
  await h.pause(1000);
  const name = await h.script(`return ${actor}.items.get(${JSON.stringify(itemId)})?.name ?? null;`);
  const t0 = await h.script("return Date.now();");
  h.log(`feat lent: ${itemId} (${name}), spell lent to the foe: ${commandId}`);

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
  h.expect(asked, "check 1: the ally's natural 1 on the save opens the bearer's question for this feat");

  let card = null;
  await h.until(async () => { card = (await h.script(CARDS(t0)))?.[0] ?? null; return !!card; }, 20);
  h.log(`reroll card ${JSON.stringify(card)}`);
  h.expect(!!card && card.kind === "save" && card.reroll?.old === 1 && card.reroll?.new === 20,
    "check 2: the ally's d20 of 1 is rerolled, with no bonus added to the new die");

  const resolution = await ctx.settle(used.usageMessageId).catch(() => null);
  const outcome = outcomeOf(resolution, (resolution?.targets ?? []).find((x) => isTarget(x, ally)));
  h.log(`ally outcome ${outcome}`);
  h.expect(outcome === "savedSave", "check 3: the new roll stands and the ally's save succeeds");
});
