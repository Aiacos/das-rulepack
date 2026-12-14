// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import(
  "./wow-monster-krikthir-the-gatewatcher-action-multiattack.json", { with: { type: "json" } })).default;
// The monster is placed from its compendium actor; Multiattack is its own embedded item (the id at the end of the item uuid
// Compendium.dnd-world-warcraft.actors.Actor.wowKrikthirtheTz.Item.RrhYWuD5rl3StpTv), used through its utility activity.
// The bite, the claw and the web are the placed actor's own items, found by their ids in the same actor.
const CREATURE = ["Compendium.dnd-world-warcraft.actors.Actor.wowKrikthirtheTz", "wowKrikthirtheTz"];
const ITEM = "RrhYWuD5rl3StpTv";
const ACTIVITY = "kyL6L9l52UwR7D6L";
const BITE = { itemId: "dmenBCrFnDTWfRXj", activityId: "N51kIt7PaDyb0JyQ" };
const CLAW = { itemId: "zuNOm9hnho2zE3zw", activityId: "WYFNnhnMOfOZwkNZ" };
const WEB = { itemId: "UBfAjzGJQyLHOG1y", activityId: "mVGtcNFb9059SvPG" };
const FOE = "mmBanditCaptain0";

// covers: Multiattack opens one Bite plus two Claw strikes; after one claw both the Bite and Mind Web fit, and after two claws
// Mind Web no longer fits while the Bite still does.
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
    const want = ${JSON.stringify([[ITEM, ACTIVITY], [BITE.itemId, BITE.activityId], [CLAW.itemId, CLAW.activityId], [WEB.itemId, WEB.activityId]])};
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
    && opt.some((g) => g.n === 1 && has(g, "bite")) && opt.some((g) => g.n === 2 && has(g, "claw"));
  const swap = (plan.replace ?? []).length === 1 && plan.replace[0].n === 1 && has(plan.replace[0], "mind web")
    && (plan.replace[0].of ?? []).includes("name:claw") && !(plan.replace[0].of ?? []).includes("name:bite");
  h.expect(shape && swap && Number(b1?.attacks?.granted) === 3,
    "check 1: the plan holds one Bite, two Claw strikes, and Mind Web in a Claw slot only");

  const noAction = await h.script('return game.i18n.localize("DND5ECOMBAT.Souci.noAction");');
  const issuesOf = async (f) => (await ctx.engine("issues", { tokenId: monster.id, itemId: f.itemId, activityId: f.activityId })) ?? [];
  const lost = (list) => list.some((l) => String(l).includes(noAction));

  // One claw: a Claw slot and the Bite slot are free, so both the Bite and Mind Web fit.
  await useOn(CLAW);
  let b2 = null;
  await h.until(async () => usedCount(b2 = await budget()) === 1, 20);
  const web1 = await issuesOf(WEB);
  const bite1 = await issuesOf(BITE);
  h.log(`after one claw: budget ${JSON.stringify(b2)?.slice(0, 600)}; web issues: ${web1.join(" / ") || "none"}; bite issues: ${bite1.join(" / ") || "none"}`);
  h.expect(found[3] === "action" && usedCount(b2) === 1 && Number(b2?.action) === 0 && typeof noAction === "string"
    && !lost(web1) && !lost(bite1),
  "check 2: after one claw, both the Bite and Mind Web fit the open Multiattack");

  // A second claw: only the Bite slot is left, and Mind Web may only replace a claw.
  await useOn(CLAW);
  let b3 = null;
  await h.until(async () => usedCount(b3 = await budget()) === 2, 20);
  const web2 = await issuesOf(WEB);
  const bite2 = await issuesOf(BITE);
  h.log(`after two claws: web issues: ${web2.join(" / ") || "none"}; bite issues: ${bite2.join(" / ") || "none"}`);
  h.expect(usedCount(b3) === 2 && lost(web2) && !lost(bite2),
    "check 3: after two claws, Mind Web no longer fits while the Bite still does");
});
