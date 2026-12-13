// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./efa-monster-dreaming-dark-mindkiller-action-primal-fear.json", { with: { type: "json" } })).default;
// The monster is placed from its actor; its own item
// Compendium.dnd-forge-artificer.actors.Actor.efaDreamingDarkM.Item.rF24KBaObYUYHrXR is read on the placed actor by that id.
const CREATURE = "Compendium.dnd-forge-artificer.actors.Actor.efaDreamingDarkM";
const ITEM = "rF24KBaObYUYHrXR";
const SAVE = "jStzD14Wkerw0JJQ";
const FOE = "mmBanditCaptain0";
// covers: before the use the engine sets no action limit on the foe; a failed save (repeated until it fails) frightens it and
// the engine holds it to an action or a Bonus Action, still so on the foe's own turn; when the mindkiller's next turn starts
// the effect ends and the limit is gone. Without the rule the official effect only frightens: the engine reports no limit.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const cast = await h.cast({ creature: CREATURE }, { near: "Lanceur", disposition: -1 });
  const creature = cast?.creature;
  const others = creature ? await h.cast({ foe: FOE }, { near: "Cible", disposition: 1 }) : null;
  const foe = others?.foe;
  if (!creature || !foe) { h.expect(false, "the creatures could not be placed"); return; }
  await h.pause(1000);
  const carries = await h.script(`const i = ${h.actorOf(creature)}?.items.get(${JSON.stringify(ITEM)});
    return !!i?.system.activities.get(${JSON.stringify(SAVE)});`);
  if (!carries) { h.expect(false, "the placed mindkiller does not carry its own item"); return; }

  if (!(await h.combat(creature, foe))) return;

  // The engine's own verdict on the action limit, from its prepared statistics.
  const limited = async () => (await ctx.engine("stats", { tokenId: foe.id }).catch(() => null))?.actionOrBonus;

  // 1. Before the use: no limit.
  const before = await limited();
  h.log(`before: actionOrBonus ${before}`);
  h.expect(before === false, "check 1: before the use the engine sets no action limit on the foe");

  // 2. The area is laid over the foe's square only, until its saving throw fails.
  const area = { shape: "rectangle", ...(await ctx.box(foe)) };
  const done = await h.useUntil("failedSave", { caster: creature, itemId: ITEM, activityId: SAVE, targets: [foe], consume: false,
    area }, foe);
  if (!done) return;
  await h.setHp(foe, 100);
  await h.until(async () => (await limited()) === true, 12);
  const after = await limited();
  const frightened = await h.hasStatus(foe, "frightened");
  h.log(`failed save: frightened ${frightened}, actionOrBonus ${after}`);
  h.expect(frightened && after === true, "check 2: the failed save frightens the foe and the engine holds it to an action or a Bonus Action");

  // 3. The foe's own turn: the limit holds.
  await h.pause(1500);
  await h.nextTurn();
  await h.pause(2500);
  const own = await limited();
  h.log(`foe's turn: actionOrBonus ${own}`);
  h.expect(own === true, "check 3: on its own turn the foe is still held to one of the two");

  // 4. The mindkiller's next turn starts: the effect ends, and the limit with it.
  await h.nextTurn();
  const freed = await h.until(async () => (await limited()) === false, 12);
  h.log(`mindkiller's next turn: actionOrBonus ${await limited()}, frightened ${await h.hasStatus(foe, "frightened")}`);
  h.expect(freed && !(await h.hasStatus(foe, "frightened")), "check 4: when the mindkiller's next turn starts the fear and the limit end");
});
