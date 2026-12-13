// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import(
  "./rhw-monster-loup-garou-action-multiattack.json", { with: { type: "json" } })).default;
// The monster is placed from its compendium actor; Multiattack is its own embedded item (the id at the end of the item uuid
// Compendium.dnd-ravenloft-horrors-within.actors.Actor.rhwLoupGarou0000.Item.XpPJ4obwe52rHsYZ), used through its utility
// activity. The two strikes and the swap are found on the placed actor by the start of their English names (the sheet adds a
// form tag after each name), so a wrong identifier in the rule leaves them out of the plan and check 1 fails.
const CREATURE = ["Compendium.dnd-ravenloft-horrors-within.actors.Actor.rhwLoupGarou0000", "rhwLoupGarou0000"];
const ITEM = "XpPJ4obwe52rHsYZ";
const ACTIVITY = "lvARceRdg3asU00c";
const FOE = "mmBanditCaptain0";

// covers: on its turn the monster opens its Multiattack; the plan binds the blade/claw pair and the bite swap to the sheet's
// own items, and a blade strike and the bite are then not refused for want of an action.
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
      const item = a?.items.find((i) => i.id !== ${JSON.stringify(ITEM)}
        && String(i.flags?.babele?.originalName ?? i.name ?? "").toLowerCase().startsWith(start));
      const act = item ? [...item.system.activities.values()][0] : null;
      return item && act ? { itemId: item.id, activityId: act.id, activation: act.activation?.type ?? null,
        identifier: item.system?.identifier ?? null } : null;
    };
    return { blade: pick("longsword"), claw: pick("rend"), bite: pick("bite") };`);
  h.log(`features: ${JSON.stringify(found)}`);
  const { blade, claw, bite } = found ?? {};
  if (!blade || !claw || !bite) { h.expect(false, "a feature of the plan was not found on the placed monster"); return; }

  const budget = () => ctx.engine("budget", { tokenId: monster.id });
  // Multiattack itself (a utility with nothing to resolve: used, not settled) opens the plan and spends the action.
  await ctx.use({ tokenId: monster.id, itemId: ITEM, activityId: ACTIVITY, targetTokenIds: [], consume: false });
  let b1 = null;
  await h.until(async () => !!(b1 = await budget())?.multi, 16);
  h.log(`after Multiattack: budget ${JSON.stringify(b1)?.slice(0, 800)}`);
  const plan = b1?.multi?.plan ?? {};
  const group = plan.options?.[0]?.[0] ?? {};
  const swap = (plan.replace ?? [])[0] ?? {};
  h.expect(group.n === 2 && (group.refs ?? []).includes(`id:${blade.itemId}`) && (group.refs ?? []).includes(`id:${claw.itemId}`)
    && swap.n === 1 && (swap.refs ?? []).includes(`id:${bite.itemId}`) && !(group.refs ?? []).includes(`id:${bite.itemId}`)
    && Number(b1?.attacks?.granted) === 2,
  "check 1: the opened plan binds the blade/claw pair and the bite swap to the sheet's items");

  // The action is spent; the engine's own issue lists for a blade strike and for the bite must not say the action is gone.
  const noAction = await h.script('return game.i18n.localize("DND5ECOMBAT.Souci.noAction");');
  const issuesOf = async (f) => (await ctx.engine("issues", { tokenId: monster.id, itemId: f.itemId, activityId: f.activityId })) ?? [];
  const lostAction = (list) => list.some((line) => String(line).includes(noAction));
  const bladeIssues = await issuesOf(blade);
  const biteIssues = await issuesOf(bite);
  h.log(`issues inside Multiattack: blade ${bladeIssues.join(" / ") || "none"}; bite ${biteIssues.join(" / ") || "none"}`);
  h.expect(blade.activation === "action" && Number(b1?.action) === 0 && typeof noAction === "string" && !lostAction(bladeIssues),
    "check 2: with the action spent on Multiattack, a blade strike still fits it (no lost-action issue)");
  h.expect(bite.activation === "action" && typeof noAction === "string" && !lostAction(biteIssues),
    "check 3: the bite still fits Multiattack as its swap (no lost-action issue)");
});
