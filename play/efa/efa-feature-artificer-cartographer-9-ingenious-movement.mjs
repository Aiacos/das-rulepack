// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./efa-feature-artificer-cartographer-9-ingenious-movement.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.dnd-forge-artificer.options.Item.efacarIngeniousM";
const GEOMETRY = `const s = canvas.scene; const r = s.dimensions.sceneRect;
  return { grid: s.grid.size, feet: s.grid.distance, rect: { x: r.x, y: r.y, width: r.width, height: r.height },
    tokens: s.tokens.contents.map((t) => ({ id: t.id, x: t._source.x, y: t._source.y })) };`;

// covers: with the feature lent, a teleport of 30 feet along a row or column is accepted and the artificer stands there; one
// of 40 feet is refused. Without the rule the engine finds no self-teleport on the item and the play stops.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const artificer = await h.caster();
  const itemId = await h.give(artificer, ITEM);
  await h.pause(800);
  const geo = await h.script(GEOMETRY);
  const p = await ctx.position(artificer);
  const { grid } = geo;
  const free = ([dx, dy]) => {
    const x = p.x + dx * grid;
    const y = p.y + dy * grid;
    return x >= geo.rect.x && x + grid <= geo.rect.x + geo.rect.width
      && y >= geo.rect.y && y + grid <= geo.rect.y + geo.rect.height
      && !geo.tokens.some((t) => t.id !== artificer.id && Math.abs(t.x - x) < grid && Math.abs(t.y - y) < grid);
  };
  // Straight lines only, so the distance does not depend on the diagonal rule: 6 squares (30 feet) and 8 squares (40 feet).
  const near = [[6, 0], [0, 6], [0, -6], [-6, 0]].find(free);
  const far = [[8, 0], [0, 8], [0, -8], [-8, 0]].find(free);
  if (geo.feet !== 5 || near === undefined || far === undefined) {
    h.expect(false, "no usable squares around the artificer");
    return;
  }
  const hop = ([dx, dy]) => ctx.engine("teleport", { tokenId: artificer.id, itemId, x: p.x + dx * grid, y: p.y + dy * grid });
  ctx.restore(() => ctx.call("move-token", { tokenId: artificer.id, x: p.x, y: p.y, elevation: 0 }).catch(() => {}));

  const out = await hop(far);
  h.log(`40 feet: ${JSON.stringify(out).slice(0, 120)}`);
  h.expect(out?.accepted === false, "check 1: a teleport of 40 feet is refused");

  const into = await hop(near);
  await h.pause(800);
  const landed = await ctx.position(artificer);
  h.log(`30 feet: ${JSON.stringify(into).slice(0, 120)} - now at ${landed.x},${landed.y}`);
  h.expect(into?.accepted === true && landed.x === p.x + near[0] * grid && landed.y === p.y + near[1] * grid,
    "check 2: a teleport of 30 feet is accepted and the artificer stands there");
});
