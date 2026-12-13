// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import(
  "./rhw-monster-harkon-lukas-action-multiattack.json", { with: { type: "json" } })).default;
// The monster is placed from its compendium actor; Multiattack is its own embedded item (the id at the end of the item uuid
// Compendium.dnd-ravenloft-horrors-within.actors.Actor.rhwHarkonLukas00.Item.LcP8nktwp4EpulIE), used through its utility
// activity. The attack and the two swaps are found on the placed actor by the start of their English names.
const CREATURE = ["Compendium.dnd-ravenloft-horrors-within.actors.Actor.rhwHarkonLukas00", "rhwHarkonLukas00"];
const ITEM = "LcP8nktwp4EpulIE";
const ACTIVITY = "bdPgLydcrENzFGsd";
const FOE = "mmBanditCaptain0";

// covers: on his turn the monster opens his Multiattack; the plan binds two swipes and the bite/performance swap to the sheet's
// own items, and a swipe and the performance are then not refused for want of an action.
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

  // The features on the placed actor, by the start of their English names: item id, first activity, its activation.
  const found = await h.script(`const a = ${h.actorOf(monster)};
    const pick = (start) => {
      const item = a?.items.find((i) => String(i.flags?.babele?.originalName ?? i.name ?? "").toLowerCase().startsWith(start));
      const act = item ? [...item.system.activities.values()][0] : null;
      return item && act ? { itemId: item.id, activityId: act.id, activation: act.activation?.type ?? null } : null;
    };
    return { swipe: pick("swipe"), bite: pick("bite"), show: pick("enthralling performance") };`);
  h.log(`features: ${JSON.stringify(found)}`);
  const { swipe, bite, show } = found ?? {};
  if (!swipe || !bite || !show) { h.expect(false, "a feature of the plan was not found on the placed monster"); return; }

  const budget = () => ctx.engine("budget", { tokenId: monster.id });
  // Multiattack itself (a utility with nothing to resolve: used, not settled) opens the plan and spends the action.
  await ctx.use({ tokenId: monster.id, itemId: ITEM, activityId: ACTIVITY, targetTokenIds: [], consume: false });
  let b1 = null;
  await h.until(async () => !!(b1 = await budget())?.multi, 16);
  h.log(`after Multiattack: budget ${JSON.stringify(b1)?.slice(0, 800)}`);
  const plan = b1?.multi?.plan ?? {};
  const group = plan.options?.[0]?.[0] ?? {};
  const swap = (plan.replace ?? [])[0] ?? {};
  h.expect(group.n === 2 && (group.refs ?? []).includes(`id:${swipe.itemId}`)
    && swap.n === 1 && (swap.refs ?? []).includes(`id:${bite.itemId}`) && (swap.refs ?? []).includes(`id:${show.itemId}`)
    && Number(b1?.attacks?.granted) === 2,
  "check 1: the opened plan binds two swipes and the bite/performance swap to the sheet's items");

  // The action is spent; the engine's own issue lists for a swipe and for the performance must not say the action is gone.
  const noAction = await h.script('return game.i18n.localize("DND5ECOMBAT.Souci.noAction");');
  const issuesOf = async (f) => (await ctx.engine("issues", { tokenId: monster.id, itemId: f.itemId, activityId: f.activityId })) ?? [];
  const lostAction = (list) => list.some((line) => String(line).includes(noAction));
  const swipeIssues = await issuesOf(swipe);
  const showIssues = await issuesOf(show);
  h.log(`issues inside Multiattack: swipe ${swipeIssues.join(" / ") || "none"}; performance ${showIssues.join(" / ") || "none"}`);
  h.expect(swipe.activation === "action" && Number(b1?.action) === 0 && typeof noAction === "string" && !lostAction(swipeIssues),
    "check 2: with the action spent on Multiattack, a swipe still fits it (no lost-action issue)");
  h.expect(show.activation === "action" && typeof noAction === "string" && !lostAction(showIssues),
    "check 3: the performance still fits Multiattack as its swap (no lost-action issue)");
});
