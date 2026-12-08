// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./tce-option-protection-of-the-talisman.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.dnd-tashas-cauldron.tcoe-character-options.Item.tcoeProtectionOf";
const ACTIVITY = "SHdM3kSPKEH35fBa";
// A cantrip with an Intelligence save, played in other scenarios of this pack; its DC is set to 30 on the lent copy so that
// every save against it fails, the d4 included (nothing left to chance).
const SPELL = "Compendium.dnd-players-handbook.spells.Item.phbsplMindSliver";
const SPELL_ACTIVITY = "pIHrgeAoBDsA7vv8";
const BEARER = "mmBerserker00000";
// The engine's die cards for this item's identifier on a save, posted since `t0` (the page's clock).
const CARDS = (t0) => `return game.messages.contents.filter((m) => (m.timestamp >= ${Number(t0) || 0})
  && m.flags?.["dnd5e-combat"]?.rollBonus?.item === "protection-of-the-talisman"
  && m.flags["dnd5e-combat"].rollBonus.kind === "save").map((m) => m.flags["dnd5e-combat"].rollBonus.added ?? null);`;

// covers: a forced failed save offers the talisman's die; taken, a d4 result is added on a card and one use is spent; with
// every use spent, the next failed save gets no offer.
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
  if (!(await h.combat(caster, bearer))) return;

  // The cantrip's save DC fixed at 30 on the caster's copy, read back.
  const spellRef = `${h.actorOf(caster)}.items.get(${JSON.stringify(spellId)})`;
  await h.script(`await ${spellRef}?.update({ "system.activities.${SPELL_ACTIVITY}.save.dc": { calculation: "", formula: "30" } });
    return true;`);
  await h.pause(800);
  const dc = await h.script(`return ${spellRef}?.system.activities.get(${JSON.stringify(SPELL_ACTIVITY)})?.save?.dc?.value ?? null;`);
  const ref = `${h.actorOf(bearer)}.items.get(${JSON.stringify(itemId)})`;
  const shape = await h.script(`const a = ${ref}?.system.activities.get(${JSON.stringify(ACTIVITY)});
    return { formula: a?.roll?.formula ?? null, uses: ${ref}?.system.uses?.max ?? null };`);
  h.log(`cantrip save DC on the lent copy: ${dc}; talisman activity ${JSON.stringify(shape)}`);
  if (!(Number(dc) >= 30)) { h.expect(false, "the cantrip's save DC could not be fixed at 30"); return; }

  const usesOf = () => h.script(`const u = ${ref}?.system.uses; return u ? { spent: u.spent ?? 0, max: Number(u.max) || 0 } : null;`);
  await h.script(`await ${ref}?.update({ "system.uses.spent": 0 }); return true;`);
  await h.pause(500);
  const before = await usesOf();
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

  // First failed save: options of the question are 0 "No", 1 the die.
  const first = await castAt();
  const asked = await h.answer(1, 30);
  await ctx.settle(first).catch(() => null);
  h.log(`uses before ${JSON.stringify(before)}, question answered: ${asked}`);
  h.expect(asked, "check 1: the failed save opens the talisman's question");

  let cards = [];
  await h.until(async () => (cards = (await h.script(CARDS(t0))) ?? []).length > 0, 20);
  h.log(`die cards: ${JSON.stringify(cards)}`);
  h.expect(cards.length === 1 && Number.isInteger(cards[0]) && cards[0] >= 1 && cards[0] <= 4,
    "check 2: one card of the talisman adds a d4 result to the save");
  const after = await usesOf();
  h.log(`uses after ${JSON.stringify(after)}`);
  h.expect(before?.spent === 0 && after?.spent === 1, "check 3: one use of the talisman is spent");

  // Every use spent: the next failed save gets no question and no card.
  await h.script(`const i = ${ref}; await i?.update({ "system.uses.spent": Number(i.system.uses.max) || 0 }); return true;`);
  await h.setHp(bearer, 60);
  await h.pause(800);
  const second = await castAt();
  const askedAgain = await h.answer(1, 8);
  await ctx.settle(second).catch(() => null);
  const cardsAfter = (await h.script(CARDS(t0))) ?? [];
  h.log(`with no use left: question ${askedAgain}, cards ${cardsAfter.length}`);
  h.expect(!askedAgain && cardsAfter.length === 1, "check 4: with every use spent, a failed save brings no offer");
});
