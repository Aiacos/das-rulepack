// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import(
  "./wow-monster-gelihast-action-multiattack.json", { with: { type: "json" } })).default;
// The monster is placed from its compendium actor; Multiattack is its own embedded item (the id at the end of the item uuid
// Compendium.dnd-world-warcraft.actors.Actor.wowGelihastq9HfM.Item.XGonRwbbY8rtx9sF), used through its utility activity.
// The blade and the net are the placed actor's own items, found by their ids in the same actor.
const CREATURE = ["Compendium.dnd-world-warcraft.actors.Actor.wowGelihastq9HfM", "wowGelihastq9HfM"];
const ITEM = "XGonRwbbY8rtx9sF";
const ACTIVITY = "NjXcJjgCRsuWFKzh";
const BLADE = { itemId: "1QOjScNsgcyoCsSb", activityId: "ofqqU7zXW72BApQA" };
const NET = { itemId: "ThcZcjkmVR6cDKaX", activityId: "3YdY9NwzeZAD2cQP" };
const FOE = "mmBanditCaptain0";

// covers: Multiattack opens a plan of four blade strikes or two strikes plus one net; after two strikes the net still fits
// the action and is counted in it (the refusal of a third strike waits on Core #439).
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
    return [${JSON.stringify(ITEM)}, ${JSON.stringify(BLADE.itemId)}, ${JSON.stringify(NET.itemId)}].every((id) => !!a?.items.get(id));`);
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
  const options = b1?.multi?.plan?.options ?? [];
  const has = (g, name) => (g.refs ?? []).includes(`name:${name}`);
  const fourBlades = options.some((o) => o.length === 1 && o[0].n === 4 && has(o[0], "scimitar"));
  const mixed = options.some((o) => o.length === 2 && o.some((g) => g.n === 2 && has(g, "scimitar"))
    && o.some((g) => g.n === 1 && has(g, "sticky net")));
  h.expect(options.length === 2 && fourBlades && mixed && Number(b1?.attacks?.granted) === 4,
    "check 1: the opened plan offers four blade strikes, or two strikes and one net");

  // Two blade strikes inside the plan (their hits are not what is checked).
  await useOn(BLADE);
  await h.until(async () => usedCount(await budget()) === 1, 20);
  await useOn(BLADE);
  let b2 = null;
  await h.until(async () => usedCount(b2 = await budget()) === 2, 20);
  h.log(`after two strikes: budget ${JSON.stringify(b2)?.slice(0, 900)}`);

  const noAction = await h.script('return game.i18n.localize("DND5ECOMBAT.Souci.noAction");');
  const issuesOf = async (f) => (await ctx.engine("issues", { tokenId: monster.id, itemId: f.itemId, activityId: f.activityId })) ?? [];
  const netIssues = await issuesOf(NET);
  h.log(`issues of the net after two strikes: ${netIssues.join(" / ") || "none"}`);
  h.expect(usedCount(b2) === 2 && Number(b2?.action) === 0 && typeof noAction === "string"
    && !netIssues.some((l) => String(l).includes(noAction)),
  "check 2: after two strikes the net still fits the open Multiattack (no lost-action issue)");

  // The net, then a third strike would be one use too many: the net took the place of two strikes.
  await useOn(NET);
  let b3 = null;
  await h.until(async () => usedCount(b3 = await budget()) === 3, 20);
  h.log(`after the net: budget ${JSON.stringify(b3)?.slice(0, 900)}`);
  const bladeIssues = await issuesOf(BLADE);
  h.log(`issues of a third strike: ${bladeIssues.join(" / ") || "none"}`);
  // Not a check: DAS · Core 0.303.0 still lets a third strike through here (Core #439: with two options of different
  // lengths the attack count of the longer one covers it). Logged so that the day the engine refuses it, the log says so.
  h.log(`third strike after the net refused: ${bladeIssues.some((l) => String(l).includes(noAction))}`);
  h.expect(usedCount(b3) === 3, "check 3: the net is counted inside the open Multiattack (three uses, action still spent)");
});
