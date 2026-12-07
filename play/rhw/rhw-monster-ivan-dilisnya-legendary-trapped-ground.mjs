// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import(
  "./rhw-monster-ivan-dilisnya-legendary-trapped-ground.json", { with: { type: "json" } })).default;
// The monster is placed from its actor (Compendium.dnd-ravenloft-horrors-within.actors.Actor.rhwIvanDilisnya0); the legendary
// action is its own embedded item (Compendium.dnd-ravenloft-horrors-within.actors.Actor.rhwIvanDilisnya0.Item.JANYGGSqiAeg6Ef8).
const CREATURE = "Compendium.dnd-ravenloft-horrors-within.actors.Actor.rhwIvanDilisnya0";
const ITEM = "JANYGGSqiAeg6Ef8";
const SAVE = "RwkRTXEAqjEYniQc";
const OTHER = "mmBanditCaptain0";

// An empty square touching a token (within 5 ft of it), with no token on it and no wall in between.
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
const ZONE = (regionId) => `const r = canvas.scene.regions.get(${JSON.stringify(regionId)});
  const st = r?.getFlag("dnd5e-combat", "area");
  return r ? { alive: true, lasting: !!st?.usage } : { alive: false, lasting: false };`;

// covers: used on the other creature's turn, the square stays; that creature walking in makes the save again, once only on
// that turn; the square is still there during Ivan's next turn and gone once the next round begins.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const cast = await h.cast({ creature: CREATURE }, { near: "Lanceur", disposition: -1 });
  const ivan = cast?.creature;
  const target = ivan ? await h.target(OTHER) : null;
  if (!ivan || !target) { h.expect(false, "the creatures could not be placed"); return; }
  await h.pause(1000);
  const home = await ctx.position(target);
  const move = async (at) => {
    await ctx.call("move-token", { tokenId: target.id, x: at.x, y: at.y, elevation: 0 });
    await h.pause(1500);
  };
  ctx.restore(() => ctx.call("move-token", { tokenId: target.id, x: home.x, y: home.y, elevation: 0 }).catch(() => {}));
  // A combat with the other creature first: a legendary action is taken on another creature's turn, and Ivan's comes next.
  if (!(await h.combat(target, ivan))) return;
  await h.pause(800);
  await h.setHp(target, 100);

  // The caltrops are laid on an empty square beside Ivan, nobody under them.
  const spot = await h.script(FREE(ivan.id));
  if (!spot) { h.expect(false, "check 1: no empty square beside Ivan"); return; }
  const grid = await ctx.gridSize();
  // Nobody is under the square at the pose: the use is not settled (no resolution to wait for), the zone's state is read.
  const used = await ctx.use({ tokenId: ivan.id, itemId: ITEM, activityId: SAVE, targetTokenIds: [], consume: false,
    usageConfig: { create: { measuredTemplate: false } },
    area: { shape: "rectangle", x: spot.x, y: spot.y, width: grid, height: grid } });
  if (used?.used === false || !used?.usageMessageId) {
    throw new Error(`the use of activity ${SAVE} was refused (${used?.reason ?? used?.error ?? "no usage message"})`);
  }
  const regionId = used.regionId ?? null;
  if (regionId) ctx.restore(() => ctx.call("delete-scene-object", { type: "Region", objectId: regionId }).catch(() => {}));
  let zone0 = null;
  if (regionId) await h.until(async () => (zone0 = await h.script(ZONE(regionId)))?.lasting === true, 12);
  h.log(`pose: region ${regionId ?? "none"}, ${JSON.stringify(zone0)}`);
  h.expect(!!regionId && zone0?.alive === true && zone0?.lasting === true, "check 1: the caltrops square stays as a lasting zone");
  if (!regionId) return;

  // The zone's replays, by creature and moment.
  const since = used.usageMessageId;
  const seen = new Set();
  const tickOf = (m) => m?.flags?.["dnd5e-combat"]?.areaTick ?? m?.flags?.areaTick ?? null;
  const ticks = async () => (await ctx.messagesSince(since)).filter((m) => m.type === "usage"
    && String(tickOf(m)?.region ?? "").endsWith(`.Region.${regionId}`)
    && String(tickOf(m)?.token ?? "").endsWith(`.Token.${target.id}`));
  const replay = async (event, tries = 12) => {
    for (let k = 0; k < tries; k++) {
      await h.pause(500);
      const found = (await ticks()).find((m) => !seen.has(m.id) && tickOf(m)?.event === event);
      if (found) { seen.add(found.id); return found; }
    }
    return null;
  };

  // The other creature steps into the square: the save is made again.
  await move(spot);
  const entered = await replay("enter");
  h.log(`enter: ${entered ? `replay ${entered.id}` : "no replay"}`);
  h.expect(!!entered, "check 2: a creature entering the square makes the save again");

  // Out and in once more on the same turn: no second save.
  await move(home);
  await move(spot);
  const again = await replay("enter", 8);
  h.log(`second entry on the same turn: ${again ? `replay ${again.id}` : "no replay"}`);
  h.expect(!again, "check 3: the save is made only once per turn");
  await move(home);

  // Ivan's turn: the square is still there.
  if (!(await h.nextTurn())) return;
  await h.pause(1500);
  h.expect((await h.script(ZONE(regionId)))?.alive === true, "check 4: during Ivan's next turn the square is still there");

  // Ivan's turn ends and the next round begins: the square is gone.
  if (!(await h.nextTurn())) return;
  const gone = await h.until(async () => (await h.script(ZONE(regionId)))?.alive === false, 16);
  h.expect(gone, "check 5: once Ivan's turn is over and the round turns, the square is gone");
});
