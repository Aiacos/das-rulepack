// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./xge-spell-wrath-of-nature.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.world.ddb-base-world-ddb-spells.Item.ddbWrathOfNat14I";
const ACTIVITY = "saveWratOfNatuII";
const FOE = "mmBanditCaptain0";
const DISPOSITION = (id) => `return canvas.scene.tokens.get(${JSON.stringify(id)})?.disposition ?? null;`;

// covers: the cube laid by the cast carries a magical difficult terrain behavior that waives the cost for the caster's
// disposition and not for the foe's.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const caster = await h.caster();
  const foe = await h.target(FOE);
  if (!caster || !foe) { h.expect(false, "the creatures could not be placed"); return; }
  const itemId = await h.give(caster, ITEM, { spell: true });
  await h.setHp(foe, 100);
  const grid = await ctx.gridSize();
  let regionId = null;
  ctx.restore(async () => {
    if (regionId) await ctx.call("delete-scene-object", { type: "Region", objectId: regionId }).catch(() => {});
  });

  // A 60-foot square (12 cells) centred on the foe's square.
  const box = await ctx.box(foe);
  const cx = box.x + box.width / 2;
  const cy = box.y + box.height / 2;
  const used = await ctx.use({ tokenId: caster.id, itemId, activityId: ACTIVITY, targetTokenIds: [], consume: false,
    area: { shape: "rectangle", x: cx - 6 * grid, y: cy - 6 * grid, width: 12 * grid, height: 12 * grid } });
  regionId = used?.regionId ?? null;
  h.log(`cast: region ${regionId ?? "none"}`);
  h.expect(!!regionId, "check 1: the cast lays the spell's zone as a region");
  if (!regionId) return;

  // The engine adds its terrain behavior when the region is created: give it a moment.
  let terrain = null;
  let behaviors = [];
  await h.until(async () => {
    const region = (await ctx.call("get-scene-object", { type: "Region", objectId: regionId }))?.data ?? null;
    behaviors = region?.behaviors ?? [];
    terrain = behaviors.find((b) => b.type === "dnd5e.difficultTerrain") ?? null;
    return !!terrain;
  }, 12);
  h.log(`zone behaviors: ${behaviors.map((b) => b.type).join(", ") || "none"}; terrain ${JSON.stringify(terrain?.system ?? null)}`);
  h.expect(!!terrain && terrain.system?.magical === true, "check 2: the zone carries a magical difficult terrain behavior");
  if (!terrain) return;

  const mine = await h.script(DISPOSITION(caster.id));
  const theirs = await h.script(DISPOSITION(foe.id));
  const ignored = Array.from(terrain.system?.ignoredDispositions ?? []);
  h.log(`dispositions: caster ${mine}, foe ${theirs}; ignored ${JSON.stringify(ignored)}`);
  h.expect(Number.isInteger(mine) && Number.isInteger(theirs) && mine !== theirs
    && ignored.includes(mine) && !ignored.includes(theirs),
    "check 3: the caster's side crosses the terrain freely, the foe's side does not");
});
