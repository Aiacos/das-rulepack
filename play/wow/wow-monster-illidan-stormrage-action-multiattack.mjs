// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import(
  "./wow-monster-illidan-stormrage-action-multiattack.json", { with: { type: "json" } })).default;
// The monster is placed from its compendium actor; Multiattack is its own embedded item (the id at the end of the item uuid
// Compendium.dnd-world-warcraft.actors.Actor.wowIllidanStor7Y.Item.vA6Kqy2XWP4rsHYY), used through its utility activity.
// The three strikes are the placed actor's own items, found by their ids in the same actor.
const CREATURE = ["Compendium.dnd-world-warcraft.actors.Actor.wowIllidanStor7Y", "wowIllidanStor7Y"];
const ITEM = "vA6Kqy2XWP4rsHYY";
const ACTIVITY = "8zG0XWuq66SDCRwH";
const CRASH = { itemId: "bWmjmjEckWhP90Ea", activityId: "luBxX0sMQozxUqPQ" };
const GLAIVE = { itemId: "a10qJNkFtXlz7YWd", activityId: "PmYlsyGW6qY1VHHz" };
const BLAST = { itemId: "IIUjWfU7M0OxVx1G", activityId: "kkN82ES5McrR4pS1" };
const FOE = "mmBanditCaptain0";

// covers: Multiattack opens one Flame Crash plus two Warglaive strikes; Shadow Blast fits while the Flame Crash slot is free,
// and no longer fits once Flame Crash is used, even with a Warglaive slot still open.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const cast = await h.cast({ monster: CREATURE }, { near: "Lanceur", disposition: -1 });
  const monster = cast?.monster ?? null;
  const other = monster ? await h.cast({ foe: FOE }, { near: "Lanceur", disposition: 1 }) : null;
  const foe = other?.foe ?? null;
  if (!monster || !foe) { h.expect(false, "the creatures could not be placed"); return; }
  await h.setHp(foe, 300);
  await h.pause(1000);
  if (!(await h.combat(monster, foe))) return;
  await h.pause(800);

  // The monster's own items, with the activation of the activity each play uses (the plan only governs action uses).
  const found = await h.script(`const a = ${h.actorOf(monster)};
    const want = ${JSON.stringify([[ITEM, ACTIVITY], [CRASH.itemId, CRASH.activityId], [GLAIVE.itemId, GLAIVE.activityId], [BLAST.itemId, BLAST.activityId]])};
    return want.map(([i, x]) => a?.items.get(i)?.system.activities.get(x)?.activation?.type ?? null);`);
  h.log(`activations: ${JSON.stringify(found)}`);
  if (!Array.isArray(found) || found.some((t) => !t)) { h.expect(false, "the monster's own items were not found on the placed actor"); return; }

  const budget = () => ctx.engine("budget", { tokenId: monster.id });
  const usedCount = (b) => (b?.multi?.used ?? []).length;
  const useOn = async (f) => {
    const used = await ctx.use({ tokenId: monster.id, itemId: f.itemId, activityId: f.activityId,
      targetTokenIds: [foe.id], consume: false });
    if (used?.usageMessageId) await ctx.settle(used.usageMessageId).catch(() => null);
  };

  // Multiattack itself (a utility with nothing to resolve: used, not settled) opens the plan and spends the action.
  await ctx.use({ tokenId: monster.id, itemId: ITEM, activityId: ACTIVITY, targetTokenIds: [], consume: false });
  let b1 = null;
  await h.until(async () => !!(b1 = await budget())?.multi, 16);
  h.log(`after Multiattack: budget ${JSON.stringify(b1)?.slice(0, 900)}`);
  const plan = b1?.multi?.plan ?? {};
  const has = (g, name) => (g?.refs ?? []).includes(`name:${name}`);
  const opt = plan.options?.[0] ?? [];
  const shape = (plan.options ?? []).length === 1 && opt.length === 2
    && opt.some((g) => g.n === 1 && has(g, "flame crash")) && opt.some((g) => g.n === 2 && has(g, "warglaive"));
  const swap = (plan.replace ?? []).length === 1 && plan.replace[0].n === 1 && has(plan.replace[0], "shadow blast")
    && (plan.replace[0].of ?? []).includes("name:flame crash") && !(plan.replace[0].of ?? []).includes("name:warglaive");
  h.expect(shape && swap && Number(b1?.attacks?.granted) === 3,
    "check 1: the plan holds one Flame Crash, two Warglaive strikes, and Shadow Blast in the Flame Crash slot only");

  const noAction = await h.script('return game.i18n.localize("DND5ECOMBAT.Souci.noAction");');
  const issuesOf = async (f) => (await ctx.engine("issues", { tokenId: monster.id, itemId: f.itemId, activityId: f.activityId })) ?? [];
  const lost = (list) => list.some((l) => String(l).includes(noAction));

  // One Warglaive strike: the Flame Crash slot is still free, so Shadow Blast fits.
  await useOn(GLAIVE);
  let b2 = null;
  await h.until(async () => usedCount(b2 = await budget()) === 1, 20);
  const blast1 = await issuesOf(BLAST);
  h.log(`after one Warglaive: budget ${JSON.stringify(b2)?.slice(0, 600)}; Shadow Blast issues: ${blast1.join(" / ") || "none"}`);
  h.expect(found[3] === "action" && usedCount(b2) === 1 && Number(b2?.action) === 0 && typeof noAction === "string" && !lost(blast1),
    "check 2: after a Warglaive strike, Shadow Blast still fits the open Multiattack");

  // Flame Crash next: one Warglaive slot remains, but Shadow Blast may only replace Flame Crash.
  await useOn(CRASH);
  let b3 = null;
  await h.until(async () => usedCount(b3 = await budget()) === 2, 20);
  const blast2 = await issuesOf(BLAST);
  const glaive2 = await issuesOf(GLAIVE);
  h.log(`after Flame Crash: Shadow Blast issues: ${blast2.join(" / ") || "none"}; Warglaive issues: ${glaive2.join(" / ") || "none"}`);
  h.expect(usedCount(b3) === 2 && lost(blast2) && !lost(glaive2),
    "check 3: once Flame Crash is used, Shadow Blast no longer fits while a second Warglaive still does");
});
