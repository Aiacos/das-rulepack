// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import(
  "./xmm-monster-blob-of-annihilation-legendary-decay.json", { with: { type: "json" } })).default;
const CREATURE = "Compendium.dnd-monster-manual.actors.Actor.mmBlobOfAnnihila";
// The feature on the placed blob (the id at the end of the input's itemUuid) and its one damage activity.
const ITEM = "mmDecay000000000";
const ACTIVITY = "Seq1WbVdQNorBsTL";
const FOE = "mmBanditCaptain0";
const ENGINE = "/modules/dnd5e-combat/scripts";
const START = 40;
// covers: two foes are aimed at by the legendary damage; the one the blob holds inside it (the engine's own swallow
// effect, placed by the engine's own helper) loses 4 to 24 hit points, the one standing beside the blob loses nothing.
// Without the rule the engine counts neither foe as out of reach (check 1 fails) and both lose hit points (check 2 fails).
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const cast = await h.cast({ creature: CREATURE }, { near: "Lanceur", disposition: -1 });
  const creature = cast?.creature;
  const others = creature ? await h.cast({ inside: FOE, outside: FOE }, { near: "Cible", disposition: 1 }) : null;
  const { inside, outside } = others ?? {};
  if (!creature || !inside || !outside) { h.expect(false, "the creatures could not be placed"); return; }
  await h.pause(1000);

  // The foe left outside stands on a free square touching the blob, with no wall in between (any side).
  const at = await ctx.position(creature);
  const spot = await h.script(`const g = canvas.scene.grid.size;
    const me = canvas.scene.tokens.get(${JSON.stringify(creature.id)});
    const from = { x: ${Number(at.x)}, y: ${Number(at.y)} }; const mw = me.width ?? 1;
    const t = canvas.scene.tokens.get(${JSON.stringify(outside.id)}); const w = t.width ?? 1;
    const rest = canvas.scene.tokens.contents.filter((o) => o.id !== t.id);
    const mid = (p, n) => ({ x: p.x + n * g / 2, y: p.y + n * g / 2 });
    const spots = [];
    for (let dx = -w; dx <= mw; dx++) for (let dy = -w; dy <= mw; dy++) {
      if (dx > -w && dx < mw && dy > -w && dy < mw) continue;
      spots.push({ x: from.x + dx * g, y: from.y + dy * g });
    }
    for (const c of spots) {
      if (rest.some((o) => o._source.x < c.x + w * g && c.x < o._source.x + (o.width ?? 1) * g
        && o._source.y < c.y + w * g && c.y < o._source.y + (o.height ?? 1) * g)) continue;
      if (["move", "sight"].some((type) => CONFIG.Canvas.polygonBackends[type]
        .testCollision(mid(from, mw), mid(c, w), { type, mode: "any" }))) continue;
      return c;
    }
    return null;`);
  if (!spot) { h.expect(false, "no free square beside the blob"); return; }
  await ctx.call("move-token", { tokenId: outside.id, x: spot.x, y: spot.y, elevation: at.elevation ?? 0 });
  await h.pause(800);

  // The other foe is engulfed: the blob's own swallow item and effect, as the engine finds them, placed by the engine.
  const engulfed = await h.script(`const S = await import("${ENGINE}/adapter/monsters/swallow.mjs");
    const E = await import("${ENGINE}/adapter/effects/effects.mjs");
    const blob = canvas.scene.tokens.get(${JSON.stringify(creature.id)});
    const rule = S.swallowItemOf(blob.actor);
    if (!rule) return { error: "no swallow item on the blob" };
    const victim = canvas.scene.tokens.get(${JSON.stringify(inside.id)});
    const placed = await E.placeItemEffect(rule.item, rule.effectId, victim.actor);
    return { identifier: rule.item.identifier ?? rule.item.system?.identifier ?? null, placed: !!placed };`, 15000);
  h.log(`engulfing: ${JSON.stringify(engulfed)}`);
  const held = () => h.script(`const S = await import("${ENGINE}/adapter/monsters/swallow.mjs");
    const v = canvas.scene.tokens.get(${JSON.stringify(inside.id)});
    const o = canvas.scene.tokens.get(${JSON.stringify(outside.id)});
    return { inside: S.swallowerOf(v)?.token?.id ?? null, outside: S.swallowerOf(o)?.token?.id ?? null };`);
  const swallowed = await h.until(async () => (await held())?.inside === creature.id, 12);
  if (!swallowed || engulfed?.identifier !== "engulf") {
    h.expect(false, "the foe could not be engulfed by the blob's own Engulf");
    return;
  }
  await h.pause(1500);

  // 1. The engine's own reading of who the feature can reach: the engulfed foe yes, the foe beside the blob no.
  const reach = await h.script(`const El = await import("${ENGINE}/adapter/engine/eligibility.mjs");
    const blob = canvas.scene.tokens.get(${JSON.stringify(creature.id)});
    const activity = blob.actor.items.get(${JSON.stringify(ITEM)})?.system.activities.get(${JSON.stringify(ACTIVITY)});
    if (!activity) return null;
    return { inside: El.excludedByRule(activity, canvas.scene.tokens.get(${JSON.stringify(inside.id)})),
      outside: El.excludedByRule(activity, canvas.scene.tokens.get(${JSON.stringify(outside.id)})) };`);
  h.log(`out of reach: ${JSON.stringify(reach)}, held: ${JSON.stringify(await held())}`);
  h.expect(reach?.inside === false && reach?.outside === true,
    "check 1: the engine keeps the engulfed foe within the feature's reach and puts the foe outside the blob out of it");

  // 2. The feature is used against both: only the engulfed foe loses hit points (4d6 necrotic: 4 to 24).
  await h.setHp(inside, START);
  await h.setHp(outside, START);
  const hpOf = async (t) => { const v = await h.hp(t); return typeof v === "number" ? v : Number(v?.value); };
  await h.use({ caster: creature, itemId: ITEM, activityId: ACTIVITY, targets: [inside, outside], consume: false, rollDamage: true });
  let lostIn = 0;
  await h.until(async () => (lostIn = START - (await hpOf(inside))) > 0, 12);
  await h.pause(1500);
  lostIn = START - (await hpOf(inside));
  const lostOut = START - (await hpOf(outside));
  h.log(`after the use: engulfed foe lost ${lostIn}, foe outside lost ${lostOut}`);
  h.expect(lostIn >= 4 && lostIn <= 24 && lostOut === 0,
    "check 2: the engulfed foe loses 4 to 24 hit points and the foe outside the blob loses none");
});
