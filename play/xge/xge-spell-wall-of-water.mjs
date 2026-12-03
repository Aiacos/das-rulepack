// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./xge-spell-wall-of-water.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.world.ddb-base-world-ddb-spells.Item.ddbWallOfWate14I";
const WALL = "utilityWalOfWatI";
const RING = "addCreateRing1II";
// covers: the straight wall and the ring each lay a zone that carries the engine's magical difficult terrain behaviour.

export default handWritten(json, async (h) => {
  const { ctx } = h;
  const caster = await h.caster();
  const target = await h.target("mmBanditCaptain0");
  if (!caster || !target) { h.expect(false, "the creatures could not be placed"); return; }
  const itemId = await h.give(caster, ITEM, { spell: true });
  const grid = await ctx.gridSize();
  const box = await ctx.box(target);
  const laid = [];
  ctx.restore(async () => {
    for (const id of laid) await ctx.call("delete-scene-object", { type: "Region", objectId: id }).catch(() => {});
  });

  // The terrain behaviour of a zone, once the engine has had time to add it (it is added after the region is created).
  const terrainOf = async (regionId) => {
    let found = null;
    await h.until(async () => {
      const region = (await ctx.call("get-scene-object", { type: "Region", objectId: regionId }))?.data ?? null;
      const behaviors = region?.behaviors ?? [];
      h.log(`zone ${regionId} behaviors: ${behaviors.map((b) => b.type).join(", ") || "none"}`);
      found = behaviors.find((b) => b.type === "dnd5e.difficultTerrain" && !b.disabled) ?? null;
      return !!found;
    }, 12);
    return found;
  };

  // The straight wall: one row of five squares, two squares above the creature, nobody inside.
  const wall = await ctx.use({ tokenId: caster.id, itemId, activityId: WALL, targetTokenIds: [], consume: false,
    area: { shape: "rectangle", x: box.x - 2 * grid, y: box.y - 2 * grid, width: 5 * grid, height: grid } });
  const wallId = wall?.regionId ?? null;
  if (wallId) laid.push(wallId);
  h.log(`wall: region ${wallId ?? "none"}`);
  const wallTerrain = wallId ? await terrainOf(wallId) : null;
  h.expect(!!wallTerrain && wallTerrain.system?.magical === true,
    "check 1: the straight wall's zone is magical difficult terrain");

  // The ring: a circle of two squares' radius, three squares below the creature.
  const ring = await ctx.use({ tokenId: caster.id, itemId, activityId: RING, targetTokenIds: [], consume: false,
    area: { shape: "circle", x: box.x + box.width / 2, y: box.y + box.height / 2 + 3 * grid, radius: 2 * grid } });
  const ringId = ring?.regionId ?? null;
  if (ringId) laid.push(ringId);
  h.log(`ring: region ${ringId ?? "none"}`);
  const ringTerrain = ringId ? await terrainOf(ringId) : null;
  h.expect(!!ringTerrain && ringTerrain.system?.magical === true,
    "check 2: the ring's zone is magical difficult terrain too");
});
