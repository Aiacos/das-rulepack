// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import(
  "./wow-monster-nerubian-warrior-action-multiattack.json", { with: { type: "json" } })).default;
// The monster is placed from its compendium actor; Multiattack is its own embedded item (the id at the end of the item uuid
// Compendium.dnd-world-warcraft.actors.Actor.wowNerubianWarfV.Item.Qqs0IefyOydXzgXk), used through its utility activity.
// The bite, the claw and the web strand are the placed actor's own items, found by their ids in the same actor.
const CREATURE = ["Compendium.dnd-world-warcraft.actors.Actor.wowNerubianWarfV", "wowNerubianWarfV"];
const ITEM = "Qqs0IefyOydXzgXk";
const ACTIVITY = "Do4T9rVMmKP0Czek";
const BITE = { itemId: "t4hMmrPxApLQmb7v", activityId: "u5cZdD5cHxmeMCJN" };
const CLAW = { itemId: "M5TgF1SEYNUtAE3K", activityId: "lyGjiB42iBFEnkbS" };
const WEB = { itemId: "0c2YKnpa1NA4fPfJ", activityId: "ZR3RReBf2x4hbUKN" };
const FOE = "mmBanditCaptain0";

// covers: Multiattack opens a plan of one bite and two claws where the web strand may stand in for one claw; after a bite and
// a claw the web strand still fits the action, and after it no further claw does.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const cast = await h.cast({ monster: CREATURE }, { near: "Lanceur", disposition: -1 });
  const monster = cast?.monster ?? null;
  const other = monster ? await h.cast({ foe: FOE }, { near: "Lanceur", disposition: 1 }) : null;
  const foe = other?.foe ?? null;
  if (!monster || !foe) { h.expect(false, "the creatures could not be placed"); return; }
  await h.setHp(foe, 200);
  await h.pause(1000);
  if (!(await h.combat(monster, foe))) return;
  await h.pause(800);

  const present = await h.script(`const a = ${h.actorOf(monster)};
    return [${JSON.stringify(ITEM)}, ${JSON.stringify(BITE.itemId)}, ${JSON.stringify(CLAW.itemId)}, ${JSON.stringify(WEB.itemId)}]
      .every((id) => !!a?.items.get(id));`);
  if (!present) { h.expect(false, "the monster's own items were not found on the placed actor"); return; }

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
  const has = (list, name) => (list ?? []).includes(`name:${name}`);
  const groups = (plan.options ?? [])[0] ?? [];
  const shape = (plan.options ?? []).length === 1 && groups.length === 2
    && groups.some((g) => g.n === 1 && has(g.refs, "bite")) && groups.some((g) => g.n === 2 && has(g.refs, "claw"));
  const swap = (plan.replace ?? []).some((r) => r.n === 1 && has(r.refs, "web strand") && has(r.of, "claw") && !has(r.of, "bite"));
  h.expect(shape && swap && Number(b1?.attacks?.granted) === 3,
    "check 1: the opened plan is one bite and two claws, with the web strand allowed in place of one claw");

  // A bite and a claw inside the plan (their hits are not what is checked).
  await useOn(BITE);
  await h.until(async () => usedCount(await budget()) === 1, 20);
  await useOn(CLAW);
  let b2 = null;
  await h.until(async () => usedCount(b2 = await budget()) === 2, 20);
  h.log(`after a bite and a claw: budget ${JSON.stringify(b2)?.slice(0, 900)}`);

  const noAction = await h.script('return game.i18n.localize("DND5ECOMBAT.Souci.noAction");');
  const issuesOf = async (f) => (await ctx.engine("issues", { tokenId: monster.id, itemId: f.itemId, activityId: f.activityId })) ?? [];
  const webIssues = await issuesOf(WEB);
  h.log(`issues of the web strand after a bite and a claw: ${webIssues.join(" / ") || "none"}`);
  h.expect(usedCount(b2) === 2 && Number(b2?.action) === 0 && typeof noAction === "string"
    && !webIssues.some((l) => String(l).includes(noAction)),
  "check 2: after a bite and a claw the web strand still fits the open Multiattack (no lost-action issue)");

  // The web strand took the second claw's place: one more claw is one use too many.
  await useOn(WEB);
  let b3 = null;
  await h.until(async () => usedCount(b3 = await budget()) === 3, 20);
  h.log(`after the web strand: budget ${JSON.stringify(b3)?.slice(0, 900)}`);
  const clawIssues = await issuesOf(CLAW);
  h.log(`issues of a further claw: ${clawIssues.join(" / ") || "none"}`);
  h.expect(usedCount(b3) === 3 && clawIssues.some((l) => String(l).includes(noAction)),
    "check 3: after a bite, a claw and the web strand, a further claw no longer fits the action");
});
