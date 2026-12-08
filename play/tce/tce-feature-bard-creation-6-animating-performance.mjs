// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./tce-feature-bard-creation-6-animating-performance.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.dnd-tashas-cauldron.tcoe-character-options.Item.tcoecreAnimating";
const ANIMATE = "9aknhlU1zuTX9hO4";
const MODULE_ID = "dnd5e-combat";
// Every token of the scene (position), the scene rectangle and the grid size.
const SNAPSHOT = `const s = canvas.scene; const r = s.dimensions.sceneRect;
  return { grid: s.grid.size, rect: { x: r.x, y: r.y, width: r.width, height: r.height },
    tokens: s.tokens.contents.map((t) => ({ id: t.id, x: t._source.x, y: t._source.y })) };`;

// covers: animated in a combat, the object acts right after the bard and is dismissed an hour later; animating again
// removes the first one, and the new one vanishes when it drops to 0 hit points.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const caster = await h.caster();
  const foe = await h.target("mmBanditCaptain0");
  if (!caster || !foe) { h.expect(false, "the creatures could not be placed"); return; }
  const itemId = await h.give(caster, ITEM);
  await h.pause(800);
  const summoned = [];
  const live = async () => (await ctx.call("list-scene-objects", { type: "Token" })).objects.Token.map((t) => t.id);
  // The summon imports its creature into the world. Afterwards: the tokens this run summoned go first, then the creatures
  // it imported.
  const actorsBefore = await h.script("return game.actors.map((a) => a.id);");
  ctx.restore(async () => {
    const now = await live();
    for (const id of summoned) {
      if (now.includes(id)) await ctx.call("delete-scene-object", { type: "Token", objectId: id }).catch(() => {});
    }
    await h.script(`const before = new Set(${JSON.stringify(actorsBefore)});
      for (const a of game.actors.filter((x) => !before.has(x.id) && !x.getActiveTokens().length)) await a.delete();
      return true;`);
  });

  // Two free squares near the bard, looked for on every side (the arena's other tokens stand to its right).
  const snap = await h.script(SNAPSHOT);
  const p = await ctx.position(caster);
  const grid = snap.grid;
  const free = (dx, dy) => {
    const x = p.x + dx * grid;
    const y = p.y + dy * grid;
    return x >= snap.rect.x && x + grid <= snap.rect.x + snap.rect.width
      && y >= snap.rect.y && y + grid <= snap.rect.y + snap.rect.height
      && !snap.tokens.some((t) => Math.abs(t.x - x) < grid && Math.abs(t.y - y) < grid);
  };
  const spots = [[0, 2], [0, -2], [0, 3], [0, -3], [-1, 2], [-1, -2], [1, 2], [1, -2], [-2, 0], [-2, 2], [-2, -2]]
    .filter(([dx, dy]) => free(dx, dy)).map(([dx, dy]) => ({ x: p.x + dx * grid, y: p.y + dy * grid }));
  if (spots.length < 2) { h.expect(false, "no two free squares near the bard for the play"); return; }

  // A combat with fixed initiatives: the bard at 20, the foe at 10.
  if (!(await h.combat(caster, foe))) return;
  await h.pause(800);
  const order = () => h.script("return (game.combat?.turns ?? []).map((c) => c.tokenId);");

  const animate = (spot) => ctx.engine("summonAt", { tokenId: caster.id, itemId, activityId: ANIMATE, x: spot.x, y: spot.y });
  const first = (await animate(spots[0]))?.tokens?.[0];
  if (!first) { h.expect(false, "the dancing item could not be animated"); return; }
  summoned.push(first.id);
  await h.pause(2500);
  const turns = await order();
  h.log(`turn order: bard at ${turns.indexOf(caster.id)}, item at ${turns.indexOf(first.id)}, foe at ${turns.indexOf(foe.id)}`);
  h.expect((await live()).includes(first.id), "check 1: the dancing item is on the scene");
  h.expect(turns.includes(first.id) && turns.indexOf(first.id) === turns.indexOf(caster.id) + 1,
    "check 2: in the running combat it takes its turn right after the bard");

  // Its end time is noted one hour of world time ahead.
  let left = null;
  await h.until(async () => {
    left = await h.script(`const t = canvas.scene.tokens.get(${JSON.stringify(first.id)});
      const at = t?.getFlag(${JSON.stringify(MODULE_ID)}, "expiresAt");
      return Number.isFinite(at) ? at - game.time.worldTime : null;`);
    return Number.isFinite(left);
  }, 12);
  h.log(`dismissed in ${left} s of world time`);
  h.expect(Number.isFinite(left) && left > 3500 && left <= 3600, "check 3: the dancing item is dismissed after one hour");

  // Animating again: the new object stands, the first one is gone.
  const second = (await animate(spots[1]))?.tokens?.[0];
  if (second) summoned.push(second.id);
  await h.pause(2500);
  const now = await live();
  h.expect(!!second && now.includes(second.id) && !now.includes(first.id),
    "check 4: a second animation brings a new object and removes the first");
  if (!second) return;

  // The new object drops to 0 hit points (through its actor, as damage at the table does): it leaves the scene.
  await h.script(`await ${h.actorOf(second)}?.update({ "system.attributes.hp.value": 0 }); return true;`);
  const gone = await h.until(async () => !(await live()).includes(second.id), 16);
  h.expect(gone, "check 5: at 0 hit points the dancing item vanishes");
});
