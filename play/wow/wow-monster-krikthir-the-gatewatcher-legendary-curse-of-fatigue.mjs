// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import(
  "./wow-monster-krikthir-the-gatewatcher-legendary-curse-of-fatigue.json", { with: { type: "json" } })).default;
// Krik'thir is placed from his compendium actor (a full uuid: a bare id would be looked up in the Monster Manual); the legendary
// action is his own embedded item (...Actor.wowKrikthirtheTz.Item.HbNOlvNHPRV1jJBq), used on the placed actor.
const CREATURE = "Compendium.dnd-world-warcraft.actors.Actor.wowKrikthirtheTz";
const ITEM = "HbNOlvNHPRV1jJBq";
const ACTIVITY = "BZ4vEy7cIagG5SmY";
const EFFECT = "wugmgLBFnkB8Y1rt";
const VICTIM = "mmBanditCaptain0";
// Above 24 (the most 4d6 necrotic can deal), so the victim stays standing.
const HP = 40;

// covers: a forced failed save leaves the item's curse effect on the victim; it stays while Krik'thir is hurt but standing, and
// is gone as soon as he drops to 0 HP. Without the rule the effect, which has no duration, would stay.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const cast = await h.cast({ creature: CREATURE }, { near: "Lanceur", disposition: -1 });
  const krikthir = cast?.creature ?? null;
  const victim = krikthir ? (await h.cast({ victim: VICTIM }, { near: "Cible", disposition: 1 }))?.victim : null;
  if (!krikthir || !victim) { h.expect(false, "the creatures could not be placed"); return; }
  await h.setHp(victim, HP);
  await h.pause(1000);

  // A combat with Krik'thir first, then the victim.
  if (!(await h.combat(krikthir, victim))) return;
  await h.pause(800);

  // The effect the failed save places: a copy of the item's own effect, told by its name.
  const name = await h.script(`const item = ${h.actorOf(krikthir)}?.items.get(${JSON.stringify(ITEM)});
    return item?.effects.get(${JSON.stringify(EFFECT)})?.name ?? null;`);
  const placed = await h.fresh(victim);
  const there = async () => (await placed()).some((e) => e.name === name);

  // The emanation is an area: it is laid over the victim's own squares, its d20 forced to 1, nothing consumed.
  await ctx.engine("rigD20", { face: 1, count: 1 });
  const done = await h.use({ caster: krikthir, itemId: ITEM, activityId: ACTIVITY, targets: [victim], consume: false,
    area: { shape: "rectangle", ...(await ctx.box(victim)) } });
  const on = !!name && (await h.until(there, 12));
  h.log(`forced 1: ${done.outcome(victim)}, curse on the victim ${on}, hp ${await h.hp(victim)}`);
  h.expect(done.outcome(victim) === "failedSave" && on, "check 1: on a failed save the item's curse effect is on the victim");
  if (!on) return;

  // Krik'thir hurt but standing: nothing ends the curse.
  await h.setHp(krikthir, 1);
  await h.pause(2000);
  h.expect(await there(), "check 2: with Krik'thir above 0 HP the curse stays on the victim");

  // Krik'thir drops to 0 HP: the curse ends at once.
  await h.hpThroughActor(krikthir, 0);
  const gone = await h.until(async () => !(await there()), 12);
  h.log(`after Krik'thir dropped to 0 HP: curse gone ${gone}`);
  h.expect(gone, "check 3: once Krik'thir is at 0 HP the curse is gone from the victim");
});
