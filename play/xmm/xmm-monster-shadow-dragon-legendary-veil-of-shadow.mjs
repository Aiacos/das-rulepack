// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import(
  "./xmm-monster-shadow-dragon-legendary-veil-of-shadow.json", { with: { type: "json" } })).default;
// The monster placed from Compendium.dnd-monster-manual.actors.Actor.mmShadowDragon00; its feature is its own embedded item
// (Compendium.dnd-monster-manual.actors.Actor.mmShadowDragon00.Item.mmVeilOfShadow00).
const CREATURE = "mmShadowDragon00";
const ITEM = "mmVeilOfShadow00";
const ACTIVITY = "ODogaJU4TRqxPSNo";
const FOE = "mmBanditCaptain0";

// covers: the dragon is not hidden before; one use of the feature against a foe beside it also takes the Hide action, its Stealth
// d20 forced to 20, and the dragon then carries the engine's hidden effect. Without the rule the use only deals its damage.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const cast = await h.cast({ creature: CREATURE }, { near: "Lanceur", disposition: -1 });
  const creature = cast?.creature;
  const others = creature ? await h.cast({ foe: FOE }, { near: "Cible", disposition: 1 }) : null;
  const foe = others?.foe;
  if (!creature || !foe) { h.expect(false, "the creatures could not be placed"); return; }
  await h.pause(1000);
  // The foe within the feature's reach: a free square touching the dragon (as wide as it is), with no wall in between.
  const at = await ctx.position(creature);
  const spot = await h.script(`const g = canvas.scene.grid.size;
    const me = canvas.scene.tokens.get(${JSON.stringify(creature.id)});
    const from = { x: ${Number(at.x)}, y: ${Number(at.y)} }; const mw = me.width ?? 1;
    const t = canvas.scene.tokens.get(${JSON.stringify(foe.id)}); const w = t.width ?? 1;
    const rest = canvas.scene.tokens.contents.filter((o) => o.id !== t.id);
    const mid = (p, n) => ({ x: p.x + n * g / 2, y: p.y + n * g / 2 });
    const spots = [];
    for (let dx = -w; dx <= mw; dx++) for (let dy = -w; dy <= mw; dy++) {
      if (dx > -w && dx < mw && dy > -w && dy < mw) continue;
      spots.push({ x: from.x + dx * g, y: from.y + dy * g });
    }
    for (const c of spots) {
      if (c.x < 0 || c.y < 0) continue;
      if (rest.some((o) => o._source.x < c.x + w * g && c.x < o._source.x + (o.width ?? 1) * g
        && o._source.y < c.y + w * g && c.y < o._source.y + (o.height ?? 1) * g)) continue;
      if (["move", "sight"].some((type) => CONFIG.Canvas.polygonBackends[type]
        .testCollision(mid(from, mw), mid(c, w), { type, mode: "any" }))) continue;
      return c;
    }
    return null;`);
  if (!spot) { h.expect(false, "no free square beside the dragon"); return; }
  await ctx.call("move-token", { tokenId: foe.id, x: spot.x, y: spot.y, elevation: at.elevation ?? 0 });
  await h.pause(800);

  // The engine's hidden effect (flags["dnd5e-combat"].hidden), read on the live actor of the dragon's token.
  const HIDDEN = `const a = ${h.actorOf(creature)};
    return (a?.effects?.contents ?? []).filter((e) => !e.disabled && e.getFlag("dnd5e-combat", "hidden")).map((e) => e.id);`;
  const hidden = async () => ((await h.script(HIDDEN)) ?? []).length;
  const before = await hidden();
  h.expect(before === 0, "check 1: before the use the dragon is not hidden");

  // One use against the foe; the Stealth check of the Hide action is forced to 20. Two d20s: on a sunlit scene the dragon's own
  // Sunlight Sensitivity (a rule of this pack) gives the check Disadvantage, and a single rigged die left the other to chance.
  await ctx.engine("rigD20", { face: 20, count: 2 });
  // The hidden effect is also counted as it is created: from 0.304.0 a creature whose passive Perception beats the check finds
  // the dragon at once (the scene's own tokens stand close), and the effect is gone before it can be read on the actor.
  await h.script(`globalThis.__veilMade = 0; globalThis.__veilHook = Hooks.on("createActiveEffect", (e) => {
    if (e.getFlag("dnd5e-combat", "hidden")) globalThis.__veilMade += 1; }); return true;`);
  ctx.restore(() => h.script(`Hooks.off("createActiveEffect", globalThis.__veilHook); delete globalThis.__veilHook;
    delete globalThis.__veilMade; return true;`));
  const made = async () => Number(await h.script("return globalThis.__veilMade ?? 0;")) || 0;
  await h.setHp(foe, 60);
  await h.use({ caster: creature, itemId: ITEM, activityId: ACTIVITY, targets: [foe], consume: false, rollDamage: true });
  const now = await h.until(async () => (await hidden()) > 0 || (await made()) > 0, 16);
  h.log(`hidden effects on the dragon: before ${before}, after ${await hidden()}, created during the use ${await made()}`);
  h.expect(now, "check 2: the use also takes the Hide action, and the dragon is hidden");
});
