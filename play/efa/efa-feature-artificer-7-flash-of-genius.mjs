// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./efa-feature-artificer-7-flash-of-genius.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.dnd-forge-artificer.options.Item.efaFlashofGenius";
// A level 1 Wisdom-save spell the foe casts on the ally (at will once lent), as the played Shared Resilience scenario does.
const COMMAND = "Compendium.dnd-players-handbook.spells.Item.phbsplCommand000";
const ALLY = "mmBerserker00000";
const FOE = "mmBanditCaptain0";
// The engine's die cards for this feature posted since `t0` (the page's clock).
const CARDS = (t0) => `return game.messages.contents.filter((m) => (m.timestamp >= ${Number(t0) || 0})
  && m.flags?.["dnd5e-combat"]?.rollBonus?.item === "flash-of-genius")
  .map((m) => m.flags["dnd5e-combat"].rollBonus);`;
// An open engine question whose window names `name`, with a second option.
const ASKED = (name) => `return [...document.querySelectorAll("dialog, .application")].some((e) =>
  e.innerText.includes(${JSON.stringify(String(name ?? ""))}) && !!e.querySelector('[data-action="pick1"]'));`;

// covers: an ally beside the artificer rolls a forced natural 1 on a foe's save; the artificer is asked, accepts, the
// feature's bonus (its Intelligence modifier, at least 1) is added to the ally's total and one use of the feature is spent.
// Without the rule nobody is asked and nothing is added.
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
  const intMod = await h.script(`return Number(${actor}.system.abilities?.int?.mod) || 0;`);
  const expected = Math.max(1, intMod);
  const spent = () => h.script(`return Number(${actor}.items.get(${JSON.stringify(itemId)})?.system.uses.spent) || 0;`);
  const before = await spent();
  const formula = await h.script(`return ${actor}.items.get(${JSON.stringify(itemId)})?.system.activities
    .get("bNm07lCl2t08mOyh")?.roll?.formula ?? null;`);
  const t0 = await h.script("return Date.now();");
  h.log(`feature lent: ${itemId} (${name}); Intelligence modifier ${intMod}, bonus expected ${expected}; activity roll formula ${formula}`);

  // The ally's save forced to a natural 1; the foe's cast is not awaited to its end: the artificer's question comes first.
  await ctx.engine("rigD20", { face: 1, count: 1 });
  const used = await ctx.use({ tokenId: foe.id, itemId: commandId, targetTokenIds: [ally.id], consume: false });
  if (used?.used === false || !used?.usageMessageId) {
    h.expect(false, `the foe's spell could not be cast (${used?.reason ?? used?.error ?? "no usage message"})`);
    return;
  }
  const open = await h.until(async () => (await h.script(ASKED(name))) === true, 30);
  // Options of the question: 0 "keep the roll", 1 add the feature's bonus.
  const asked = open && await h.answer(1);
  h.log(`question for ${name} open: ${open}, answered: ${asked}`);
  h.expect(asked, "check 1: the ally's failed save opens the artificer's question for this feature");

  let card = null;
  await h.until(async () => { card = (await h.script(CARDS(t0)))?.[0] ?? null; return !!card; }, 20);
  h.log(`bonus card ${JSON.stringify(card)}`);
  h.expect(!!card && card.kind === "save" && card.added === expected,
    "check 2: the bonus added to the ally's save is the artificer's Intelligence modifier, at least 1");

  await ctx.settle(used.usageMessageId).catch(() => null);
  let after = before;
  await h.until(async () => (after = await spent()) !== before, 12);
  h.log(`uses spent ${before} -> ${after}`);
  h.expect(after === before + 1, "check 3: one use of the feature is spent");
});
