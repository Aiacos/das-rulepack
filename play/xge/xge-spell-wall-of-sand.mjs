// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./xge-spell-wall-of-sand.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.world.ddb-base-world-ddb-spells.Item.ddbWallOfSand14I";
const ACTIVITY = "utilityWalOfSanI";
// covers: a creature caught in the sand zone is blinded while inside, the zone costs triple movement, its walls stop sight
// but not movement, and the blindness leaves with the creature when it steps out.
const WALLS = (regionId) => `return canvas.scene.walls.contents
  .filter((w) => w.getFlag("dnd5e-combat", "zone") === ${JSON.stringify(regionId)})
  .map((w) => ({ sight: w.sight, move: w.move, none: CONST.WALL_MOVEMENT_TYPES.NONE, sense: CONST.EDGE_SENSE_TYPES.NONE }));`;

export default handWritten(json, async (h) => {
  const { ctx } = h;
  const caster = await h.caster();
  const target = await h.target("mmBanditCaptain0");
  if (!target) return;
  const itemId = await h.give(caster, ITEM, { spell: true });
  const grid = await ctx.gridSize();
  const home = await ctx.position(target);
  let regionId = null;
  ctx.restore(async () => {
    if (regionId) await ctx.call("delete-scene-object", { type: "Region", objectId: regionId }).catch(() => {});
    await h.pause(1000);
    await ctx.call("move-token", { tokenId: target.id, x: home.x, y: home.y, elevation: home.elevation }).catch(() => {});
  });

  // The wall is laid over the creature's own square: it is inside from the start.
  const box = await ctx.box(target);
  const used = await ctx.use({ tokenId: caster.id, itemId, activityId: ACTIVITY, targetTokenIds: [], consume: false,
    area: { shape: "rectangle", x: box.x - grid / 2, y: box.y - grid / 2, width: box.width + grid, height: box.height + grid } });
  regionId = used?.regionId ?? null;
  if (!regionId) { h.expect(false, "check 1: the sand zone could not be laid"); return; }

  const blind = await h.until(() => h.hasStatus(target, "blinded"), 12);
  h.expect(blind, "check 1: the creature inside the sand zone is blinded by it");

  const region = (await ctx.call("get-scene-object", { type: "Region", objectId: regionId }))?.data ?? null;
  const cost = (region?.behaviors ?? []).find((b) => b.type === "modifyMovementCost");
  h.log(`zone behaviors: ${(region?.behaviors ?? []).map((b) => b.type).join(", ")}; cost ${JSON.stringify(cost?.system?.difficulties ?? null)}`);
  h.expect(cost?.system?.difficulties?.walk === 3, "check 2: moving in the sand zone costs three times the distance");

  let walls = [];
  await h.until(async () => (walls = (await h.script(WALLS(regionId))) ?? []).length > 0, 10);
  h.log(`zone walls: ${JSON.stringify(walls)}`);
  h.expect(walls.length > 0 && walls.every((w) => w.sight !== w.sense && w.move === w.none),
    "check 3: the zone raises walls that stop sight and let creatures through");

  // The creature walks out of the sand: the blindness stays behind.
  await ctx.call("move-token", { tokenId: target.id, x: home.x, y: home.y - 5 * grid, elevation: home.elevation });
  const cleared = await h.until(async () => !(await h.hasStatus(target, "blinded")), 12);
  h.expect(cleared, "check 4: once out of the sand zone the creature is no longer blinded");
});
