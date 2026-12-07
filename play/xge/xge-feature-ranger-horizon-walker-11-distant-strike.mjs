// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./xge-feature-ranger-horizon-walker-11-distant-strike.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.world.ddb-base-world-ddb-classes.Item.XOvKGeybrKR9Wr4Z";
const GEOMETRY = `const s = canvas.scene; const r = s.dimensions.sceneRect;
  return { id: s.id, grid: s.grid.size, rect: { x: r.x, y: r.y, width: r.width, height: r.height },
    tokens: s.tokens.contents.map((t) => ({ id: t.id, x: t._source.x, y: t._source.y })) };`;

// covers: the feature's teleport is accepted to a free square 10 feet away and refused to a free square 20 feet away.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const walker = await h.caster();
  const itemId = await h.give(walker, ITEM);
  await h.pause(800);
  const geo = await h.script(GEOMETRY);
  const p = await ctx.position(walker);
  const grid = geo.grid;
  // A free square `dx`, `dy` squares away from the walker, inside the scene.
  const free = ([dx, dy]) => {
    const x = p.x + dx * grid;
    const y = p.y + dy * grid;
    return x >= geo.rect.x && x + grid <= geo.rect.x + geo.rect.width
      && y >= geo.rect.y && y + grid <= geo.rect.y + geo.rect.height
      && !geo.tokens.some((t) => t.id !== walker.id && Math.abs(t.x - x) < grid && Math.abs(t.y - y) < grid);
  };
  const near = [[0, 2], [0, -2], [2, 0], [-2, 0]].find(free);
  const far = [[0, 4], [0, -4], [-4, 0], [4, 0]].find(free);
  if (!near || !far) { h.expect(false, "no free squares around the walker to teleport to"); return; }
  const hop = ([dx, dy]) => ctx.engine("teleport", { tokenId: walker.id, itemId, x: p.x + dx * grid, y: p.y + dy * grid })
    .catch((e) => ({ accepted: null, error: String(e?.message ?? e).slice(0, 120) }));
  ctx.restore(() => ctx.call("move-token", { tokenId: walker.id, x: p.x, y: p.y, elevation: 0 }).catch(() => {}));

  const tooFar = await hop(far);
  await h.pause(800);
  const still = await ctx.position(walker);
  h.log(`teleport 20 feet: ${JSON.stringify(tooFar).slice(0, 160)} — now at ${still.x},${still.y}`);
  h.expect(tooFar?.accepted === false && still.x === p.x && still.y === p.y,
    "check 1: a teleport to a free square 20 feet away is refused and the walker stays put");

  const within = await hop(near);
  await h.pause(800);
  const landed = await ctx.position(walker);
  h.log(`teleport 10 feet: ${JSON.stringify(within).slice(0, 160)} — now at ${landed.x},${landed.y}`);
  h.expect(within?.accepted === true && landed.x === p.x + near[0] * grid && landed.y === p.y + near[1] * grid,
    "check 2: a teleport to a free square 10 feet away is accepted and the walker stands there");
});
