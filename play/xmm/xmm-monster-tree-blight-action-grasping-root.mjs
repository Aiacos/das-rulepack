// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import(
  "./xmm-monster-tree-blight-action-grasping-root.json", { with: { type: "json" } })).default;
// The blight placed from its compendium actor; the feature is its own embedded item (the id at the end of the item uuid),
// used on the placed actor.
const CREATURE = "Compendium.dnd-monster-manual.actors.Actor.mmTreeBlight0000";
const ITEM = "mmGraspingRoot00";
const SAVE = "t4WdQWTV3tN4xcdO";
const VICTIM = "mmBanditCaptain0";
// covers: a Medium foe standing with two free squares between it and the blight fails the save: it is dragged two squares,
// next to the blight, and held by the item's own Grappled effect. In a combat, the start of its own turn then costs it hit
// points (the item's damage activity, played on it by the engine). Without the rule it stays where it was and loses nothing.

export default handWritten(json, async (h) => {
  const { ctx } = h;
  const cast = await h.cast({ creature: CREATURE }, { near: "Lanceur", disposition: -1 });
  const creature = cast?.creature;
  const victim = creature ? (await h.cast({ victim: VICTIM }, { near: "Cible", disposition: 1 }))?.victim : null;
  if (!creature || !victim) { h.expect(false, "the creatures could not be placed"); return; }
  await h.pause(1000);

  // Squares between the two footprints, as the engine counts them (adjacent: 1).
  const gapNow = () => h.script(`const g = canvas.scene.grid.size;
    const cell = (t) => ({ c: Math.round(t._source.x / g), r: Math.round(t._source.y / g),
      w: Math.max(1, Math.round(t.width ?? 1)), h: Math.max(1, Math.round(t.height ?? 1)) });
    const a = cell(canvas.scene.tokens.get(${JSON.stringify(creature.id)}));
    const b = cell(canvas.scene.tokens.get(${JSON.stringify(victim.id)}));
    const gap = (a0, al, b0, bl) => Math.max(0, b0 - (a0 + al - 1), a0 - (b0 + bl - 1));
    const dc = gap(a.c, a.w, b.c, b.w); const dr = gap(a.r, a.h, b.r, b.h);
    return dc === 0 && dr === 0 ? 0 : Math.max(dc, dr, 1);`);

  // The victim three squares from the blight's edge (15 feet, the feature's range), on a side whose two squares in between
  // are free, inside the scene, with no wall on the way: the full pull of 10 feet then brings it beside the blight.
  const spot = await h.script(`const g = canvas.scene.grid.size;
    const me = canvas.scene.tokens.get(${JSON.stringify(creature.id)});
    const mw = Math.max(1, Math.round(me.width ?? 1)); const mh = Math.max(1, Math.round(me.height ?? 1));
    const at = { x: me._source.x, y: me._source.y };
    const rest = canvas.scene.tokens.contents.filter((t) => t.id !== me.id && t.id !== ${JSON.stringify(victim.id)});
    const centre = (p, w, hh) => ({ x: p.x + w * g / 2, y: p.y + hh * g / 2 });
    const busy = (c) => c.x < 0 || c.y < 0 || c.x + g > canvas.dimensions.width || c.y + g > canvas.dimensions.height
      || rest.some((o) => o._source.x < c.x + g && c.x < o._source.x + (o.width ?? 1) * g
        && o._source.y < c.y + g && c.y < o._source.y + (o.height ?? 1) * g);
    const sides = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    for (const [dx, dy] of sides) {
      const square = (k) => ({
        x: at.x + (dx > 0 ? (mw - 1 + k) : dx < 0 ? -k : Math.floor((mw - 1) / 2)) * g,
        y: at.y + (dy > 0 ? (mh - 1 + k) : dy < 0 ? -k : Math.floor((mh - 1) / 2)) * g });
      const lane = [1, 2, 3].map(square);
      if (lane.some(busy)) continue;
      const from = centre(at, mw, mh); const to = centre(lane[2], 1, 1);
      if (["move", "sight"].some((type) => CONFIG.Canvas.polygonBackends[type]
        .testCollision(from, to, { type, mode: "any" }))) continue;
      return lane[2];
    }
    return null;`);
  if (!spot) { h.expect(false, "no free lane of three squares beside the blight"); return; }
  const at = await ctx.position(creature);
  await ctx.call("move-token", { tokenId: victim.id, x: spot.x, y: spot.y, elevation: at.elevation ?? 0 });
  await h.pause(800);
  const gap0 = await gapNow();
  if (gap0 !== 3) { h.expect(false, `the victim could not be put three squares out (gap ${gap0})`); return; }

  // 1. The save is random: the use is repeated until the victim fails it (the line laid over the victim's own square). A
  // success moves nothing, so every try starts from the same place.
  const area = { shape: "rectangle", ...(await ctx.box(victim)) };
  const done = await h.useUntil("failedSave", { caster: creature, itemId: ITEM, activityId: SAVE, targets: [victim],
    consume: false, area }, victim);
  if (!done) return;
  await h.until(async () => (await gapNow()) === 1, 12);
  const gap1 = await gapNow();
  const held = await h.until(async () => h.hasStatus(victim, "grappled"), 8);
  h.log(`after the failed save: ${gap0} -> ${gap1} square(s) from the blight, grappled ${held}`);
  if (!held) { h.expect(false, "the item's own Grappled effect never reached the victim"); return; }
  h.expect(gap1 === 1, "check 1: the failed save drags the victim two squares, next to the blight");

  // 2. In a combat (the blight first), the victim's own turn begins while it is held: the root damage is played on it.
  if (!(await h.combat(creature, victim))) return;
  await h.setHp(victim, 40);
  const hp0 = await h.hp(victim);
  const turned = await h.nextTurn();
  await h.until(async () => (await h.hp(victim)) < hp0, 16);
  const hp1 = await h.hp(victim);
  h.log(`victim's turn ${turned ? "began" : "did not begin"}: hit points ${hp0} -> ${hp1}, grappled ${await h.hasStatus(victim, "grappled")}`);
  // 2d6 + the blight's Strength modifier: at least 8 when the modifier is +6.
  h.expect(turned && hp0 - hp1 >= 8, "check 2: held at the start of its turn, the victim takes the root damage");
});
