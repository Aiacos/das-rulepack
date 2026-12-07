// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./efa-monster-orien-enforcer-action-lightning-cage.json", { with: { type: "json" } })).default;
// The monster is placed from its actor; its own item
// Compendium.dnd-forge-artificer.actors.Actor.efaOrienEnforcer.Item.b5zpTgAy7494LDeW is read on the placed actor by that id.
const CREATURE = "Compendium.dnd-forge-artificer.actors.Actor.efaOrienEnforcer";
const ITEM = "b5zpTgAy7494LDeW";
const SAVE = "CdatXIm9fdWxAYUo";
const FOE = "mmBanditCaptain0";
const MARK = "efa-orien-enforcer-lightning-cage";
// covers: before the use the foe may react; a failed save leaves the rule's mark and the engine reports the foe unable to
// react, still so on the foe's own turn and when the enforcer's next turn starts, and free again once that turn has ended.
// The save is repeated until it fails (useUntil). Without the rule the item places nothing on the foe, so no mark is found
// and the engine keeps reporting its Reactions as available.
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
  if (!carries) { h.expect(false, "the placed enforcer does not carry its own item"); return; }

  if (!(await h.combat(creature, foe))) return;

  // The rule's mark (flags["dnd5e-combat"].mark), read on the live actor of the foe's token; the engine's own verdict on
  // Reactions comes from its prepared statistics (reactionBlocked).
  const MARKS = `const a = ${h.actorOf(foe)};
    return (a?.effects?.contents ?? []).filter((e) => !e.disabled && e.getFlag("dnd5e-combat", "mark") === ${JSON.stringify(MARK)})
      .map((e) => ({ id: e.id, name: e.name }));`;
  const marks = async () => (await h.script(MARKS)) ?? [];
  const blocked = async () => (await ctx.engine("stats", { tokenId: foe.id }).catch(() => null))?.reactionBlocked;

  // 1. Before the use the foe may react.
  const before = await blocked();
  h.log(`before: reactionBlocked ${before}, marks ${(await marks()).length}`);
  h.expect(before === false, "check 1: before the use the engine lets the foe react");

  // 2. On the enforcer's turn the area is laid over the foe's square until its saving throw fails.
  const area = { shape: "rectangle", ...(await ctx.box(foe)) };
  const done = await h.useUntil("failedSave", { caster: creature, itemId: ITEM, activityId: SAVE, targets: [foe], consume: false,
    area }, foe);
  if (!done) return;
  await h.setHp(foe, 100);
  await h.until(async () => (await marks()).length > 0, 12);
  const after = await blocked();
  h.log(`failed save: marks ${JSON.stringify(await marks())}, reactionBlocked ${after}`);
  h.expect((await marks()).length === 1 && after === true, "check 2: the failed save marks the foe and it cannot react");

  // 3. The foe's own turn starts: the ban lasts to the end of the enforcer's next turn, so it holds.
  await h.pause(1500);
  await h.nextTurn();
  await h.pause(2500);
  const own = await blocked();
  h.log(`foe's turn: marks ${(await marks()).length}, reactionBlocked ${own}`);
  h.expect((await marks()).length === 1 && own === true, "check 3: on the foe's own turn it still cannot react");

  // 4. The enforcer's next turn starts: the ban still holds during that turn.
  await h.nextTurn();
  await h.pause(2500);
  const next = await blocked();
  h.log(`enforcer's next turn: marks ${(await marks()).length}, reactionBlocked ${next}`);
  h.expect((await marks()).length === 1 && next === true, "check 4: during the enforcer's next turn the foe still cannot react");

  // 5. That turn ends: the mark is gone and the foe may react again.
  await h.nextTurn();
  const gone = await h.until(async () => (await marks()).length === 0, 12);
  const freed = await blocked();
  h.log(`enforcer's next turn ended: marks ${(await marks()).length}, reactionBlocked ${freed}`);
  h.expect(gone && freed === false, "check 5: once the enforcer's next turn has ended the foe may react again");
});
