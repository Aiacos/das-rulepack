// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import(
  "./xmm-monster-ancient-silver-dragon-legendary-cold-gale.json", { with: { type: "json" } })).default;
const CREATURE = "mmAncientSilverD";
const ITEM = "mmColdGale000000";
const ACTIVITY = "pVs8BTVDNh54CZ0a";
const FOE = "mmBanditCaptain0";
// The shove the rule adds, in squares of 5 feet.
const SQUARES = 6;

// covers: the foe stands beside the dragon with a free row behind it; on a failed save it is shoved six squares (30 ft)
// straight away from the dragon. The item's data alone moves nobody.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const cast = await h.cast({ creature: CREATURE }, { near: "Lanceur", disposition: -1 });
  const creature = cast?.creature;
  const foe = creature ? await h.target(FOE) : null;
  if (!creature || !foe) { h.expect(false, "the creature and its target could not be placed"); return; }
  await h.pause(1000);

  // A square touching the dragon's side, level with its middle, with SQUARES free squares beyond it on the same row (no token,
  // no wall, inside the scene): the push goes straight along that row. Either side, whichever is free.
  const spot = await h.script(`const g = canvas.scene.grid.size;
    const me = canvas.scene.tokens.get(${JSON.stringify(creature.id)});
    const t = canvas.scene.tokens.get(${JSON.stringify(foe.id)});
    const mw = me.width ?? 1, mh = me.height ?? 1;
    const rect = canvas.dimensions.sceneRect;
    const rest = canvas.scene.tokens.contents.filter((o) => o.id !== t.id);
    const taken = (x, y) => rest.some((o) => o._source.x < x + g && x < o._source.x + (o.width ?? 1) * g
      && o._source.y < y + g && y < o._source.y + (o.height ?? 1) * g);
    const inside = (x, y) => x >= rect.x && y >= rect.y && x + g <= rect.x + rect.width && y + g <= rect.y + rect.height;
    const mid = (p) => ({ x: p.x + g / 2, y: p.y + g / 2 });
    const rows = mh > 1 ? [Math.floor((mh - 1) / 2), Math.ceil((mh - 1) / 2)] : [0];
    for (const side of [1, -1]) for (const r of rows) {
      const y = me._source.y + r * g;
      const x0 = side > 0 ? me._source.x + mw * g : me._source.x - g;
      const cells = Array.from({ length: ${SQUARES} + 1 }, (_, k) => ({ x: x0 + side * k * g, y }));
      if (cells.some((c) => !inside(c.x, c.y) || taken(c.x, c.y))) continue;
      const end = cells.at(-1);
      if (["move", "sight"].some((type) => CONFIG.Canvas.polygonBackends[type]
        .testCollision(mid(cells[0]), mid(end), { type, mode: "any" }))) continue;
      return { x: x0, y, side };
    }
    return null;`);
  if (!spot) { h.expect(false, "no free row beside the dragon"); return; }
  const at = await ctx.position(foe);
  await ctx.call("move-token", { tokenId: foe.id, x: spot.x, y: spot.y, elevation: at.elevation ?? 0 });
  await h.pause(1000);
  const start = await ctx.position(foe);
  const grid = await ctx.gridSize();

  // The line is laid over the foe's own square (the runner places the zone the engine would ask for). A save is random: the use
  // is repeated until the foe fails it (a success moves nobody, so the start square holds for every try).
  const area = { shape: "rectangle", ...(await ctx.box(foe)) };
  const done = await h.useUntil("failedSave", { caster: creature, itemId: ITEM, activityId: ACTIVITY, targets: [foe],
    consume: false, area }, foe);
  if (!done) return;
  const moved = async () => {
    const p = await ctx.position(foe);
    return Math.round((p.x - start.x) / grid) !== 0 || Math.round((p.y - start.y) / grid) !== 0;
  };
  await h.until(moved, 12);
  const end = await ctx.position(foe);
  const dx = Math.round((end.x - start.x) / grid);
  const dy = Math.round((end.y - start.y) / grid);
  h.log(`foe moved by ${dx} square(s) across and ${dy} down, the dragon on side ${spot.side > 0 ? "left" : "right"} of it`);
  h.expect(dx * spot.side > 0, "check 1: on a failed save the foe is moved away from the dragon");
  h.expect(dx === spot.side * SQUARES && dy === 0, `check 2: the foe is shoved ${SQUARES} squares (30 feet) straight along its row`);
});
