// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./frhof-feat-boon-of-fortunes-favor.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.dnd-heroes-faerun.options.Item.hofBoonofFortune";
// A cantrip with an Intelligence save, played in other scenarios of this pack; its DC is set to 30 on the lent copy so that
// every save against it fails (nothing left to chance).
const SPELL = "Compendium.dnd-players-handbook.spells.Item.phbsplMindSliver";
const SPELL_ACTIVITY = "pIHrgeAoBDsA7vv8";
const BEARER = "mmBerserker00000";
// The engine's reroll cards for this boon's identifier on a save, posted since `t0` (the page's clock).
const CARDS = (t0) => `return game.messages.contents.filter((m) => (m.timestamp >= ${Number(t0) || 0})
  && m.flags?.["dnd5e-combat"]?.rollBonus?.item === "boon-of-fortunes-favor"
  && m.flags["dnd5e-combat"].rollBonus.kind === "save").map((m) => m.flags["dnd5e-combat"].rollBonus.reroll ?? null);`;

// covers: a forced failed save opens the reroll offer; accepted, the reroll card is posted and the boon's use spent; a second
// failed save before the next turn start gets no offer.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  // A temporary bearer (a game-master creature: its saves are rolled by the engine) and a temporary caster beside the arena's.
  const bearer = await h.target(BEARER);
  const cast = bearer ? await h.cast({ caster: BEARER }, { near: "Lanceur", disposition: 1 }) : null;
  const caster = cast?.caster;
  if (!caster || !bearer) { h.expect(false, "the creatures could not be placed"); return; }
  const itemId = await h.give(bearer, ITEM);
  const spellId = await h.give(caster, SPELL, { spell: true });
  await h.setHp(bearer, 60);
  await h.pause(1500);
  // In combat, on the caster's turn: dnd5e spends a use that comes back at the start of a turn only while its owner is in combat.
  if (!(await h.combat(caster, bearer))) return;

  // The cantrip's save DC fixed at 30 on the caster's copy, read back.
  const spellRef = `${h.actorOf(caster)}.items.get(${JSON.stringify(spellId)})`;
  await h.script(`await ${spellRef}?.update({ "system.activities.${SPELL_ACTIVITY}.save.dc": { calculation: "", formula: "30" } });
    return true;`);
  await h.pause(800);
  const dc = await h.script(`return ${spellRef}?.system.activities.get(${JSON.stringify(SPELL_ACTIVITY)})?.save?.dc?.value ?? null;`);
  h.log(`cantrip save DC on the lent copy: ${dc}`);
  if (!(Number(dc) >= 30)) { h.expect(false, "the cantrip's save DC could not be fixed at 30"); return; }

  const boonRef = `${h.actorOf(bearer)}.items.get(${JSON.stringify(itemId)})`;
  const spent = () => h.script(`return ${boonRef}?.system.uses.spent ?? null;`);
  const before = await spent();
  const t0 = await h.script("return Date.now();");
  // One cast at the bearer, not awaited to its end: the engine's question comes while the save is being judged.
  const castAt = async () => {
    const used = await ctx.use({ tokenId: caster.id, itemId: spellId, activityId: SPELL_ACTIVITY, targetTokenIds: [bearer.id],
      consume: false });
    if (used?.used === false || !used?.usageMessageId) {
      throw new Error(`the cantrip could not be cast (${used?.reason ?? used?.error ?? "no usage message"})`);
    }
    return used.usageMessageId;
  };

  // First failed save: options of the question are 0 "No", 1 the reroll.
  const first = await castAt();
  const asked = await h.answer(1, 30);
  await ctx.settle(first).catch(() => null);
  h.log(`boon uses spent before ${before}, question answered: ${asked}`);
  h.expect(asked, "check 1: the failed save opens the boon's reroll question");

  let cards = [];
  await h.until(async () => { cards = (await h.script(CARDS(t0))) ?? []; return cards.length > 0; }, 20);
  const reroll = cards[0];
  h.log(`reroll cards ${cards.length}: ${JSON.stringify(reroll)}`);
  h.expect(cards.length === 1 && Number.isFinite(reroll?.old) && Number.isFinite(reroll?.new),
    "check 2: one reroll card of this boon is posted, with the old and the new d20");

  const after = await spent();
  h.log(`boon uses spent ${before} -> ${after}`);
  h.expect(before === 0 && after === 1, "check 3: the boon's one use is spent");

  // Second failed save, before any turn start: no use left, no question.
  await h.setHp(bearer, 60);
  const second = await castAt();
  const askedAgain = await h.answer(1, 8);
  await ctx.settle(second).catch(() => null);
  const cardsAfter = (await h.script(CARDS(t0))) ?? [];
  h.log(`second failed save: question ${askedAgain}, reroll cards ${cardsAfter.length}`);
  h.expect(!askedAgain && cardsAfter.length === 1, "check 4: with the use spent, a second failed save gets no reroll offer");
});
