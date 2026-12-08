// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./tce-feature-cleric-order-6-embodiment-of-the-law.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.dnd-tashas-cauldron.tcoe-character-options.Item.tcoeordEmbodimen";
const USE = "2gWFIUSEq9NVIxGc";
// An enchantment spell cast with one action (lent at will), as other played scenarios of the pack lend it.
const COMMAND = "Compendium.dnd-players-handbook.spells.Item.phbsplCommand000";
const FOE = "mmBanditCaptain0";

// covers: on the cleric's turn the feature is used, the engine holds a quickening for the next spell, and the one-action
// enchantment spell cast next spends the Bonus Action, not the action. Without the rule nothing is held and the action is spent.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const cleric = await h.caster();
  const foe = await h.target(FOE);
  if (!cleric || !foe) { h.expect(false, "the creatures could not be placed"); return; }
  const actor = h.actorOf(cleric);
  const itemId = await h.give(cleric, ITEM);
  const spellId = await h.give(cleric, COMMAND, { spell: true });
  await h.setHp(foe, 100);
  await h.pause(1000);
  // Nothing held from an earlier run.
  await h.script(`await ${actor}.unsetFlag("dnd5e-combat", "metamagic"); return true;`);
  if (!(await h.combat(cleric, foe))) return;

  // The cleric's own turn: the engine charges the turn's budget only then.
  const current = await h.script("return game.combat?.combatant?.tokenId ?? null;");
  if (current !== cleric.id && !(await h.casterTurn(cleric))) {
    h.expect(false, "the cleric's turn never came");
    return;
  }
  const budget = async () => {
    const b = await ctx.engine("budget", { tokenId: cleric.id }).catch(() => null);
    return b ? { action: Number(b.action), bonus: Number(b.bonus) } : null;
  };
  const held = () => h.script(`return ${actor}.getFlag("dnd5e-combat", "metamagic")?.kinds ?? [];`);

  // The feature used (a utility with nothing to resolve: read on the actor, not settled).
  const used = await ctx.use({ tokenId: cleric.id, itemId, activityId: USE, targetTokenIds: [], consume: false });
  let kinds = [];
  await h.until(async () => (kinds = (await held()) ?? []).includes("quickened"), 16);
  h.log(`use: ${used?.used !== false && !!used?.usageMessageId}, held for the next spell: ${JSON.stringify(kinds)}`);
  h.expect(kinds.includes("quickened"), "check 1: using the feature holds a quickening for the cleric's next spell");

  const before = await budget();
  h.log(`budget before the spell: ${JSON.stringify(before)}`);
  const cast = await ctx.use({ tokenId: cleric.id, itemId: spellId, targetTokenIds: [foe.id], consume: false });
  if (cast?.used === false || !cast?.usageMessageId) {
    h.expect(false, `the spell could not be cast (${cast?.reason ?? cast?.error ?? "no usage message"})`);
    return;
  }
  await ctx.settle(cast.usageMessageId).catch(() => null);
  let after = null;
  await h.until(async () => {
    after = await budget();
    return !!after && !!before && (after.bonus !== before.bonus || after.action !== before.action);
  }, 16);
  h.log(`budget after the spell: ${JSON.stringify(after)} (before ${JSON.stringify(before)})`);
  h.expect(!!before && !!after && after.bonus === before.bonus - 1 && after.action === before.action,
    "check 2: the one-action enchantment spell spends the Bonus Action and leaves the action");
});
