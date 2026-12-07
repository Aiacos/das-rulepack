// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./efa-feat-aberrant-dragonmark.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.dnd-forge-artificer.options.Item.efaAberrantDrago";
const FORTITUDE = "YX4AZokwMKxkmXs6";
// An SRD spell with a Constitution save and no damage; its effect chosen in advance (as the engine's own scenario does), so
// no question of the caster opens before the bearer's.
const SPELL = "Compendium.dnd5e.spells24.Item.phbsplBlindnessD";
const SPELL_CHOICE = "MIYqFloILx3luzwc";
const BEARER = "mmBanditCaptain0";
// The engine's die cards for this feat, posted since `t0` (the page's clock).
const CARDS = (t0) => `return game.messages.contents.filter((m) => (m.timestamp >= ${Number(t0) || 0})
  && m.flags?.["dnd5e-combat"]?.rollBonus?.item === "aberrant-dragonmark")
  .map((m) => m.flags["dnd5e-combat"].rollBonus);`;
// An open engine question whose window names `name`, with a second option.
const ASKED = (name) => `return [...document.querySelectorAll("dialog, .application")].some((e) =>
  e.innerText.includes(${JSON.stringify(String(name ?? ""))}) && !!e.querySelector('[data-action="pick1"]'));`;

// covers: a forced natural 1 on a Constitution save; the bearer is asked, accepts, a forced 4 is added and the feat's use is
// spent; a second forced failure the same day offers nothing. Without the rule nobody is asked and no use is spent.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const caster = await h.caster();
  // A creature of its own for the run: the feat is created on it, so the engine's data fixes run on the new item.
  const cast = caster ? await h.cast({ bearer: BEARER }, { near: "Cible", disposition: -1 }) : null;
  const bearer = cast?.bearer;
  if (!caster || !bearer) { h.expect(false, "the creatures could not be placed"); return; }
  const actor = h.actorOf(bearer);

  const itemId = await ctx.ensureItem(bearer, ITEM);
  const spellId = await h.give(caster, SPELL, { spell: true });
  await h.setHp(bearer, 100);
  await h.pause(1500);
  await h.script(`await ${actor}.items.get(${JSON.stringify(itemId)})?.update({ "system.uses.spent": 0 }); return true;`);
  const name = await h.script(`return ${actor}.items.get(${JSON.stringify(itemId)})?.name ?? null;`);
  const pays = await h.script(`return ${actor}.items.get(${JSON.stringify(itemId)})?.system.activities
    .get(${JSON.stringify(FORTITUDE)})?.consumption?.targets?.map((t) => t.type) ?? null;`);
  const spent = () => h.script(`return ${actor}.items.get(${JSON.stringify(itemId)})?.system.uses.spent ?? null;`);
  h.log(`feat ${itemId} (${name}) on the bearer, its reaction pays ${JSON.stringify(pays)}; spell ${spellId} on the caster`);

  const castOnBearer = () => ctx.use({ tokenId: caster.id, itemId: spellId, activityType: "save", consume: false,
    targetTokenIds: [bearer.id], usageConfig: { "dnd5e-combat": { choice: SPELL_CHOICE } } });

  // First save: forced to a natural 1; the cast is not awaited to its end, the bearer's question comes first.
  const t0 = await h.script("return Date.now();");
  await ctx.engine("rigD20", { face: 1, count: 1 });
  const first = await castOnBearer();
  if (first?.used === false || !first?.usageMessageId) {
    h.expect(false, `the spell could not be cast (${first?.reason ?? first?.error ?? "no usage message"})`);
    return;
  }
  const open = await h.until(async () => (await h.script(ASKED(name))) === true, 30);
  // The next draw is the feat's die: the rigged draw that gives a 20 on a d20 gives a 4 on a d4. Options: 0 "No", 1 the die.
  if (open) await ctx.engine("rigD20", { face: 20, count: 1 });
  const asked = open && await h.answer(1);
  h.log(`question for ${name} open: ${open}, answered: ${asked}`);
  h.expect(asked, "check 1: the bearer's failed Constitution save opens the question for this feat");

  let card = null;
  await h.until(async () => { card = (await h.script(CARDS(t0)))?.[0] ?? null; return !!card; }, 20);
  h.log(`die card ${JSON.stringify(card)}`);
  h.expect(!!card && card.kind === "save" && card.added === 4 && !card.reroll,
    "check 2: the feat's die (forced to 4) is added to the save, with no reroll of the d20");
  await ctx.settle(first.usageMessageId).catch(() => null);

  const after = await spent();
  h.log(`feat uses spent after the first save: ${after}`);
  h.expect(after === 1, "check 3: the feat's one use is spent by its reaction");

  // Second save the same day, forced to a natural 1 again: the use is gone, nothing is offered.
  const t1 = await h.script("return Date.now();");
  await ctx.engine("rigD20", { face: 1, count: 1 });
  const second = await castOnBearer();
  const again = (second?.usageMessageId) ? await h.until(async () => (await h.script(ASKED(name))) === true, 12) : true;
  if (again) await h.answer(0);
  if (second?.usageMessageId) await ctx.settle(second.usageMessageId).catch(() => null);
  const cards = (await h.script(CARDS(t1))) ?? [];
  h.log(`second save: question open ${again}, new cards ${cards.length}`);
  h.expect(!!second?.usageMessageId && !again && cards.length === 0,
    "check 4: with the use spent, a second failed Constitution save offers nothing");
});
