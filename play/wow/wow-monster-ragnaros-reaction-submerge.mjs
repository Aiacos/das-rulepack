// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./wow-monster-ragnaros-reaction-submerge.json", { with: { type: "json" } })).default;
// Ragnaros placed from his compendium actor; Submerge is his own embedded item (the id at the end of the item uuid
// Compendium.dnd-world-warcraft.actors.Actor.wowRagnarosjY03L.Item.P8qnWxCkYvJuGtZC).
const CREATURE = "Compendium.dnd-world-warcraft.actors.Actor.wowRagnarosjY03L";
const ITEM = "P8qnWxCkYvJuGtZC";
const SUBMERGE = "oFAuuaf4LbvUTQv2";
const OTHER = "mmBanditCaptain0";
const HEAL = 30;

// covers: submerged (the effect his reaction places on himself), Ragnaros regains 30 hit points when his turn starts; once the
// effect is taken off (he has emerged), his next turn start heals nothing. The item's data alone heals nobody at turn start.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const cast = await h.cast({ creature: CREATURE }, { near: "Lanceur", disposition: -1 });
  const rag = cast?.creature;
  const other = rag ? await h.target(OTHER) : null;
  if (!rag || !other) { h.expect(false, "the creatures could not be placed"); return; }
  await h.pause(1000);
  const max = Number(await h.script(`return ${h.actorOf(rag)}?.system?.attributes?.hp?.max ?? null;`));
  if (!(max > 4 * HEAL)) { h.expect(false, "his hit point maximum could not be read"); return; }
  // Bloodied, and far enough below the maximum that one heal does not reach it.
  const low = Math.max(1, Math.floor(max / 2) - 2 * HEAL);

  // A combat with the other creature first: Ragnaros's turn start comes with the next turn.
  if (!(await h.combat(other, rag))) return;
  await h.pause(800);
  await h.setHp(rag, low);
  await h.pause(800);

  // His reaction used during the other creature's turn, aimed at himself (no use of the item spent): its effect lands on him.
  const fresh = await h.fresh(rag);
  // The effect is known by the name the item gives it: an effect placed by the engine carries its origin in its system data,
  // which the listing of a token's effects does not always give back.
  const effectName = await h.script(`return ${h.actorOf(rag)}?.items.get(${JSON.stringify(ITEM)})?.effects.contents[0]?.name ?? null;`);
  const used = await ctx.use({ tokenId: rag.id, itemId: ITEM, activityId: SUBMERGE, targetTokenIds: [rag.id], consume: false });
  if (used?.usageMessageId) await ctx.settle(used.usageMessageId).catch(() => null);
  let placed = [];
  await h.until(async () => (placed = (await fresh()).filter((e) => (!!effectName && e?.name === effectName)
    || String(e?.origin ?? "").includes(`Item.${ITEM}`))).length > 0, 16);
  h.log(`submerged: use ${used?.used !== false}, effects ${placed.map((e) => e?._id ?? e?.id).join(",") || "none"}, hp ${await h.hp(rag)}`);
  h.expect(placed.length === 1, "check 1: the reaction places its Submerged effect on Ragnaros");

  // His turn starts while submerged.
  if (!(await h.nextTurn())) return;
  await h.until(async () => (await h.hp(rag)) !== low, 16);
  await h.pause(1500);
  const healed = await h.hp(rag);
  h.log(`turn start while submerged: hp ${low} -> ${healed}`);
  h.expect(healed === low + HEAL, `check 2: submerged, he regains ${HEAL} hit points when his turn starts (${low} -> ${healed})`);

  // He emerges: the effect is taken off, as the table does. Then his next turn start.
  const ids = JSON.stringify(placed.map((e) => e?._id ?? e?.id));
  await h.script(`const a = ${h.actorOf(rag)};
    const ids = ${ids}.filter((id) => a.effects.has(id));
    if (ids.length) await a.deleteEmbeddedDocuments("ActiveEffect", ids); return true;`);
  await h.pause(800);
  const before = await h.hp(rag);
  if (!(await h.nextTurn())) return;
  if (!(await h.nextTurn())) return;
  await h.pause(3000);
  const after = await h.hp(rag);
  h.log(`turn start after emerging: hp ${before} -> ${after}`);
  h.expect(healed === low + HEAL && after === before,
    "check 3: once he has emerged, his turn start heals nothing");
});
