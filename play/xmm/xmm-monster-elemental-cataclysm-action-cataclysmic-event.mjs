// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import(
  "./xmm-monster-elemental-cataclysm-action-cataclysmic-event.json", { with: { type: "json" } })).default;
// The monster is placed from its actor and uses its own feature
// (Compendium.dnd-monster-manual.actors.Actor.mmElementalCatac.Item.mmCataclysmicEve).
const CREATURE = "Compendium.dnd-monster-manual.actors.Actor.mmElementalCatac";
const ITEM = "mmCataclysmicEve";
const FREEZING = "rF7ttNDNWDfvxxkl";
const SPEED = "YxxqpVEPwR9cjFhe";
// covers: the speed loss of the Freezing Waves event is on a target that failed the save, still there when its own turn starts,
// and gone once that turn has ended (without the rule it stays). The buried creature's escape check is the engine's own reading of
// the item and is not this rule's.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const cast = await h.cast({ creature: CREATURE }, { near: "Lanceur", disposition: -1 });
  const creature = cast?.creature;
  const target = await h.target("mmBanditCaptain0");
  if (!creature || !target) { h.expect(false, "the creature and its target could not be placed"); return; }
  await h.pause(1000);
  const nameOf = (effectId) => h.script(`const item = ${h.actorOf(creature)}?.items.get(${JSON.stringify(ITEM)});
    return item?.effects.get(${JSON.stringify(effectId)})?.name ?? null;`);

  // Freezing Waves, in a combat with the creature first and then its target.
  await h.combat(creature, target);
  await h.pause(800);
  const speedName = await nameOf(SPEED);
  const placedA = await h.fresh(target);
  const slowed = async () => (await placedA()).some((e) => e.name === speedName);
  const areaA = { shape: "rectangle", ...(await ctx.box(target)) };
  const frozen = await h.useUntil("failedSave", { caster: creature, itemId: ITEM, activityId: FREEZING, targets: [target],
    consume: false, area: areaA }, target);
  const on = !!frozen && (await h.until(slowed, 8));
  h.expect(!!speedName && on, "check 1: on a failed save the speed loss is on the target");
  if (!on) return;

  // The target's own turn comes: the speed loss still holds.
  // (2026-12-07, played without the rule: the effect is still there after that turn has ended.)
  await h.nextTurn();
  await h.pause(1500);
  h.expect(await slowed(), "check 2: at the start of the target's turn the speed loss is still there");

  // The target's turn ends and the creature's begins: with the rule the speed loss is over.
  await h.nextTurn();
  const gone = await h.until(async () => !(await slowed()), 12);
  h.expect(gone, "check 3: once the target's turn has ended the speed loss is gone");
});
