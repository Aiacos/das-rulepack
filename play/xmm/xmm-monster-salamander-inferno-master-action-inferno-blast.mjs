// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import(
  "./xmm-monster-salamander-inferno-master-action-inferno-blast.json", { with: { type: "json" } })).default;
// The monster placed from Compendium.dnd-monster-manual.actors.Actor.mmSalamanderInfe; its feature is its own embedded item
// (Compendium.dnd-monster-manual.actors.Actor.mmSalamanderInfe.Item.mmInfernoBlast00).
const CREATURE = "mmSalamanderInfe";
const ITEM = "mmInfernoBlast00";
const ACTIVITY = "ta7GjruJh1oJ4cz3";
const EFFECT = "1iIWiccK8q8PaDMM";
const HP = 40;

// covers: a target that fails the save keeps the item's effect; at the start of each of its own turns it loses 1 to 10 Hit Points
// to fire, and nothing at the start of the salamander's turn. Without the rule nothing burns it at its turn start.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const cast = await h.cast({ creature: CREATURE }, { near: "Lanceur", disposition: -1 });
  const creature = cast?.creature;
  const target = creature ? await h.target("mmBanditCaptain0") : null;
  if (!creature || !target) { h.expect(false, "the creature and its target could not be placed"); return; }
  await h.pause(1000);
  // A combat with the salamander first, then its target.
  if (!(await h.combat(creature, target))) return;
  await h.pause(800);
  const placed = await h.fresh(target);
  const name = await h.script(`const item = ${h.actorOf(creature)}?.items.get(${JSON.stringify(ITEM)});
    return item?.effects.get(${JSON.stringify(EFFECT)})?.name ?? null;`);
  const there = async () => (await placed()).some((e) => e.name === name || String(e?.origin ?? "").includes(`Item.${ITEM}`));
  // The blast is an area: it is laid over the target's own square (the runner places the zone the engine would ask for).
  const area = { shape: "rectangle", ...(await ctx.box(target)) };
  const done = await h.useUntil("failedSave", { caster: creature, itemId: ITEM, activityId: ACTIVITY, targets: [target],
    consume: false, area }, target);
  const on = !!done && (await h.until(there, 8));
  h.expect(on, "check 1: on a failed save the item's effect is on the target");
  if (!on) return;

  const hpOf = async () => { const v = await h.hp(target); return typeof v === "number" ? v : Number(v?.value); };
  await h.setHp(target, HP);
  await h.pause(800);
  const start = await hpOf();

  // The target's own turn starts: it burns.
  await h.nextTurn();
  await h.until(async () => (await hpOf()) < start, 16);
  await h.pause(1000);
  const first = await hpOf();
  h.log(`target's turn start: ${start} -> ${first}`);
  h.expect(start - first >= 1 && start - first <= 10, "check 2: at the start of the target's turn it loses 1 to 10 Hit Points");

  // The salamander's turn starts: the burn is the target's own, nothing happens now.
  await h.nextTurn();
  await h.pause(4000);
  const between = await hpOf();
  h.expect(between === first, "check 3: at the start of the salamander's turn the target loses nothing");

  // The target's next turn starts: it burns again.
  await h.nextTurn();
  await h.until(async () => (await hpOf()) < between, 16);
  await h.pause(1000);
  const second = await hpOf();
  h.log(`target's next turn start: ${between} -> ${second}`);
  h.expect(between - second >= 1 && between - second <= 10, "check 4: at the start of its next turn it burns again");
});
