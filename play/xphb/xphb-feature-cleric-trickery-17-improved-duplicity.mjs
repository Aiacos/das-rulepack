// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./xphb-feature-cleric-trickery-17-improved-duplicity.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.dnd-players-handbook.classes.Item.phbclcImprovedDu";
const INVOKE = "Compendium.dnd-players-handbook.classes.Item.phbclcInvokeDupl";
const FOE = "mmBandit00000000";

// A page script: the first weapon of the token's actor whose attack is a ranged one (the Bandit's light crossbow), or null.
const RANGED = (tokenId) => `const actor = canvas.scene.tokens.get(${JSON.stringify(tokenId)})?.actor;
  const w = (actor?.items ?? []).find((i) => (i.type === "weapon")
    && i.system.activities.some((a) => (a.type === "attack") && (a.attack?.type?.value === "ranged")));
  return w ? { id: w.id, name: w.name } : null;`;
// A page script: a copy of that weapon on the cleric's actor, for the cleric's own shot.
const LEND = (fromId, toId, itemId) => `const from = canvas.scene.tokens.get(${JSON.stringify(fromId)})?.actor;
  const to = canvas.scene.tokens.get(${JSON.stringify(toId)})?.actor;
  const src = from?.items.get(${JSON.stringify(itemId)});
  if (!src || !to) return null;
  const data = src.toObject(); delete data._id;
  const [made] = await to.createEmbeddedDocuments("Item", [data]);
  return made?.id ?? null;`;
const DROP = (toId, itemId) => `const to = canvas.scene.tokens.get(${JSON.stringify(toId)})?.actor;
  await to?.items.get(${JSON.stringify(itemId)})?.delete(); return true;`;
const NAME = (toId, itemId) => `return canvas.scene.tokens.get(${JSON.stringify(toId)})?.actor?.items.get(${JSON.stringify(itemId)})?.name ?? null;`;
// A page script: a square beside the token, clear of every other token, of walls and of sight blockers, or null.
const BESIDE = (tokenId) => `const g = canvas.scene.grid.size; const t = canvas.scene.tokens.get(${JSON.stringify(tokenId)});
  const at = { x: t._source.x, y: t._source.y };
  const rest = canvas.scene.tokens.contents.filter((o) => o.id !== t.id);
  const centre = (p) => ({ x: p.x + g / 2, y: p.y + g / 2 });
  const taken = (c) => rest.some((o) => Math.abs(o._source.x - c.x) < g && Math.abs(o._source.y - c.y) < g);
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) {
    const c = { x: at.x + dx * g, y: at.y + dy * g };
    if (taken(c)) continue;
    if (["move", "sight"].some((type) => CONFIG.Canvas.polygonBackends[type]
      .testCollision(centre(at), centre(c), { type, mode: "any" }))) continue;
    return c;
  }
  return null;`;

// covers: the cleric 30 feet from a foe, the illusion beside that foe: the cleric's shot has Advantage from this feature;
// the illusion taken away from the foe, it has not.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const cleric = await h.caster();
  const foe = await h.target(FOE);
  if (!cleric || !foe) { h.expect(false, "the creatures could not be placed"); return; }
  const featureId = await h.give(cleric, ITEM);
  const invokeId = await h.give(cleric, INVOKE);
  const featureName = await h.script(NAME(cleric.id, featureId));
  const grid = await ctx.gridSize();
  const home = await ctx.position(foe);
  const spot = await ctx.position(cleric);
  ctx.restore(async () => {
    await ctx.call("move-token", { tokenId: foe.id, x: home.x, y: home.y, elevation: home.elevation ?? 0 }).catch(() => {});
  });

  const bow = await h.script(RANGED(foe.id));
  if (!bow) { h.expect(false, `the ${FOE} carries no ranged weapon: nothing could be checked`); return; }
  const lent = await h.script(LEND(foe.id, cleric.id, bow.id));
  if (!lent) { h.expect(false, "the ranged weapon could not be handed to the cleric"); return; }
  ctx.restore(() => h.script(DROP(cleric.id, lent)).catch(() => null));

  // The foe six squares (30 feet) from the cleric: the engine's own Invoke Duplicity rule, which also wants the cleric within
  // 5 feet of the foe, cannot give Advantage there.
  let dir = null;
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const to = { x: spot.x + dx * 6 * grid, y: spot.y + dy * 6 * grid };
    await ctx.call("move-token", { tokenId: foe.id, ...to, elevation: spot.elevation ?? 0 }).catch(() => null);
    await h.pause(1200);
    const at = await ctx.position(foe);
    if (at.x === to.x && at.y === to.y) { dir = [dx, dy]; break; }
  }
  if (!dir) { h.expect(false, "the foe could not be placed 30 feet from the cleric"); return; }

  // The illusion summoned on a free square beside the foe; the summoned tokens and the creatures it imported go afterwards.
  const beside = await h.script(BESIDE(foe.id));
  if (!beside) { h.expect(false, "no free square beside the foe"); return; }
  const live = async () => (await ctx.call("list-scene-objects", { type: "Token" })).objects.Token.map((t) => t.id);
  const summoned = [];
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
  const illusion = (await ctx.engine("summonAt", { tokenId: cleric.id, itemId: invokeId, x: beside.x, y: beside.y })).tokens?.[0];
  if (!illusion) { h.expect(false, "the illusion could not be summoned"); return; }
  summoned.push(illusion.id);
  await h.pause(2500);

  const fromFeature = (r) => (r?.advantage ?? []).some((x) => x === `content.${featureName}`);
  const reasons = () => ctx.engine("attackReasons", { attackerId: cleric.id, targetId: foe.id, itemId: lent });
  const near = await reasons();
  h.log(`illusion beside the foe, cleric 30 ft away: advantage ${JSON.stringify(near?.advantage ?? null)} ("${featureName}")`);
  h.expect(!!featureName && fromFeature(near),
    "check 1: with the illusion beside the foe, the cleric's shot from 30 feet has Advantage from this feature");

  // The illusion moved halfway back toward the cleric (15 feet from the foe); if that square is refused, it is removed.
  const back = { x: spot.x + dir[0] * 3 * grid, y: spot.y + dir[1] * 3 * grid };
  await ctx.call("move-token", { tokenId: illusion.id, ...back, elevation: spot.elevation ?? 0 }).catch(() => null);
  await h.pause(1500);
  const moved = await ctx.position(illusion).catch(() => null);
  if (!(moved && moved.x === back.x && moved.y === back.y)) {
    await ctx.call("delete-scene-object", { type: "Token", objectId: illusion.id }).catch(() => {});
    await h.pause(1500);
  }
  const far = await reasons();
  h.log(`illusion away from the foe: advantage ${JSON.stringify(far?.advantage ?? null)}`);
  h.expect(!!far && !fromFeature(far), "check 2: with the illusion no longer beside the foe, the shot has no Advantage from it");
});
