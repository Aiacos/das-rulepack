// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./tce-feature-warlock-genie-6-elemental-gift.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.dnd-tashas-cauldron.tcoe-character-options.Item.tcoegenElemental";
const FLY = "tny42J8P90AiHMjs";
const EFFECT = "1n5h7rmZUzjU2X4W";
const HOVER = "system.attributes.movement.hover";

// covers: the bonus action used spends one of the item's uses, and the flight effect it places on the warlock carries hover:
// the warlock flies at 30 feet and hovers.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const caster = await h.caster();
  if (!caster) { h.expect(false, "the caster could not be found"); return; }
  const actor = h.actorOf(caster);
  const itemId = await h.give(caster, ITEM);
  await h.pause(1000);
  // The name of the item's own effect, read from the lent item: the copy the activity places carries it.
  const name = await h.script(`return ${actor}.items.get(${JSON.stringify(itemId)})?.effects.get(${JSON.stringify(EFFECT)})?.name ?? null;`);
  const spent = () => h.script(`return Number(${actor}?.items.get(${JSON.stringify(itemId)})?.system.uses.spent) || 0;`);
  const placed = await h.fresh(caster);
  // The effects the use places stay on the actor once the lent item is gone: taken away at the end.
  ctx.restore(async () => {
    const doc = await h.documentOf(caster);
    for (const e of await placed()) await ctx.call("remove-embedded-effect", { ...doc.target, effectId: e._id ?? e.id }).catch(() => {});
  });

  const before = await spent();
  // A utility use with nothing to resolve: read on the actor, not settled.
  const used = await ctx.use({ tokenId: caster.id, itemId, activityId: FLY, targetTokenIds: [] });
  let after = before;
  const paid = await h.until(async () => (after = await spent()) === before + 1, 16);
  h.log(`use: ${JSON.stringify(used)?.slice(0, 200)}, uses spent ${before} -> ${after}`);
  h.expect(used?.used !== false && paid, "check 1: the bonus action spends one use of the feature");

  const state = () => h.script(`const a = ${actor};
    const own = a.effects.filter((e) => !e.disabled && e.name === ${JSON.stringify(name)});
    const keys = own.flatMap((e) => (e.system?.changes ?? e.changes ?? []).map((c) => c.key));
    const m = a.system.attributes.movement;
    return { count: own.length, keys, hover: m.hover === true, fly: Number(m.fly ?? m.speeds?.fly ?? 0) };`);
  let seen = null;
  const flying = await h.until(async () => {
    seen = await state();
    return seen?.count >= 1 && seen.keys.includes(HOVER);
  }, 16);
  h.log(`effect: ${JSON.stringify(seen)}`);
  h.expect(!!name && flying && seen.hover && seen.fly >= 30,
    "check 2: the placed flight effect carries hover, and the warlock flies at 30 feet and hovers");
});
