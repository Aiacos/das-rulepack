// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./wow-monster-anubarak-reaction-submerge.json", { with: { type: "json" } })).default;
// Anub'arak placed from his compendium actor; Submerge is his own embedded item (the id at the end of the item uuid
// Compendium.dnd-world-warcraft.actors.Actor.wowAnubarakLx3lz.Item.0IQFCyAZus7Tf5lM).
const CREATURE = "Compendium.dnd-world-warcraft.actors.Actor.wowAnubarakLx3lz";
const ITEM = "0IQFCyAZus7Tf5lM";
const SUBMERGE = "wtlL54hPDGsFzI2S";
const OTHER = "mmBanditCaptain0";
const HEAL = 30;

// covers: submerged (Total Cover from his reaction), Anub'arak regains 30 hit points when his turn starts; once the cover
// is taken off (he has emerged), his next turn start heals nothing. The item's data alone heals nobody at turn start.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const cast = await h.cast({ creature: CREATURE }, { near: "Lanceur", disposition: -1 });
  const anub = cast?.creature;
  const other = anub ? await h.target(OTHER) : null;
  if (!anub || !other) { h.expect(false, "the creatures could not be placed"); return; }
  await h.pause(1000);
  const max = Number(await h.script(`return ${h.actorOf(anub)}?.system?.attributes?.hp?.max ?? null;`));
  if (!(max > 2 * HEAL + 10)) { h.expect(false, "his hit point maximum could not be read"); return; }
  // Bloodied, and far enough below the maximum that one heal does not reach it.
  const low = Math.max(1, Math.floor(max / 2) - 2 * HEAL);

  // A combat with the other creature first: Anub'arak's turn start comes with the next turn.
  if (!(await h.combat(other, anub))) return;
  await h.pause(800);
  await h.setHp(anub, low);
  await h.pause(800);

  // His reaction used during the other creature's turn (no use of the item spent): the cover effect is placed on him.
  const used = await ctx.use({ tokenId: anub.id, itemId: ITEM, activityId: SUBMERGE, targetTokenIds: [anub.id], consume: false });
  if (used?.usageMessageId) await ctx.settle(used.usageMessageId).catch(() => null);
  const covered = await h.until(async () => h.hasStatus(anub, "coverTotal"), 16);
  h.log(`submerged: use ${used?.used !== false}, total cover ${covered}, hp ${await h.hp(anub)}`);
  h.expect(covered, "check 1: the reaction places Total Cover on Anub'arak");

  // His turn starts while submerged.
  if (!(await h.nextTurn())) return;
  await h.until(async () => (await h.hp(anub)) !== low, 16);
  await h.pause(1500);
  const healed = await h.hp(anub);
  h.log(`turn start while submerged: hp ${low} -> ${healed}`);
  h.expect(healed === low + HEAL, `check 2: submerged, he regains ${HEAL} hit points when his turn starts (${low} -> ${healed})`);

  // He emerges: the cover effect is taken off, as the table does. Then his next turn start.
  await h.script(`const a = ${h.actorOf(anub)};
    const ids = a.effects.filter((e) => e.statuses.has("coverTotal")).map((e) => e.id);
    if (ids.length) await a.deleteEmbeddedDocuments("ActiveEffect", ids); return true;`);
  await h.pause(800);
  const before = await h.hp(anub);
  if (!(await h.nextTurn())) return;
  if (!(await h.nextTurn())) return;
  await h.pause(3000);
  const after = await h.hp(anub);
  h.log(`turn start after emerging: hp ${before} -> ${after}`);
  h.expect(healed === low + HEAL && after === before,
    "check 3: once he has emerged, his turn start heals nothing");
});
