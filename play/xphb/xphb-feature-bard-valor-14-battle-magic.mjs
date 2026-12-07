// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./xphb-feature-bard-valor-14-battle-magic.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.dnd-players-handbook.classes.Item.phbbrdBattleMagi";
// A cantrip cast with an action (a save activity), played on its own in another scenario of this pack.
const SPELL = "Compendium.dnd-players-handbook.spells.Item.phbsplMindSliver";
const SPELL_ACTIVITY = "pIHrgeAoBDsA7vv8";
const FOE = "mmBanditCaptain0";

// covers: on the bard's turn, a one-action cantrip is cast; the engine offers the feature, it is taken, and the turn's budget
// shows the Bonus Action spent and one free weapon attack opened.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const bard = await h.caster();
  const foe = await h.target(FOE);
  if (!bard || !foe) { h.expect(false, "the creatures could not be placed"); return; }
  await h.give(bard, ITEM);
  const spellId = await h.give(bard, SPELL, { spell: true });
  await h.setHp(foe, 100);
  await h.pause(1000);
  if (!(await h.combat(bard, foe))) return;

  // The bard's own turn: the rule asks for it, and the engine charges the turn's budget only then.
  const current = await h.script("return game.combat?.combatant?.tokenId ?? null;");
  if (current !== bard.id && !(await h.casterTurn(bard))) {
    h.expect(false, "the bard's turn never came");
    return;
  }
  const budget = async () => {
    const b = await ctx.engine("budget", { tokenId: bard.id }).catch(() => null);
    return b ? { action: Number(b.action), bonus: Number(b.bonus), flurry: Number(b.flurry ?? 0), any: b.flurryAny === true } : null;
  };
  const before = await budget();
  h.log(`budget at the turn's start: ${JSON.stringify(before)}`);

  // The cantrip, not awaited to its end: the engine's question comes right after its card.
  const cast = await ctx.use({ tokenId: bard.id, itemId: spellId, activityId: SPELL_ACTIVITY, targetTokenIds: [foe.id] });
  if (cast?.used === false || !cast?.usageMessageId) {
    h.expect(false, `the cantrip could not be cast (${cast?.reason ?? cast?.error ?? "no usage message"})`);
    return;
  }
  // Options of the question: 0 "No", 1 the feature's Bonus Action.
  const asked = await h.answer(1);
  await ctx.settle(cast.usageMessageId).catch(() => null);
  h.log(`question after the cantrip answered: ${asked}`);
  h.expect(asked, "check 1: after the one-action cantrip, the engine offers the feature's Bonus Action");

  let after = null;
  await h.until(async () => {
    after = await budget();
    return !!after && after.flurry > 0;
  }, 16);
  h.log(`budget after the feature: ${JSON.stringify(after)} (before ${JSON.stringify(before)})`);
  h.expect(!!before && !!after && before.flurry === 0 && after.flurry === 1 && after.any && after.bonus === before.bonus - 1,
    "check 2: the Bonus Action is spent and one free weapon attack is opened for the turn");
});
