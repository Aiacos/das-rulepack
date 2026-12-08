// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import(
  "./wow-monster-ragnaros-action-magma-blast.json", { with: { type: "json" } })).default;
// The monster is placed from its compendium actor (a full uuid: a bare 16-character id would be looked up in the Monster
// Manual); the action is its own embedded item (...Actor.wowRagnarosjY03L.Item.9ImNQ98XD80yhgZt), used on the placed actor.
const CREATURE = "Compendium.dnd-world-warcraft.actors.Actor.wowRagnarosjY03L";
const ITEM = "9ImNQ98XD80yhgZt";
const SAVE = "fUZ7oL4jpKYZecGN";
const OTHER = "mmBanditCaptain0";
const STATUS = "burning";

// covers: the save is forced to succeed (a rigged 20); the foe takes half damage and, by the rule, is burning all the same.
// Without the rule the item's Burning effect follows the failed save only, and the foe would not be burning.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const cast = await h.cast({ ragnaros: CREATURE }, { near: "Lanceur", disposition: 1 });
  const ragnaros = cast?.ragnaros ?? null;
  const foe = ragnaros ? await h.target(OTHER) : null;
  if (!ragnaros || !foe) { h.expect(false, "the creatures could not be placed"); return; }
  await h.pause(1000);

  h.expect(!(await h.hasStatus(foe, STATUS)), "check 1: before the blast the foe is not burning");

  // The sphere is an area: it is laid over the foe's own squares (the runner places the zone the engine would ask for), the
  // foe's d20 forced to 20, nothing consumed.
  await ctx.engine("rigD20", { face: 20, count: 1 });
  const done = await h.use({ caster: ragnaros, itemId: ITEM, activityId: SAVE, targets: [foe], consume: false,
    area: { shape: "rectangle", ...(await ctx.box(foe)) } });
  await h.pause(2500);
  const outcome = done.outcome(foe);
  const burning = await h.until(async () => h.hasStatus(foe, STATUS), 12);
  h.log(`forced 20: ${outcome}, burning ${burning}`);
  h.expect(outcome === "savedSave" && burning, "check 2: after a successful save against the blast the foe is burning");
});
