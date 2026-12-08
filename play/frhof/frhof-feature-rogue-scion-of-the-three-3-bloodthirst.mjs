// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./frhof-feature-rogue-scion-of-the-three-3-bloodthirst.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.dnd-heroes-faerun.options.Item.hofSotBloodthirs";
const FOE = "mmBanditCaptain0";
// A page script: the scene's grid and rectangle, and every token's top-left corner and size.
const GEOMETRY = `const s = canvas.scene; const r = s.dimensions.sceneRect;
  return { grid: s.grid.size, rect: { x: r.x, y: r.y, width: r.width, height: r.height },
    tokens: s.tokens.contents.map((t) => ({ id: t.id, x: t._source.x, y: t._source.y, w: t.width ?? 1, h: t.height ?? 1 })) };`;

// covers: the jump to a square far from every creature is refused; the jump to a free square beside the foe is accepted.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const rogue = await h.caster();
  const foe = await h.target(FOE);
  if (!rogue || !foe) { h.expect(false, "the creatures could not be placed"); return; }
  const itemId = await h.give(rogue, ITEM);
  await h.pause(800);
  const geo = await h.script(GEOMETRY);
  const p = await ctx.position(rogue);
  ctx.restore(() => ctx.call("move-token", { tokenId: rogue.id, x: p.x, y: p.y, elevation: 0 }).catch(() => {}));
  const g = geo.grid;
  const others = geo.tokens.filter((t) => t.id !== rogue.id);
  const inScene = (x, y) => x >= geo.rect.x && y >= geo.rect.y
    && x + g <= geo.rect.x + geo.rect.width && y + g <= geo.rect.y + geo.rect.height;
  // Squares between a square and a token (0 when they touch or overlap), on the grid.
  const gap = (x, y, t) => Math.max(0, Math.max(t.x - (x + g), x - (t.x + t.w * g), t.y - (y + g), y - (t.y + t.h * g)) / g);
  const occupied = (x, y) => others.some((t) => x < t.x + t.w * g && t.x < x + g && y < t.y + t.h * g && t.y < y + g);
  // Within 25 feet of the rogue whatever the diagonal rule (the activity's range, 30 feet, bounds the jump).
  const near = (x, y) => {
    const dx = Math.abs(x - p.x) / g; const dy = Math.abs(y - p.y) / g;
    return Math.max(dx, dy) + Math.floor(Math.min(dx, dy) / 2) <= 5;
  };
  const squares = [];
  for (let dx = -5; dx <= 5; dx++) for (let dy = -5; dy <= 5; dy++) {
    const x = p.x + dx * g; const y = p.y + dy * g;
    if ((dx || dy) && inScene(x, y) && near(x, y) && !occupied(x, y)) squares.push({ x, y });
  }
  const foeAt = geo.tokens.find((t) => t.id === foe.id);
  const lonely = squares.find((s) => others.every((t) => gap(s.x, s.y, t) >= 3));
  const beside = squares.find((s) => gap(s.x, s.y, foeAt) === 0
    && (s.x === foeAt.x || s.y === foeAt.y));
  if (!lonely || !beside) { h.expect(false, "no free squares for the two jumps"); return; }

  const far = await ctx.engine("teleport", { tokenId: rogue.id, itemId, x: lonely.x, y: lonely.y });
  h.log(`jump far from everyone: ${JSON.stringify(far).slice(0, 160)}`);
  h.expect(far?.accepted === false, "check 1: a landing square with no creature within 5 feet is refused");

  const close = await ctx.engine("teleport", { tokenId: rogue.id, itemId, x: beside.x, y: beside.y });
  await h.pause(800);
  const landed = await ctx.position(rogue);
  h.log(`jump beside the foe: ${JSON.stringify(close).slice(0, 160)} — now at ${landed.x},${landed.y}`);
  h.expect(close?.accepted === true && landed.x === beside.x && landed.y === beside.y,
    "check 2: a free square beside the foe is accepted and the rogue stands there");
});
