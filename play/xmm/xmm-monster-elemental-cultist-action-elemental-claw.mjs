// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import(
  "./xmm-monster-elemental-cultist-action-elemental-claw.json", { with: { type: "json" } })).default;
// The monster is placed from its actor and uses its own feature
// (Compendium.dnd-monster-manual.actors.Actor.mmElementalCulti.Item.mmElementalClaw0).
const CREATURE = "Compendium.dnd-monster-manual.actors.Actor.mmElementalCulti";
const ITEM = "mmElementalClaw0";
const ATTACK = "E6aLBbIVS4uyzYgm";
const MEDIUM = "mmBanditCaptain0";
const LARGE = "mmOgre0000000000";
// covers: a hit on a Medium foe standing one square away moves it 10 feet (two squares) straight away from the cultist, the
// farthest distance the engine offers being picked; a hit on a Large foe leaves it where it stands. Without the rule the item's
// attack moves nobody.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const cast = await h.cast({ creature: CREATURE }, { near: "Lanceur", disposition: -1 });
  const creature = cast?.creature;
  const foes = creature ? await h.cast({ medium: MEDIUM, large: LARGE }, { near: "Cible", disposition: 1 }) : null;
  const medium = foes?.medium;
  const large = foes?.large;
  if (!creature || !medium || !large) { h.expect(false, "the creatures could not be placed"); return; }
  await h.pause(1000);
  const at = await ctx.position(creature);

  // A square for the foe with one free square between it and the cultist, in a straight line, and two more free squares
  // behind it (the lane of the push), with no wall from the cultist to the end of the lane.
  const placeInLane = (foe) => h.script(`const g = canvas.scene.grid.size; const r = canvas.dimensions.sceneRect;
    const me = canvas.scene.tokens.get(${JSON.stringify(creature.id)}); const mw = me.width ?? 1;
    const from = { x: ${Number(at.x)}, y: ${Number(at.y)} };
    const t = canvas.scene.tokens.get(${JSON.stringify(foe.id)}); const w = t.width ?? 1;
    const rest = canvas.scene.tokens.contents.filter((o) => o.id !== t.id);
    const mid = (p, n) => ({ x: p.x + n * g / 2, y: p.y + n * g / 2 });
    const free = (c) => c.x >= r.x && c.y >= r.y && c.x + w * g <= r.x + r.width && c.y + w * g <= r.y + r.height
      && !rest.some((o) => o._source.x < c.x + w * g && c.x < o._source.x + (o.width ?? 1) * g
        && o._source.y < c.y + w * g && c.y < o._source.y + (o.height ?? 1) * g);
    const off = (d, k) => (d > 0 ? mw + k : d < 0 ? -(w + k) : 0) * g;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const pos = (k) => ({ x: from.x + off(dx, k), y: from.y + off(dy, k) });
      if (![1, 2, 3].every((k) => free(pos(k)))) continue;
      if (["move", "sight"].some((type) => CONFIG.Canvas.polygonBackends[type]
        .testCollision(mid(from, mw), mid(pos(3), w), { type, mode: "any" }))) continue;
      return pos(1);
    }
    return null;`);
  // The free squares between the cultist and the foe (their boxes on the grid).
  const gapOf = (foe) => h.script(`const g = canvas.scene.grid.size;
    const a = canvas.scene.tokens.get(${JSON.stringify(creature.id)}); const b = canvas.scene.tokens.get(${JSON.stringify(foe.id)});
    const ax = a._source.x, ay = a._source.y, aw = (a.width ?? 1) * g, bx = b._source.x, by = b._source.y, bw = (b.width ?? 1) * g;
    const gx = Math.max(0, bx - (ax + aw), ax - (bx + bw)); const gy = Math.max(0, by - (ay + aw), ay - (by + bw));
    return Math.round(Math.max(gx, gy) / g);`);
  const put = async (foe) => {
    const spot = await placeInLane(foe);
    if (!spot) return false;
    await ctx.call("move-token", { tokenId: foe.id, x: spot.x, y: spot.y, elevation: at.elevation ?? 0 });
    await h.pause(1000);
    return true;
  };

  // 1. The Medium foe: hit, the farthest distance picked (the engine's first option), pushed two squares away.
  if (!(await put(medium))) { h.expect(false, "no lane for the Medium foe"); return; }
  const before = await gapOf(medium);
  const start = await ctx.position(medium);
  const hit = await h.useUntil("hit", { caster: creature, itemId: ITEM, activityId: ATTACK, targets: [medium], consume: false },
    medium);
  if (!hit) return;
  await h.answer(0, 20);
  const moved = async () => { const p = await ctx.position(medium); return p.x !== start.x || p.y !== start.y; };
  await h.until(moved, 50);
  await h.pause(1500);
  const after = await gapOf(medium);
  const end = await ctx.position(medium);
  const g = await h.script("return canvas.scene.grid.size;");
  const squares = Math.max(Math.abs(end.x - start.x), Math.abs(end.y - start.y)) / (Number(g) || 1);
  h.log(`Medium foe: gap ${before} -> ${after}, moved ${squares} square(s)`);
  h.expect(before === 1 && after === 3 && squares === 2, "check 1: a hit pushes a Medium foe 10 feet straight away from the cultist");

  // 2. The Large foe: hit, it stays where it stands.
  if (!(await put(large))) { h.expect(false, "no lane for the Large foe"); return; }
  const here = await ctx.position(large);
  const hitLarge = await h.useUntil("hit", { caster: creature, itemId: ITEM, activityId: ATTACK, targets: [large], consume: false },
    large);
  if (!hitLarge) return;
  await h.pause(8000);
  const there = await ctx.position(large);
  h.expect(there.x === here.x && there.y === here.y, "check 2: a hit leaves a Large foe where it stands");
});
