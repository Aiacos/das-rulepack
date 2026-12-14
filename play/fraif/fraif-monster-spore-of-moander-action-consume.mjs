// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import(
  "./fraif-monster-spore-of-moander-action-consume.json", { with: { type: "json" } })).default;
// The spore placed from its compendium actor; the feature is its own embedded item (the id at the end of the item uuid
// Compendium.dnd-adventures-faerun.actors.Actor.aifSporeofMoande.Item.GvMP5gvamm1Ovfmv), used on the placed actor.
const CREATURE = "Compendium.dnd-adventures-faerun.actors.Actor.aifSporeofMoande";
const ITEM = "GvMP5gvamm1Ovfmv";
// The Strength save whose failure places the item's grappled/blinded/restrained effect.
const SAVE = "FSLDexnvBWTaGfWA";
// A Large victim: the one size the engine charges a Huge grappler double for dragging.
const VICTIM = "mmOgre0000000000";
const ENGINE = "/modules/dnd5e-combat/scripts";

// covers: the spore engulfs a Large ogre on a failed save; the engine holds the ogre as its victim, a drag it would charge
// double without the rule, and with the rule the spore's movement left this turn is what it was before the grapple.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const cast = await h.cast({ creature: CREATURE }, { near: "Lanceur", disposition: -1 });
  const spore = cast?.creature;
  const second = spore ? await h.cast({ victim: VICTIM }, { near: "Cible", disposition: 1 }) : null;
  const victim = second?.victim;
  if (!spore || !victim) { h.expect(false, "the creatures could not be placed"); return; }
  await h.pause(1000);
  // The victim stands touching the spore (whatever both sizes), inside the scene, on free squares with no wall in between.
  const at = await ctx.position(spore);
  const spot = await h.script(`const g = canvas.scene.grid.size;
    const me = canvas.scene.tokens.get(${JSON.stringify(spore.id)});
    const from = { x: ${Number(at.x)}, y: ${Number(at.y)} }; const mw = me.width ?? 1;
    const t = canvas.scene.tokens.get(${JSON.stringify(victim.id)}); const w = t.width ?? 1;
    const rest = canvas.scene.tokens.contents.filter((o) => o.id !== t.id);
    const mid = (p, n) => ({ x: p.x + n * g / 2, y: p.y + n * g / 2 });
    const spots = [];
    for (let dx = -w; dx <= mw; dx++) for (let dy = -w; dy <= mw; dy++) {
      if (dx > -w && dx < mw && dy > -w && dy < mw) continue;
      spots.push({ x: from.x + dx * g, y: from.y + dy * g });
    }
    for (const c of spots) {
      if (c.x < 0 || c.y < 0 || c.x + w * g > canvas.dimensions.width || c.y + w * g > canvas.dimensions.height) continue;
      if (rest.some((o) => o._source.x < c.x + w * g && c.x < o._source.x + (o.width ?? 1) * g
        && o._source.y < c.y + w * g && c.y < o._source.y + (o.height ?? 1) * g)) continue;
      if (["move", "sight"].some((type) => CONFIG.Canvas.polygonBackends[type]
        .testCollision(mid(from, mw), mid(c, w), { type, mode: "any" }))) continue;
      return c;
    }
    return null;`);
  if (!spot) { h.expect(false, "no free space beside the spore"); return; }
  await ctx.call("move-token", { tokenId: victim.id, x: spot.x, y: spot.y, elevation: at.elevation ?? 0 });
  await h.pause(800);
  await h.combat(spore, victim);
  await h.pause(800);

  // What the engine lets the spore move this turn, and what dragging its victims costs with and without the rule.
  const reading = () => h.script(`const token = canvas.scene.tokens.get(${JSON.stringify(spore.id)});
    const A = await import("${ENGINE}/runtime/engine/actions.mjs"); const G = await import("${ENGINE}/adapter/attack/grapple.mjs");
    const R = await import("${ENGINE}/adapter/attack/grapple-rules.mjs"); const M = await import("${ENGINE}/core/movement/movement.mjs");
    const victims = G.victimsOf(token); const rules = R.grappleRulesOf(token.actor);
    const ranks = victims.map((v) => G.sizeRankOf(v.actor)); const own = G.sizeRankOf(token.actor);
    return { cap: A.movementCap(token), victims: victims.map((v) => v.id), own, ranks, dragFree: rules.dragFree,
      withRule: M.dragMultiplierWith(own, ranks, { bonus: rules.bonus, freeUpTo: rules.dragFree }),
      withoutRule: M.dragMultiplierWith(own, ranks, { bonus: 0, freeUpTo: null }) };`, 15000);
  const before = await reading();
  h.log(`before the grapple: ${JSON.stringify(before)}`);

  // The save is used until the victim fails it (a success is tried again), then the engine's mark of the grapple is awaited.
  const use = { caster: spore, itemId: ITEM, activityId: SAVE, targets: [victim], consume: false };
  if (!(await h.useUntil("failedSave", use, victim))) return;
  let after = null;
  await h.until(async () => {
    const now = await reading();
    if (now?.victims?.includes(victim.id)) after = now;
    return !!after;
  }, 20);
  const grabbed = !!after;
  after ??= await reading();
  h.log(`grappling: ${JSON.stringify(after)}`);
  h.expect(grabbed && after?.victims?.length === 1 && after.victims[0] === victim.id && after.withoutRule === 2,
    "check 1: the spore holds the Large victim, a drag the engine charges double without the rule");
  h.expect(after?.dragFree === 5 && after.withRule === 1 && Number.isFinite(before?.cap) && before.cap > 0
    && after.cap === before.cap,
  "check 2: with the rule the drag costs nothing more: the movement left this turn is what it was before the grapple");
});
