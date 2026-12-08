// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import(
  "./wow-monster-nraqi-faceless-general-legendary-draining-whispers.json", { with: { type: "json" } })).default;
// The monster is placed from its compendium actor; the feature is its own embedded item
// (Compendium.dnd-world-warcraft.actors.Actor.wowNraqiFacelemp.Item.yhXgNlztQVHgH9eR), used on the placed actor.
const CREATURE = ["Compendium.dnd-world-warcraft.actors.Actor.wowNraqiFacelemp", "wowNraqiFacelemp"];
const ITEM = "yhXgNlztQVHgH9eR";
const ACTIVITY = "RhVfARJwpdk3bNG7";
const FOE = "mmBanditCaptain0";

// covers: two bandit captains, one Stunned for the run: the area laid on the other leaves it unaffected (no save); laid on the
// Stunned one, it rolls its Constitution save. Without the rule the captain who is not Stunned would save too.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const cast = await h.cast({ general: CREATURE }, { near: "Lanceur", disposition: 1 });
  const general = cast?.general ?? null;
  const foes = general ? await h.cast({ dazed: FOE, alert: FOE }, { near: "Cible", disposition: -1 }) : null;
  const { dazed, alert } = foes ?? {};
  if (!general || !dazed || !alert) { h.expect(false, "the creatures could not be placed"); return; }
  for (const t of [dazed, alert]) await h.setHp(t, 100);
  await h.status(dazed, "stunned");
  await h.until(() => h.hasStatus(dazed, "stunned"), 8);
  await h.pause(1000);

  // The emanation is an area: it is laid over one foe's own squares at a time (the runner places the zone the engine would ask for),
  // nothing consumed.
  const useOn = async (foe) => h.use({ caster: general, itemId: ITEM, activityId: ACTIVITY, targets: [foe], consume: false,
    area: { shape: "rectangle", ...(await ctx.box(foe)) } });

  const one = await useOn(alert);
  await h.pause(2500);
  const r1 = one.of(alert);
  h.log(`foe not stunned: unaffected ${JSON.stringify(r1?.unaffected ?? null)}, save ${JSON.stringify(r1?.save?.total ?? null)}`);
  h.expect(!!r1 && !!r1.unaffected && (r1?.save?.total ?? null) === null,
    "check 1: a creature that is not Stunned is left out of the area (no save)");

  const two = await useOn(dazed);
  const r2 = two.of(dazed);
  h.log(`stunned foe: unaffected ${JSON.stringify(r2?.unaffected ?? null)}, outcome ${two.outcome(dazed) ?? "none"}`);
  h.expect(!!r2 && !r2.unaffected && ["failedSave", "savedSave"].includes(two.outcome(dazed)),
    "check 2: a Stunned creature in the area rolls its Constitution save");
});
