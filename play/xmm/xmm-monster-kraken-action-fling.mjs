// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import(
  "./xmm-monster-kraken-action-fling.json", { with: { type: "json" } })).default;
// The creature placed from its actor; Fling is its own embedded item (the id at the end of the item's uuid).
const CREATURE = "mmKraken00000000";
const ITEM = "mmFling000000000";
const ACTIVITY = "E7YKnUIWsavrnNzK";
const VICTIM = "mmBanditCaptain0";
const ENGINE = "/modules/dnd5e-combat/scripts";

// covers: a Medium creature the kraken does not hold fails Fling's target requirement; held by a tentacle, it meets it.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const cast = await h.cast({ creature: CREATURE }, { near: "Lanceur", disposition: -1 });
  const creature = cast?.creature;
  const victim = creature ? (await h.cast({ victim: VICTIM }, { near: "Cible", disposition: -1 }))?.victim : null;
  if (!creature || !victim) { h.expect(false, "the creatures could not be placed"); return; }
  await h.pause(1000);
  // One free square touching the creature (whatever its size), with no wall in between.
  const at = await ctx.position(creature);
  const spot = await h.script(`const g = canvas.scene.grid.size; const at = { x: ${Number(at.x)}, y: ${Number(at.y)} };
    const me = canvas.scene.tokens.get(${JSON.stringify(creature.id)}); const mw = me.width ?? 1;
    const rest = canvas.scene.tokens.contents.filter((t) => t.id !== ${JSON.stringify(victim.id)});
    const mid = (p, n) => ({ x: p.x + n * g / 2, y: p.y + n * g / 2 });
    for (let dx = -1; dx <= mw; dx++) for (let dy = -1; dy <= mw; dy++) {
      if (dx > -1 && dx < mw && dy > -1 && dy < mw) continue;
      const c = { x: at.x + dx * g, y: at.y + dy * g };
      if (c.x < 0 || c.y < 0 || c.x + g > canvas.dimensions.width || c.y + g > canvas.dimensions.height) continue;
      if (rest.some((o) => o._source.x < c.x + g && c.x < o._source.x + (o.width ?? 1) * g
        && o._source.y < c.y + g && c.y < o._source.y + (o.height ?? 1) * g)) continue;
      if (["move", "sight"].some((type) => CONFIG.Canvas.polygonBackends[type]
        .testCollision(mid(at, mw), mid(c, 1), { type, mode: "any" }))) continue;
      return c;
    }
    return null;`);
  if (!spot) { h.expect(false, "no free square beside the creature"); return; }
  await ctx.call("move-token", { tokenId: victim.id, x: spot.x, y: spot.y, elevation: at.elevation ?? 0 });
  await h.pause(800);

  // The engine's own judgement of Fling's target requirement for the victim (true: the requirement is missed).
  const misses = () => h.script(`const E = await import("${ENGINE}/adapter/engine/eligibility.mjs");
    const k = canvas.scene.tokens.get(${JSON.stringify(creature.id)}); const v = canvas.scene.tokens.get(${JSON.stringify(victim.id)});
    const act = k?.actor?.items.get(${JSON.stringify(ITEM)})?.system.activities.get(${JSON.stringify(ACTIVITY)});
    return act ? E.missesTargetRequirement(act, v, k) : null;`, 15000);

  const free = await misses();
  h.log(`not held: misses the requirement = ${free}`);
  h.expect(free === true, "check 1: a creature the kraken does not grapple fails Fling's target requirement");

  // The kraken's own grappling attack, found on the placed actor: an attack whose effect carries the Grappled status.
  const grab = await h.script(`const a = ${h.actorOf(creature)};
    for (const item of a.items) for (const act of item.system.activities ?? []) {
      if (act.type !== "attack") continue;
      const ids = (act.effects ?? []).map((e) => e?._id).filter(Boolean);
      if (item.effects.some((e) => ids.includes(e.id) && e.statuses.has("grappled"))) return { itemId: item.id, activityId: act.id };
    }
    return null;`);
  if (!grab) { h.expect(false, "the kraken has no grappling attack"); return; }
  const held = () => h.script(`const G = await import("${ENGINE}/adapter/attack/grapple.mjs");
    return G.victimsOf(canvas.scene.tokens.get(${JSON.stringify(creature.id)})).map((v) => v.id);`, 15000);
  let grappled = false;
  for (let n = 0; n < 20 && !grappled; n++) {
    await h.setHp(victim, 100);
    await h.use({ caster: creature, itemId: grab.itemId, activityId: grab.activityId, targets: [victim], consume: false });
    await h.pause(1500);
    grappled = (await held())?.includes(victim.id) === true;
  }
  const after = await misses();
  h.log(`held: ${grappled}, misses the requirement = ${after}`);
  h.expect(grappled && after === false, "check 2: grappled by the kraken, the same creature meets Fling's target requirement");
});
