// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./wow-species-mechagnome-built-for-success.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.dnd-world-warcraft.origins.Item.wowsptBuiltSucce";
// An SRD spell with a Constitution save and no damage, its effect chosen in advance (as the played Aberrant Dragonmark
// scenario does), so no question of the caster opens before the bearer's.
const SPELL = "Compendium.dnd5e.spells24.Item.phbsplBlindnessD";
const SPELL_CHOICE = "MIYqFloILx3luzwc";
const BEARER = "mmBanditCaptain0";
// The engine's die cards for this trait, posted since `t0` (the page's clock).
const CARDS = (t0) => `return game.messages.contents.filter((m) => (m.timestamp >= ${Number(t0) || 0})
  && m.flags?.["dnd5e-combat"]?.rollBonus?.item === "built-for-success")
  .map((m) => m.flags["dnd5e-combat"].rollBonus);`;
// An open engine question whose window names `name`, with a second option.
const ASKED = (name) => `return [...document.querySelectorAll("dialog, .application")].some((e) =>
  e.innerText.includes(${JSON.stringify(String(name ?? ""))}) && !!e.querySelector('[data-action="pick1"]'));`;

// covers: a forced natural 1 on a save; the bearer is asked, accepts, the rule's d4 (forced to 4) is added, and one of the
// trait's uses is spent by its utility activity. Without the rule nobody is asked and no use is spent.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const caster = await h.caster();
  const cast = caster ? await h.cast({ bearer: BEARER }, { near: "Cible", disposition: -1 }) : null;
  const bearer = cast?.bearer;
  if (!caster || !bearer) { h.expect(false, "the creatures could not be placed"); return; }
  const actor = h.actorOf(bearer);

  const itemId = await h.give(bearer, ITEM);
  const spellId = await h.give(caster, SPELL, { spell: true });
  await h.setHp(bearer, 100);
  await h.pause(1500);
  await h.script(`await ${actor}.items.get(${JSON.stringify(itemId)})?.update({ "system.uses.spent": 0 }); return true;`);
  const name = await h.script(`return ${actor}.items.get(${JSON.stringify(itemId)})?.name ?? null;`);
  const spent = () => h.script(`return ${actor}.items.get(${JSON.stringify(itemId)})?.system.uses.spent ?? null;`);
  const max = await h.script(`return ${actor}.items.get(${JSON.stringify(itemId)})?.system.uses.max ?? null;`);
  h.log(`trait ${itemId} (${name}) on the bearer, uses max ${max}; spell ${spellId} on the caster`);

  // The save forced to a natural 1; the cast is not awaited to its end, the bearer's question comes first.
  const t0 = await h.script("return Date.now();");
  await ctx.engine("rigD20", { face: 1, count: 1 });
  const first = await ctx.use({ tokenId: caster.id, itemId: spellId, activityType: "save", consume: false,
    targetTokenIds: [bearer.id], usageConfig: { "dnd5e-combat": { choice: SPELL_CHOICE } } });
  if (first?.used === false || !first?.usageMessageId) {
    h.expect(false, `the spell could not be cast (${first?.reason ?? first?.error ?? "no usage message"})`);
    return;
  }
  const open = await h.until(async () => (await h.script(ASKED(name))) === true, 30);
  // The next draw is the trait's die: the rigged draw that gives a 20 on a d20 gives a 4 on a d4. Options: 0 "No", 1 the die.
  if (open) await ctx.engine("rigD20", { face: 20, count: 1 });
  const asked = open && await h.answer(1);
  h.log(`question for ${name} open: ${open}, answered: ${asked}`);
  h.expect(asked, "check 1: the bearer's failed save opens the question for this trait");

  let card = null;
  await h.until(async () => { card = (await h.script(CARDS(t0)))?.[0] ?? null; return !!card; }, 20);
  h.log(`die card ${JSON.stringify(card)}`);
  h.expect(!!card && card.kind === "save" && card.added === 4 && !card.reroll && !card.luck,
    "check 2: the rule's d4 (forced to 4) is added to the save, the d20 not rerolled");
  await ctx.settle(first.usageMessageId).catch(() => null);

  const after = await spent();
  h.log(`trait uses spent after the save: ${after}`);
  h.expect(after === 1, "check 3: one use of the trait is spent by its activity");
});
