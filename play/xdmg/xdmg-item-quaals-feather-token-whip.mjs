// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./xdmg-item-quaals-feather-token-whip.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.dnd-dungeon-masters-guide.equipment.Item.dmgWhipQuaalsFea";
const SUMMON = "bZ8tTTbZwDqHVCh9";
const FOE = "mmBanditCaptain0";

// A page script: a square two squares from the token, clear of every other token, of walls and of sight blockers, or null.
const FREE = (tokenId) => `const g = canvas.scene.grid.size; const t = canvas.scene.tokens.get(${JSON.stringify(tokenId)});
  const at = { x: t._source.x, y: t._source.y };
  const rest = canvas.scene.tokens.contents.filter((o) => o.id !== t.id);
  const centre = (p) => ({ x: p.x + g / 2, y: p.y + g / 2 });
  const taken = (c) => rest.some((o) => Math.abs(o._source.x - c.x) < g && Math.abs(o._source.y - c.y) < g);
  const inside = (c) => c.x >= 0 && c.y >= 0 && c.x + g <= canvas.dimensions.width && c.y + g <= canvas.dimensions.height;
  for (const [dx, dy] of [[0, 2], [0, -2], [-2, 0], [2, 0], [-2, 2], [-2, -2], [2, 2], [2, -2]]) {
    const c = { x: at.x + dx * g, y: at.y + dy * g };
    if (!inside(c) || taken(c)) continue;
    if (["move", "sight"].some((type) => CONFIG.Canvas.polygonBackends[type]
      .testCollision(centre(at), centre(c), { type, mode: "any" }))) continue;
    return c;
  }
  return null;`;

// covers: the whip summoned in a running combat takes its place right after its user, is skipped when the turn moves on
// (it acts through its user's Bonus Action), and is removed once its user is Incapacitated.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const user = await h.caster();
  const foe = await h.target(FOE);
  if (!user || !foe) { h.expect(false, "the creatures could not be placed"); return; }
  const itemId = await h.give(user, ITEM);
  await h.pause(800);
  const live = async () => (await ctx.call("list-scene-objects", { type: "Token" })).objects.Token.map((t) => t.id);
  // The summon imports its creature into the world. Afterwards: the tokens this run summoned go first, then the creatures
  // it imported (a restore of its own would run before the tokens are gone).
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

  // A combat with fixed initiatives (the user at 20, the foe at 10), started before the token is thrown.
  if (!(await h.combat(user, foe))) return;
  await h.pause(800);

  const spot = await h.script(FREE(user.id));
  if (!spot) { h.expect(false, "no free square two squares from the user"); return; }
  const whip = (await ctx.engine("summonAt", { tokenId: user.id, itemId, activityId: SUMMON, x: spot.x, y: spot.y })).tokens?.[0];
  if (whip) summoned.push(whip.id);
  await h.pause(2500);
  h.expect(!!whip && (await live()).includes(whip.id), "check 1: the floating whip is on the scene");
  if (!whip) return;

  const order = await h.script("return (game.combat?.turns ?? []).map((c) => c.tokenId);");
  h.log(`turn order: user at ${order.indexOf(user.id)}, whip at ${order.indexOf(whip.id)}, foe at ${order.indexOf(foe.id)}`);
  h.expect(order.includes(whip.id) && order.indexOf(whip.id) === order.indexOf(user.id) + 1,
    "check 2: in the running combat the whip stands right after its user");

  // One turn on from the user's: the whip acts through its user's Bonus Action, so its own turn is passed over.
  await h.nextTurn();
  const current = await h.script("return game.combat?.combatant?.tokenId ?? null;");
  h.log(`after the user's turn, the turn is on ${current === foe.id ? "the foe" : current === whip.id ? "the whip" : current}`);
  h.expect(current === foe.id, "check 3: the whip's own turn is skipped and the foe plays next");

  // The user made Incapacitated: the whip goes away.
  await h.status(user, "incapacitated");
  const gone = await h.until(async () => !(await live()).includes(whip.id), 16);
  h.expect(gone, "check 4: once its user is Incapacitated the whip is removed from the scene");
});
