// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./tce-feature-monk-astral-self-6-visage-of-the-astral-self.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.dnd-tashas-cauldron.tcoe-character-options.Item.tcoeastVisageOfT";
const VISAGE = "fFgYQ3rpWi1Dhtri";
const EFFECT = "R6JJ8IScwXNbppLJ";
// A temporary bearer without darkvision, and a creature to look at: nothing of the arena's own caster plays a part.
const BEARER = "mmBerserker00000";
const SEEN = "mmBanditCaptain0";

// covers: in a scene without light the bearer cannot see a nearby creature; with the visage it sees it, has advantage on
// Insight and Intimidation and no Truesight; made Incapacitated, the visage ends and the creature is unseen again.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const cast = await h.cast({ bearer: BEARER }, { near: "Cible", disposition: 1 });
  const bearer = cast?.bearer;
  if (!bearer) { h.expect(false, "the bearer could not be placed"); return; }
  const other = await h.target(SEEN);
  if (!other) return;
  const actor = h.actorOf(bearer);
  const itemId = await h.give(bearer, ITEM);
  // The engine corrects the lent item's effect on its creation (the active game master): wait for it.
  const keys = () => h.script(`const e = ${actor}?.items.get(${JSON.stringify(itemId)})?.effects.get(${JSON.stringify(EFFECT)});
    return (e?.system?.changes ?? e?.changes ?? []).map((c) => c.key);`);
  const fixed = await h.until(async () => ((await keys()) ?? []).some((k) => String(k).includes("skills.ins")), 16);
  // In combat a creature of the game master sees all around it, not only ahead.
  if (!(await h.combat(bearer, other))) return;
  await h.darkness();
  const sees = async () => (await ctx.engine("sees", { observerId: bearer.id, targetId: other.id }))?.sees === true;
  const before = await sees();
  h.log(`effect keys: ${JSON.stringify(await keys())}, sees before: ${before}`);
  h.expect(fixed && !before, "check 1: without light and before the visage, the bearer does not see the creature");

  const name = await h.script(`return ${actor}.items.get(${JSON.stringify(itemId)})?.effects.get(${JSON.stringify(EFFECT)})?.name ?? null;`);
  const placed = await h.fresh(bearer);
  const visage = async () => (await placed()).filter((e) => e.name === name || String(e?.origin ?? "").includes(`Item.${itemId}`));
  const used = await ctx.use({ tokenId: bearer.id, itemId, activityId: VISAGE, targetTokenIds: [], consume: false });
  if (used?.usageMessageId) await ctx.settle(used.usageMessageId).catch(() => null);
  const on = await h.until(async () => (await visage()).length === 1, 16);
  const traits = () => h.script(`const s = ${actor}?.system;
    return { ins: s?.skills?.ins?.roll?.mode ?? null, itm: s?.skills?.itm?.roll?.mode ?? null,
      prc: s?.skills?.prc?.roll?.mode ?? null, truesight: Number(s?.attributes?.senses?.ranges?.truesight) || 0 };`);
  const t = await traits();
  h.log(`used: ${used?.used !== false}, visage effects: ${(await visage()).length}, traits: ${JSON.stringify(t)}`);
  h.expect(on && t?.ins === 1 && t?.itm === 1 && t?.prc !== 1 && t?.truesight === 0,
    "check 2: with the visage, advantage on Insight and Intimidation only, and no Truesight");

  const sight = await h.until(sees, 8);
  h.expect(on && sight, "check 3: with the visage, the bearer sees the creature without light");

  await h.status(bearer, "incapacitated");
  const off = await h.until(async () => (await visage()).length === 0, 16);
  const after = await sees();
  h.log(`after Incapacitated: visage effects ${(await visage()).length}, sees ${after}`);
  h.expect(on && off && !after, "check 4: Incapacitated, the visage ends and the creature is unseen again");
});
