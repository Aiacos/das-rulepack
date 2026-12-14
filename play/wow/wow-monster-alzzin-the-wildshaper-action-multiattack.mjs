// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import(
  "./wow-monster-alzzin-the-wildshaper-action-multiattack.json", { with: { type: "json" } })).default;
// The monster is placed from its compendium actor; Multiattack is its own embedded item (the id at the end of the item uuid
// Compendium.dnd-world-warcraft.actors.Actor.wowAlzzintheWiZ5.Item.yxkVwRA8RCbuxQPR), used through its utility activity.
// The two features it may swap in are found on the placed actor by their English names.
const CREATURE = ["Compendium.dnd-world-warcraft.actors.Actor.wowAlzzintheWiZ5", "wowAlzzintheWiZ5"];
const ITEM = "yxkVwRA8RCbuxQPR";
const ACTIVITY = "QYQbEYA66Dtia8if";
const FIRST = "enervation";
const SECOND = "wither";
const FOE = "mmBanditCaptain0";

// covers: on his turn the monster opens Multiattack; the plan holds two claws and two separate swap slots, so after one
// swapped feature the other still fits the same action, while the same feature twice does not.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const cast = await h.cast({ monster: CREATURE }, { near: "Lanceur", disposition: -1 });
  const monster = cast?.monster ?? null;
  const other = monster ? await h.cast({ foe: FOE }, { near: "Cible", disposition: 1 }) : null;
  const foe = other?.foe ?? null;
  if (!monster || !foe) { h.expect(false, "the creatures could not be placed"); return; }
  await h.setHp(foe, 100);
  await h.pause(1000);
  if (!(await h.combat(monster, foe))) return;
  await h.pause(800);

  // The swapped-in features on the placed actor: item id, first activity, that activity's activation.
  const find = (want) => h.script(`const a = ${h.actorOf(monster)};
    const want = ${JSON.stringify(want)};
    const named = (i) => String(i.flags?.babele?.originalName ?? i.name ?? "").toLowerCase() === want;
    const item = a?.items.find(named);
    const act = item ? [...item.system.activities.values()][0] : null;
    return item && act ? { itemId: item.id, activityId: act.id, activation: act.activation?.type ?? null } : null;`);
  const first = await find(FIRST);
  const second = await find(SECOND);
  h.log(`swap features: ${JSON.stringify(first)} ${JSON.stringify(second)}`);
  if (!first || !second) { h.expect(false, "the swapped-in features were not found on the placed monster"); return; }

  const budget = () => ctx.engine("budget", { tokenId: monster.id });
  // Multiattack itself (a utility with nothing to resolve: used, not settled) opens the plan and spends the action.
  await ctx.use({ tokenId: monster.id, itemId: ITEM, activityId: ACTIVITY, targetTokenIds: [], consume: false });
  let b1 = null;
  await h.until(async () => !!(b1 = await budget())?.multi, 16);
  h.log(`after Multiattack: budget ${JSON.stringify(b1)?.slice(0, 800)}`);
  const replace = b1?.multi?.plan?.replace ?? [];
  const slot = (mine, theirs) => replace.some((r) => r.n === 1 && (r.refs ?? []).includes(`name:${mine}`)
    && !(r.refs ?? []).includes(`name:${theirs}`));
  h.expect(replace.length === 2 && slot(FIRST, SECOND) && slot(SECOND, FIRST) && Number(b1?.attacks?.granted) === 2,
    "check 1: the opened plan holds two attacks and one swap slot for each of the two features");

  // The first swapped feature used inside the plan (no use spent; its resolution, if any, is not what is checked).
  const used = await ctx.use({ tokenId: monster.id, itemId: first.itemId, activityId: first.activityId,
    targetTokenIds: [foe.id], consume: false });
  if (used?.usageMessageId) await ctx.settle(used.usageMessageId).catch(() => null);
  let b2 = null;
  await h.until(async () => ((b2 = await budget())?.multi?.used ?? []).length === 1, 20);
  h.log(`after ${FIRST}: budget ${JSON.stringify(b2)?.slice(0, 800)}`);

  const noAction = await h.script('return game.i18n.localize("DND5ECOMBAT.Souci.noAction");');
  const issuesOf = async (f) => (await ctx.engine("issues", { tokenId: monster.id, itemId: f.itemId, activityId: f.activityId })) ?? [];
  const otherIssues = await issuesOf(second);
  h.log(`issues of ${SECOND} after ${FIRST}: ${otherIssues.join(" / ") || "none"}`);
  h.expect(first.activation === "action" && second.activation === "action" && (b2?.multi?.used ?? []).length === 1
    && Number(b2?.action) === 0 && typeof noAction === "string" && !otherIssues.some((l) => String(l).includes(noAction)),
  "check 2: after one swapped feature, the other one still fits the open Multiattack (no lost-action issue)");

  const againIssues = await issuesOf(first);
  h.log(`issues of ${FIRST} again: ${againIssues.join(" / ") || "none"}`);
  h.expect(againIssues.some((l) => String(l).includes(noAction)),
    "check 3: the same swapped feature a second time does not fit the plan (the action is gone)");
});
