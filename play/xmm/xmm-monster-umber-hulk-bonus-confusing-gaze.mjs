// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import(
  "./xmm-monster-umber-hulk-bonus-confusing-gaze.json", { with: { type: "json" } })).default;
// The monster is placed from its compendium actor; the gaze is its own embedded item (the id at the end of the item uuid).
const CREATURE = "mmUmberHulk00000";
const ITEM = "OllBlUMXahoLf3DA";
const ACTIVITY = "tvHG0MEXOUVoCLuO";
const EFFECT = "gzHNXahLJHrxZ6Wd";

// covers: a forced failed save puts the gaze's effect on the target; on the target's own turn its budget has no Bonus
// Action; once the effect ends at the hulk's next turn, the Bonus Action is back.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const cast = await h.cast({ creature: CREATURE }, { near: "Lanceur", disposition: -1 });
  const creature = cast?.creature;
  const target = await h.target("mmBanditCaptain0");
  if (!creature || !target) { h.expect(false, "the creature and its target could not be placed"); return; }
  await h.pause(1000);
  // A combat with the hulk first, then its target.
  await h.combat(creature, target);
  await h.pause(800);
  const placed = await h.fresh(target);
  // The effect the save places: a copy of the item's own effect, told by its name.
  const name = await h.script(`const item = ${h.actorOf(creature)}?.items.get(${JSON.stringify(ITEM)});
    return item?.effects.get(${JSON.stringify(EFFECT)})?.name ?? null;`);
  const there = async () => (await placed()).some((e) => e.name === name);
  const bonusOf = async () => (await ctx.engine("budget", { tokenId: target.id }))?.bonus;

  // The cone is laid over the target's own square; its d20 is forced to 1, so the Wisdom save fails.
  const area = { shape: "rectangle", ...(await ctx.box(target)) };
  await ctx.engine("rigD20", { face: 1, count: 1 });
  const done = await h.use({ caster: creature, itemId: ITEM, activityId: ACTIVITY, targets: [target], consume: false, area });
  const failed = done.outcome(target) === "failedSave";
  const on = failed && (await h.until(there, 8));
  h.expect(!!name && on, "check 1: a failed save puts the gaze's effect on the target");
  if (!on) return;

  // The target's own turn: with the effect on, its budget holds no Bonus Action (the item's data alone leaves it one).
  await h.nextTurn();
  await h.pause(1500);
  const during = await bonusOf();
  h.log(`target's Bonus Action during its turn under the gaze: ${during}`);
  h.expect(await there() && during === 0, "check 2: on its turn the gazed target has no Bonus Action");

  // The hulk's next turn starts: the effect ends, and the target's budget is no longer held at no Bonus Action.
  await h.nextTurn();
  const gone = await h.until(async () => !(await there()), 12);
  const after = await bonusOf();
  h.log(`target's Bonus Action once the effect is gone: ${after}`);
  h.expect(gone && Number(after) > 0, "check 3: once the effect has ended the target's Bonus Action is back");
});
