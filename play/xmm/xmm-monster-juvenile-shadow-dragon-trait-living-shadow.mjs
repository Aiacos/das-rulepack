// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import(
  "./xmm-monster-juvenile-shadow-dragon-trait-living-shadow.json", { with: { type: "json" } })).default;
// The creature placed from its actor; the trait is its own embedded item (the id at the end of the item's uuid).
const CREATURE = "mmJuvenileShadow";
const ITEM = "mmLivingShadow00";
const EFFECT = "boNhrUtzyo91oCNw";

// covers: bright arena, no resistance; scene made dark and the token moved, the trait's resistance is in force.
export default handWritten(json, async (h) => {
  const cast = await h.cast({ creature: CREATURE }, { near: "Cible lointaine", disposition: -1 });
  const creature = cast?.creature;
  if (!creature) { h.expect(false, "the creature could not be placed"); return; }
  await h.pause(2000);
  // Whether the trait's effect is in force on the creature, and one of the resistances it grants (read on the actor's traits).
  const state = () => h.script(`const a = ${h.actorOf(creature)};
    const e = a.items.get(${JSON.stringify(ITEM)})?.effects.get(${JSON.stringify(EFFECT)});
    return { found: !!e, active: e?.active === true, disabled: e?.disabled === true,
      coldResisted: a.system.traits.dr.value.has("cold") };`);

  // The arena as it is: bright light.
  const lit = await state();
  h.log(`in bright light: ${JSON.stringify(lit)}`);
  h.expect(lit.found && !lit.active && !lit.coldResisted, "check 1: in bright light the trait gives no Resistance");

  // The scene without light for the run; the engine reads the light again when the token moves: one square and back.
  await h.darkness();
  const at = await h.ctx.position(creature);
  const grid = await h.ctx.gridSize();
  await h.ctx.call("move-token", { tokenId: creature.id, x: at.x, y: at.y + grid, elevation: 0 });
  await h.pause(1200);
  await h.ctx.call("move-token", { tokenId: creature.id, x: at.x, y: at.y, elevation: 0 });
  await h.until(async () => (await state()).active, 10);
  const dark = await state();
  h.log(`in darkness: ${JSON.stringify(dark)}`);
  h.expect(dark.active && dark.coldResisted, "check 2: in darkness the trait's Resistance is in force");
});
