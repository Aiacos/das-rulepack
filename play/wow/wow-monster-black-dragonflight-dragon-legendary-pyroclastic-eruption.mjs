// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import(
  "./wow-monster-black-dragonflight-dragon-legendary-pyroclastic-eruption.json", { with: { type: "json" } })).default;
// The monster is placed from its actor (Compendium.dnd-world-warcraft.actors.Actor.wowBlackDragonf7); the legendary action is
// its own embedded item (Compendium.dnd-world-warcraft.actors.Actor.wowBlackDragonf7.Item.bIxmfk9arazeDGZb).
const CREATURE = "Compendium.dnd-world-warcraft.actors.Actor.wowBlackDragonf7";
const ITEM = "bIxmfk9arazeDGZb";
const SAVE = "evhbIh6XnOT76HuA";
const OTHER = "mmBanditCaptain0";

// An empty square touching a token, inside the scene, with no token on it and no wall in between.
const FREE = (id) => `const g = canvas.scene.grid.size; const t = canvas.scene.tokens.get(${JSON.stringify(id)});
  const at = { x: t._source.x, y: t._source.y }; const w = t.width ?? 1; const R = canvas.dimensions.sceneRect;
  const centre = (p) => ({ x: p.x + g / 2, y: p.y + g / 2 });
  for (const [dx, dy] of [[w, 0], [-1, 0], [0, w], [0, -1], [w, w], [-1, -1], [w, -1], [-1, w]]) {
    const c = { x: at.x + dx * g, y: at.y + dy * g };
    if (c.x < R.x || c.y < R.y || c.x + g > R.x + R.width || c.y + g > R.y + R.height) continue;
    if (canvas.scene.tokens.contents.some((o) => o._source.x < c.x + g && c.x < o._source.x + (o.width ?? 1) * g
      && o._source.y < c.y + g && c.y < o._source.y + (o.height ?? 1) * g)) continue;
    if (["move", "sight"].some((type) => CONFIG.Canvas.polygonBackends[type]
      .testCollision(centre(at), centre(c), { type, mode: "any" }))) continue;
    return c;
  }
  return null;`;
// The region's state: alive, its enabled difficult-terrain behaviors, and the world time it is due to end.
const ZONE = (regionId) => `const r = canvas.scene.regions.get(${JSON.stringify(regionId)});
  if (!r) return { alive: false, terrain: 0, expiresAt: null, now: game.time.worldTime };
  const terrain = r.behaviors.filter((b) => b.type === "dnd5e.difficultTerrain" && !b.disabled).length;
  return { alive: true, terrain, expiresAt: r.getFlag("dnd5e-combat", "expiresAt") ?? null, now: game.time.worldTime };`;

// covers: the eruption laid on an empty square leaves a region that is difficult terrain, still there on the dragon's turn.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const cast = await h.cast({ creature: CREATURE }, { near: "Lanceur", disposition: -1 });
  const dragon = cast?.creature;
  const other = dragon ? await h.target(OTHER) : null;
  if (!dragon || !other) { h.expect(false, "the creatures could not be placed"); return; }
  await h.pause(1000);
  // A combat with the other creature first: a legendary action is taken on another creature's turn, the dragon's comes next.
  if (!(await h.combat(other, dragon))) return;
  await h.pause(800);

  // The eruption on an empty square beside the dragon, nobody under it: no resolution to wait for, the region is read.
  const spot = await h.script(FREE(dragon.id));
  if (!spot) { h.expect(false, "check 1: no empty square beside the dragon"); return; }
  const grid = await ctx.gridSize();
  const used = await ctx.use({ tokenId: dragon.id, itemId: ITEM, activityId: SAVE, targetTokenIds: [], consume: false,
    usageConfig: { create: { measuredTemplate: false } },
    area: { shape: "rectangle", x: spot.x, y: spot.y, width: grid, height: grid } });
  if (used?.used === false || !used?.usageMessageId) {
    throw new Error(`the use of activity ${SAVE} was refused (${used?.reason ?? used?.error ?? "no usage message"})`);
  }
  const regionId = used.regionId ?? null;
  if (regionId) ctx.restore(() => ctx.call("delete-scene-object", { type: "Region", objectId: regionId }).catch(() => {}));
  let zone0 = null;
  if (regionId) await h.until(async () => (zone0 = await h.script(ZONE(regionId)))?.terrain > 0, 16);
  h.log(`pose: region ${regionId ?? "none"}, ${JSON.stringify(zone0)}`);
  h.expect(!!regionId && zone0?.alive === true && zone0?.terrain > 0,
    "check 1: the ground the eruption covers carries a difficult-terrain behavior");
  if (!regionId) return;

  // The dragon's turn: the ground is still there, still difficult terrain, due to end about a minute after the pose.
  if (!(await h.nextTurn())) return;
  await h.pause(1500);
  const zone1 = await h.script(ZONE(regionId));
  h.log(`dragon's turn: ${JSON.stringify(zone1)}`);
  const left = Number(zone1?.expiresAt) - Number(zone1?.now);
  h.expect(zone1?.alive === true && zone1?.terrain > 0 && left > 0 && left <= 60,
    "check 2: on the dragon's next turn the ground is still difficult terrain and due to end within the minute");
});
