// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./tce-option-pact-of-the-talisman.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.dnd-tashas-cauldron.tcoe-character-options.Item.tcoePactOfTheTal";
const ACTIVITY = "dnd5eactivity000";
// A temporary bearer: nothing of the arena's own caster (its class, features, items) plays a part.
const BEARER = "mmBerserker00000";
const SKILL = "ath";
// Since `t0` (the page's clock): the engine's die cards for this item's identifier on a check.
const CARDS = (t0) => `return game.messages.contents.filter((m) => (m.timestamp >= ${Number(t0) || 0})
  && m.flags?.["dnd5e-combat"]?.rollBonus?.item === "pact-of-the-talisman"
  && m.flags["dnd5e-combat"].rollBonus.kind === "check").map((m) => m.flags["dnd5e-combat"].rollBonus.added ?? null);`;

// covers: an Athletics check set out of reach offers the talisman's die; taken, a d4 result is added on a card and one use is
// spent; with every use spent, the next failed check asks nothing.
export default handWritten(json, async (h) => {
  const cast = await h.cast({ bearer: BEARER }, { near: "Cible lointaine", disposition: 1 });
  const bearer = cast?.bearer;
  if (!bearer) { h.expect(false, "the bearer could not be placed"); return; }
  const actor = h.actorOf(bearer);
  const itemId = await h.give(bearer, ITEM);
  await h.pause(1500);

  const ref = `${actor}.items.get(${JSON.stringify(itemId)})`;
  const usesOf = () => h.script(`const u = ${ref}?.system.uses; return u ? { spent: u.spent ?? 0, max: Number(u.max) || 0 } : null;`);
  const mod = await h.script(`return ${actor}.system.skills?.${SKILL}?.total ?? null;`);
  const shape = await h.script(`const a = ${ref}?.system.activities.get(${JSON.stringify(ACTIVITY)});
    return { formula: a?.roll?.formula ?? null, uses: ${ref}?.system.uses?.max ?? null };`);
  h.log(`Athletics modifier ${mod}; talisman activity ${JSON.stringify(shape)}`);
  if (!Number.isFinite(mod)) { h.expect(false, "the Athletics modifier could not be read"); return; }
  // A DC one above the best possible total: every check misses it, whatever the d20 shows.
  const dc = mod + 21;
  const check = () => h.script(`${actor}.rollSkill({ skill: "${SKILL}", target: ${dc} }, { configure: false }); return true;`);

  await h.script(`await ${ref}?.update({ "system.uses.spent": 0 }); return true;`);
  await h.pause(500);
  const before = await usesOf();
  const t0 = await h.script("return Date.now();");
  await check();
  const asked = await h.answer(1, 30);
  h.log(`uses before ${JSON.stringify(before)}, question answered: ${asked}`);
  h.expect(asked, "check 1: a failed Athletics check offers the talisman's die");

  let cards = [];
  await h.until(async () => (cards = (await h.script(CARDS(t0))) ?? []).length > 0, 20);
  await h.pause(1000);
  h.log(`die cards: ${JSON.stringify(cards)}`);
  h.expect(cards.length === 1 && Number.isInteger(cards[0]) && cards[0] >= 1 && cards[0] <= 4,
    "check 2: one card of the talisman adds a d4 result to the check");
  const after = await usesOf();
  h.log(`uses after ${JSON.stringify(after)}`);
  h.expect(before?.spent === 0 && after?.spent === 1, "check 3: one use of the talisman is spent");

  // Every use spent: the next failed check asks nothing and posts no card.
  await h.script(`const i = ${ref}; await i?.update({ "system.uses.spent": Number(i.system.uses.max) || 0 }); return true;`);
  await h.pause(800);
  await check();
  const askedAgain = await h.answer(1, 10);
  const cardsAfter = (await h.script(CARDS(t0))) ?? [];
  h.log(`with no use left: question ${askedAgain}, cards ${cardsAfter.length}`);
  h.expect(!askedAgain && cardsAfter.length === 1, "check 4: with every use spent, a failed check brings no offer");
});
