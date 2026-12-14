// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./wow-spell-soul-reap.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.dnd-world-warcraft.spells.Item.wowsplSoulReap00";
const FOE = "mmBanditCaptain0";
const SHIELD = "mmZombie00000000";
// Every token of the scene (position), the scene rectangle and the grid size.
const SNAPSHOT = `const s = canvas.scene; const r = s.dimensions.sceneRect;
  return { grid: s.grid.size, rect: { x: r.x, y: r.y, width: r.width, height: r.height },
    tokens: s.tokens.contents.map((t) => ({ id: t.id, x: t._source.x, y: t._source.y })) };`;

// covers: a creature standing between the caster and a foe gives the foe partial cover, which the spell's attack ignores.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const caster = await h.caster();
  const foe = await h.target(FOE);
  const cast = await h.cast({ "Abri vivant": SHIELD }, { near: "Cible", disposition: -1 });
  const shield = cast?.["Abri vivant"] ?? null;
  if (!caster || !foe || !shield) { h.expect(false, "the creatures could not be placed"); return; }
  const itemId = await h.give(caster, ITEM, { spell: true });
  await h.pause(1000);
  const foeHome = await ctx.position(foe);
  const shieldHome = await ctx.position(shield);
  ctx.restore(() => ctx.call("move-token", { tokenId: foe.id, x: foeHome.x, y: foeHome.y, elevation: 0 }).catch(() => {}));
  ctx.restore(() => ctx.call("move-token", { tokenId: shield.id, x: shieldHome.x, y: shieldHome.y, elevation: 0 }).catch(() => {}));

  // A free line from the caster: the shield two squares away, the foe four squares away, on the same line. The first version tried
  // the caster's row only, left and right, and the arena had no free row there ("no free row beside the caster": the rule was never
  // reached). Now the four directions from the caster's square are tried, then any free line of five squares on the scene, the caster
  // moved to its first square for the run (and put back).
  const scene = await h.script(SNAPSHOT);
  const g = scene.grid;
  const ours = [caster.id, foe.id, shield.id];
  const free = (x, y) => x >= scene.rect.x && x + g <= scene.rect.x + scene.rect.width
    && y >= scene.rect.y && y + g <= scene.rect.y + scene.rect.height
    && !scene.tokens.some((t) => !ours.includes(t.id) && Math.abs(t.x - x) < g && Math.abs(t.y - y) < g);
  const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  const lineFrom = (x, y) => DIRS.find(([dx, dy]) => [0, 1, 2, 3, 4].every((k) => free(x + dx * k * g, y + dy * k * g))) ?? null;
  const casterHome = await ctx.position(caster);
  let p = casterHome;
  let dir = lineFrom(p.x, p.y);
  if (!dir) {
    // Nearest free line on the scene first, so the caster moves as little as possible.
    const starts = [];
    for (let y = scene.rect.y; y + g <= scene.rect.y + scene.rect.height; y += g) {
      for (let x = scene.rect.x; x + g <= scene.rect.x + scene.rect.width; x += g) starts.push({ x, y });
    }
    starts.sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y));
    const start = starts.find((s) => lineFrom(s.x, s.y));
    if (start) {
      dir = lineFrom(start.x, start.y);
      ctx.restore(() => ctx.call("move-token", { tokenId: caster.id, x: casterHome.x, y: casterHome.y, elevation: casterHome.elevation ?? 0 })
        .catch(() => {}));
      await ctx.call("move-token", { tokenId: caster.id, x: start.x, y: start.y, elevation: 0 });
      await h.pause(1200);
      p = await ctx.position(caster);
      if (p.x !== start.x || p.y !== start.y) dir = null;
    }
  }
  if (!dir) { h.expect(false, "no free line of five squares for the caster, the shield and the foe"); return; }
  h.log(`line from (${p.x},${p.y}) toward (${dir[0]},${dir[1]})${p === casterHome ? "" : ", caster moved"}`);
  await ctx.call("move-token", { tokenId: shield.id, x: p.x + dir[0] * 2 * g, y: p.y + dir[1] * 2 * g, elevation: 0 });
  await ctx.call("move-token", { tokenId: foe.id, x: p.x + dir[0] * 4 * g, y: p.y + dir[1] * 4 * g, elevation: 0 });
  await h.pause(1500);

  const coverOf = async (effective) => (await ctx.engine("cover", { attackerId: caster.id, targetId: foe.id, itemId, effective })
    .catch(() => null))?.degree ?? "none";
  const raw = await coverOf(false);
  const left = await coverOf(true);
  h.log(`cover of the foe: ${raw} on the line, ${left} against the spell's attack`);
  h.expect(raw === "half" || raw === "threeQuarters", "check 1: the creature in between gives the foe partial cover");
  h.expect(left === "none", "check 2: the spell's attack ignores that cover");
});
