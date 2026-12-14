// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./wow-spell-sigil-of-chains.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.dnd-world-warcraft.spells.Item.wowsplSigilChain";
const CAST = "kvUu0hrAYk4VJIOD";
const FOE = "mmBanditCaptain0";
// Every token of the scene (position), the scene rectangle and the grid size.
const SNAPSHOT = `const s = canvas.scene; const r = s.dimensions.sceneRect;
  return { grid: s.grid.size, rect: { x: r.x, y: r.y, width: r.width, height: r.height },
    tokens: s.tokens.contents.map((t) => ({ id: t.id, x: t._source.x, y: t._source.y })) };`;

// Fix (wow-fix lot 1, unplayed): the foe is first moved to a square with room for the line and the sphere.
// covers: a 20-foot sphere is laid three squares from a foe; when the foe fails the save it is dragged two squares toward
// the sphere's centre.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const caster = await h.caster();
  const foe = await h.target(FOE);
  if (!caster || !foe) { h.expect(false, "the creatures could not be placed"); return; }
  const itemId = await h.give(caster, ITEM, { spell: true });
  await h.pause(1000);
  const start = await ctx.position(foe);
  ctx.restore(() => ctx.call("move-token", { tokenId: foe.id, x: start.x, y: start.y, elevation: 0 }).catch(() => {}));

  // The first play stopped here: from the spot where the arena puts the target, no line of three free squares had its far end
  // outside 20 feet of the caster. The foe is now moved first: a free square, and a line of three free squares from it to the
  // sphere's centre, with the caster and every other token outside the sphere (none of them caught by the save or the pull).
  const scene = await h.script(SNAPSHOT);
  const g = scene.grid;
  const p = await ctx.position(caster);
  const occupied = (x, y) => scene.tokens.some((t) => t.id !== foe.id && Math.abs(t.x - x) < g && Math.abs(t.y - y) < g);
  const inside = (x, y) => x >= scene.rect.x && x + g <= scene.rect.x + scene.rect.width
    && y >= scene.rect.y && y + g <= scene.rect.y + scene.rect.height;
  const clearSphere = (cx, cy) => scene.tokens.every((t) => t.id === foe.id
    || Math.hypot(t.x + g / 2 - cx, t.y + g / 2 - cy) > 5 * g);
  let home = null;
  let pick = null;
  for (let r = 0; r <= 14 && !home; r++) {
    for (let dx = -r; dx <= r && !home; dx++) for (let dy = -r; dy <= r && !home; dy++) {
      if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
      const f = { x: start.x + dx * g, y: start.y + dy * g };
      if (!inside(f.x, f.y) || occupied(f.x, f.y)) continue;
      const line = [[0, 3], [0, -3], [3, 0], [-3, 0]].find(([lx, ly]) => {
        const cells = [1, 2, 3].map((k) => ({ x: f.x + (lx / 3) * k * g, y: f.y + (ly / 3) * k * g }));
        const cx = f.x + lx * g + g / 2;
        const cy = f.y + ly * g + g / 2;
        const fromCaster = Math.hypot(p.x + g / 2 - cx, p.y + g / 2 - cy);
        return cells.every((c) => inside(c.x, c.y) && !occupied(c.x, c.y)) && fromCaster > 5 * g && clearSphere(cx, cy);
      });
      if (line) { home = f; pick = line; }
    }
  }
  if (!home) { h.expect(false, "no free line on the scene for the sphere"); return; }
  if (home.x !== start.x || home.y !== start.y) {
    await ctx.call("move-token", { tokenId: foe.id, x: home.x, y: home.y, elevation: 0 });
    await h.pause(1200);
    const at = await ctx.position(foe);
    if (at.x !== home.x || at.y !== home.y) { h.expect(false, "the foe could not be moved to its start square"); return; }
  }
  h.log(`foe starts at ${home.x},${home.y}; line ${JSON.stringify(pick)}`);
  const centre = { x: home.x + pick[0] * g + g / 2, y: home.y + pick[1] * g + g / 2 };
  const area = { shape: "circle", x: centre.x, y: centre.y, radius: 4 * g };
  const squaresFromCentre = (pos) => Math.round(Math.max(Math.abs(pos.x + g / 2 - centre.x), Math.abs(pos.y + g / 2 - centre.y)) / g);

  // The cast again until the foe fails its Dexterity save (it stays in place on a success).
  const done = await h.useUntil("failedSave", { caster, itemId, activityId: CAST, targets: [foe], area }, foe);
  if (done?.used?.regionId) {
    ctx.restore(() => ctx.call("delete-scene-object", { type: "Region", objectId: done.used.regionId }).catch(() => {}));
  }
  if (!done) return;   // fewer checks than declared: the stamp is withheld
  await h.pause(2500);
  const now = await ctx.position(foe);
  const was = squaresFromCentre(home);
  const after = squaresFromCentre(now);
  h.log(`foe ${was} square(s) from the centre before, ${after} after (${now.x},${now.y})`);
  h.expect(after < was, "check 1: the foe that failed the save is dragged toward the sphere's centre");
  h.expect(was - after === 2, "check 2: the drag covers 10 feet (two squares)");
});
