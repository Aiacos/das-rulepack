// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./xge-spell-magic-stone.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.world.ddb-base-world-ddb-spells.Item.ddbMagicStone14I";
const ATTACK = "attackMagicStone";
const FOE = "mmBanditCaptain0";
// The scene's grid and drawable rectangle, read on the game master's page.
const GRID = `const s = canvas.scene; const r = s.dimensions.sceneRect;
  return { size: s.grid.size, distance: s.grid.distance, units: s.grid.units, x: r.x, y: r.y, w: r.width, h: r.height };`;

// covers: the pebble attack is judged at 60 feet (the imported item says self, no limit): a foe ten squares off is in range
// and the attack resolves on it; fourteen squares off, the engine flags it out of range.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const caster = await h.caster();
  const foe = await h.target(FOE);
  if (!caster || !foe) { h.expect(false, "the creatures could not be placed"); return; }
  const itemId = await h.give(caster, ITEM, { spell: true });
  await h.setHp(foe, 100);
  const home = await ctx.position(foe);
  ctx.restore(async () => {
    await ctx.call("move-token", { tokenId: foe.id, x: home.x, y: home.y, elevation: home.elevation }).catch(() => {});
  });

  // Check 1: the range the engine applies to the pebble attack.
  const range = await ctx.engine("range", { tokenId: caster.id, itemId, activityType: "attack" });
  h.log(`engine range: ${JSON.stringify(range)}`);
  h.expect(range?.value === 60 && range?.units === "ft", "check 1: the engine judges the pebble attack at 60 feet");

  // A straight line from the caster along whichever side of the scene has room for fourteen squares.
  const geo = await h.script(GRID);
  const at = await ctx.position(caster);
  const g = Number(geo?.size) || (await ctx.gridSize());
  const fits = (x, y) => !geo || (x >= geo.x && y >= geo.y && x + g <= geo.x + geo.w && y + g <= geo.y + geo.h);
  const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  const dir = dirs.find(([dx, dy]) => fits(at.x + 14 * dx * g, at.y + 14 * dy * g)) ?? null;
  h.log(`grid ${JSON.stringify(geo)}; direction ${JSON.stringify(dir)}`);
  if (!dir) { h.expect(false, "check 2: the scene has no room for a foe fourteen squares away"); return; }
  const putAt = async (squares) => {
    await ctx.call("move-token", { tokenId: foe.id, x: at.x + squares * dir[0] * g, y: at.y + squares * dir[1] * g,
      elevation: 0 });
    await h.pause(800);
  };
  const check = () => ctx.engine("rangeCheck", { tokenId: caster.id, itemId, targetIds: [foe.id], activityType: "attack" });

  // Check 2: ten squares (50 feet with a 5-foot grid) is within the throw.
  await putAt(10);
  const near = await check();
  h.log(`ten squares: ${JSON.stringify(near)}`);
  h.expect(Array.isArray(near) && near.length === 0, "check 2: a foe ten squares away raises no range issue");

  // Check 3: at that distance the attack is made and resolved on the foe (hit or miss, either is a resolution).
  const used = await h.use({ caster, itemId, activityId: ATTACK, targets: [foe] });
  const outcome = used.outcome(foe);
  h.log(`attack at ten squares: ${outcome ?? "no outcome"}`);
  h.expect(outcome === "hit" || outcome === "miss" || outcome === "crit", "check 3: the pebble attack resolves on the foe");

  // Check 4: fourteen squares (70 feet) is beyond the throw; without the rule the self range has no limit at all.
  await putAt(14);
  const far = await check();
  h.log(`fourteen squares: ${JSON.stringify(far)}`);
  h.expect(Array.isArray(far) && far.some((p) => p.issue === "outOfRange"),
    "check 4: a foe fourteen squares away is flagged out of range");
});
