// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import(
  "./rhw-monster-relentless-nightmare-action-multiattack.json", { with: { type: "json" } })).default;
// The monster is placed from its compendium actor; Multiattack is its own embedded item (the id at the end of the item uuid
// Compendium.dnd-ravenloft-horrors-within.actors.Actor.rhwRelentlessNig.Item.NougO4ghmlVxJCDo), used through its utility
// activity. The spear and the gaze are found on the placed actor by their dnd5e identifiers.
const CREATURE = ["Compendium.dnd-ravenloft-horrors-within.actors.Actor.rhwRelentlessNig", "rhwRelentlessNig"];
const ITEM = "NougO4ghmlVxJCDo";
const ACTIVITY = "zFMgvGS2b3hKlhM6";
const FOE = "mmBanditCaptain0";

// covers: on its turn the monster opens its Multiattack; the declared plan names the spear by identifier and by both apostrophe
// forms, holds one swap for the gaze, and neither the spear nor the gaze is then refused for want of an action.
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

  // The spear and the gaze on the placed actor: item id, first activity, its activation.
  const parts = await h.script(`const a = ${h.actorOf(monster)};
    const one = (ident) => { const item = a?.items.find((i) => i.system?.identifier === ident);
      const act = item ? [...item.system.activities.values()][0] : null;
      return item && act ? { itemId: item.id, activityId: act.id, activation: act.activation?.type ?? null } : null; };
    return { spear: one("haunters-spear"), gaze: one("exhausting-gaze") };`);
  h.log(`spear and gaze: ${JSON.stringify(parts)}`);
  const spear = parts?.spear ?? null;
  const gaze = parts?.gaze ?? null;
  if (!spear || !gaze) { h.expect(false, "the spear or the gaze was not found on the placed monster"); return; }

  const budget = () => ctx.engine("budget", { tokenId: monster.id });
  // Multiattack itself (a utility with nothing to resolve: used, not settled) opens the plan and spends the action.
  await ctx.use({ tokenId: monster.id, itemId: ITEM, activityId: ACTIVITY, targetTokenIds: [], consume: false });
  let b1 = null;
  await h.until(async () => !!(b1 = await budget())?.multi, 16);
  h.log(`after Multiattack: budget ${JSON.stringify(b1)?.slice(0, 700)}`);
  const groups = (b1?.multi?.plan?.options ?? []).flat();
  const replace = b1?.multi?.plan?.replace ?? [];
  // Only the declared plan carries the item's id AND the straight-apostrophe name in one group: the text reading gives one or the other.
  h.expect(groups.some((g) => g.n === 2 && (g.refs ?? []).includes(`id:${spear.itemId}`) && (g.refs ?? []).includes("name:haunter's spear"))
    && replace.some((r) => r.n === 1 && (r.refs ?? []).includes(`id:${gaze.itemId}`))
    && Number(b1?.attacks?.granted) === 2,
  "check 1: the opened plan is the declared one: two spear attacks and one swap for the gaze");

  // The action is spent; the engine's own issue list for the spear and for the gaze must not say the action is gone.
  const noAction = await h.script('return game.i18n.localize("DND5ECOMBAT.Souci.noAction");');
  const issuesOf = async (p) => (await ctx.engine("issues", { tokenId: monster.id, itemId: p.itemId, activityId: p.activityId })) ?? [];
  const spearIssues = await issuesOf(spear);
  const gazeIssues = await issuesOf(gaze);
  h.log(`issues inside Multiattack: spear ${spearIssues.join(" / ") || "none"}; gaze ${gazeIssues.join(" / ") || "none"}`);
  const lost = (list) => list.some((line) => String(line).includes(noAction));
  h.expect(spear.activation === "action" && Number(b1?.action) === 0 && typeof noAction === "string"
    && !lost(spearIssues) && !lost(gazeIssues),
  "check 2: with the action spent on Multiattack, the spear and the gaze still fit it (no lost-action issue)");
});
