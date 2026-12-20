// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./xmm-monster-will-o-wisp-bonus-vanish.json", { with: { type: "json" } })).default;
// The wisp placed from its compendium actor (Compendium.dnd-monster-manual.actors.Actor.mmWillowisp00000), as the played
// monster scenarios do; both features are its own embedded items, read on the placed actor by the id at the end of their uuid.
const CREATURE = "mmWillowisp00000";
const VANISH = "mmVanish00000000";             // Compendium.dnd-monster-manual.actors.Actor.mmWillowisp00000.Item.mmVanish00000000
const VANISH_USE = "RYoAjqR06oGKDiVC";          // its bonus-action utility, which places effect oY6W5ijpozecYGkq (Invisible)
const DRAIN = "YPy3wAfsPZ7cNJoJ";               // the wisp's Consume Life
const DRAIN_SAVE = "1Hy8CdhpwQlLxDPq";          // its Constitution save activity
const FOE = "mmBanditCaptain0";
// covers: the feature makes the wisp invisible; the wisp then uses its save-imposing drain on a foe at 0 hit points beside it,
// and the invisibility ends at once (the text layer alone only ends it on an attack roll).

// A page script: a free square touching a token's footprint (any size), clear of every other token, walls and sight blockers.
const BESIDE = (id, me) => `const g = canvas.scene.grid.size; const t = canvas.scene.tokens.get(${JSON.stringify(id)});
  const at = { x: t._source.x, y: t._source.y }; const n = Math.max(1, Math.round(t.width ?? 1));
  const rest = canvas.scene.tokens.contents.filter((o) => o.id !== ${JSON.stringify(me)});
  const centre = (p) => ({ x: p.x + g / 2, y: p.y + g / 2 });
  const ring = [];
  for (let i = -1; i <= n; i++) for (let j = -1; j <= n; j++) if (i === -1 || j === -1 || i === n || j === n) ring.push([i, j]);
  for (const [dx, dy] of ring) {
    const c = { x: at.x + dx * g, y: at.y + dy * g };
    if (c.x < canvas.scene.dimensions.sceneRect.x || c.y < canvas.scene.dimensions.sceneRect.y) continue;
    if (rest.some((o) => o._source.x < c.x + g && c.x < o._source.x + (o.width ?? 1) * g
      && o._source.y < c.y + g && c.y < o._source.y + (o.height ?? 1) * g)) continue;
    const near = { x: at.x + Math.min(Math.max(dx, 0), n - 1) * g, y: at.y + Math.min(Math.max(dy, 0), n - 1) * g };
    if (["move", "sight"].some((type) => CONFIG.Canvas.polygonBackends[type]
      .testCollision(centre(near), centre(c), { type, mode: "any" }))) continue;
    return c;
  }
  return null;`;

export default handWritten(json, async (h) => {
  const { ctx } = h;
  const cast = await h.cast({ creature: CREATURE }, { near: "Lanceur", disposition: -1 });
  const wisp = cast?.creature;
  const others = wisp ? await h.cast({ foe: FOE }, { near: "Cible", disposition: 1 }) : null;
  const foe = others?.foe;
  if (!wisp || !foe) { h.expect(false, "the creatures could not be placed"); return; }
  await h.pause(1000);
  const spot = await h.script(BESIDE(wisp.id, foe.id));
  if (!spot) { h.expect(false, "no free square beside the wisp"); return; }
  await ctx.call("move-token", { tokenId: foe.id, x: spot.x, y: spot.y, elevation: 0 });
  await h.pause(1000);
  const newOnWisp = await h.fresh(wisp);
  const invisible = async () => (await newOnWisp()).some((e) => (e.statuses ?? []).includes("invisible"));

  // The feature: a utility with nothing to resolve, used on the wisp itself (with no target designated the engine leaves
  // the effect to the card's buttons) and read on the wisp.
  await ctx.use({ tokenId: wisp.id, itemId: VANISH, activityId: VANISH_USE, targetTokenIds: [wisp.id], consume: false });
  const hidden = await h.until(invisible, 16);
  h.log(`after the feature: ${JSON.stringify((await newOnWisp()).map((e) => ({ name: e.name, statuses: e.statuses })))}`);
  h.expect(hidden, "check 1: the feature places an Invisible effect on the wisp");
  if (!hidden) return;

  // A foe at 0 hit points beside it (the token's own hit points: no drop-to-0 moment starts), then the drain is used on it.
  await h.setHp(foe, 0);
  await h.pause(800);
  h.expect((await h.hp(foe)) === 0, "check 2: the foe beside the wisp is at 0 hit points before the drain");
  await ctx.use({ tokenId: wisp.id, itemId: DRAIN, activityId: DRAIN_SAVE, targetTokenIds: [foe.id], consume: false })
    .catch((e) => h.log(`drain use: ${e.message}`));
  const gone = await h.until(async () => !(await invisible()), 20);
  h.log(`after the drain: ${JSON.stringify((await newOnWisp()).map((e) => ({ name: e.name, statuses: e.statuses })))}`);
  h.expect(gone, "check 3: using the save-imposing drain ends the wisp's invisibility");
});
