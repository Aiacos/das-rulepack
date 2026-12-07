// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import(
  "./xmm-monster-adult-brass-dragon-legendary-blazing-light.json", { with: { type: "json" } })).default;
// The monster is placed from Compendium.dnd-monster-manual.actors.Actor.mmAdultBrassDrag; the feature is its own item
// (Compendium.dnd-monster-manual.actors.Actor.mmAdultBrassDrag.Item.mmBlazingLight00), used on the placed actor.
const CREATURE = "mmAdultBrassDrag";
const ITEM = "mmBlazingLight00";
const ACTIVITY = "nDYA7LhyZoOMrX6k";
const OTHER = "mmBanditCaptain0";

// covers: on another creature's turn, the legendary use makes the dragon hold one slotless free-cost spell cast for that turn.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const cast = await h.cast({ creature: CREATURE }, { near: "Lanceur", disposition: -1 });
  const dragon = cast?.creature;
  const other = dragon ? await h.target(OTHER) : null;
  if (!dragon || !other) { h.expect(false, "the creatures could not be placed"); return; }
  await h.pause(1000);
  // A combat with the other creature first: the legendary use comes on a turn that is not the dragon's.
  await h.combat(other, dragon);
  await h.pause(800);
  const actor = h.actorOf(dragon);
  const held = () => h.script(`const f = ${actor}?.getFlag("dnd5e-combat", "freeCast") ?? null;
    const c = game.combat; const now = c?.started ? \`\${c.id}.\${c.round}.\${c.turn}\` : null;
    return { item: f?.item ?? null, turn: f?.turn ?? null, now, current: c?.combatant?.tokenId ?? null };`);
  const before = await held();

  // The legendary use: a utility activity with nothing to resolve, used through the runner without spending anything.
  const used = await ctx.use({ tokenId: dragon.id, itemId: ITEM, activityId: ACTIVITY, targetTokenIds: [], consume: false });
  if (used?.usageMessageId) await ctx.settle(used.usageMessageId).catch(() => null);
  const ok = await h.until(async () => (await held()).item === ITEM, 16);
  const after = await held();
  h.log(`before: ${JSON.stringify(before)}, after: ${JSON.stringify(after)}, used: ${used?.used !== false}`);
  h.expect(before.item === null && ok, "check 1: the legendary use makes the dragon hold a free spell cast from this feature");
  h.expect(!!after.now && after.turn === after.now && after.current === other.id,
    "check 2: the held cast belongs to the current turn, which is the other creature's");
});
