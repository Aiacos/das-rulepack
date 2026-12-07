// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./efa-monster-lyrandar-scion-action-thunderbolt.json", { with: { type: "json" } })).default;
// The monster is placed from its actor; Thunderbolt is its own embedded item (the id at the end of the item uuid
// Compendium.dnd-forge-artificer.actors.Actor.efaLyrandarScion.Item.Rha7Aaoc8aTqUXEX).
const CREATURE = "Compendium.dnd-forge-artificer.actors.Actor.efaLyrandarScion";
const ITEM = "Rha7Aaoc8aTqUXEX";
const ATTACK = "CXNDEjiPE6vfwXGF";
const FOE = "mmBanditCaptain0";
// covers: an ordinary hit of the thunderbolt leaves the foe hearing; a critical hit (the critical range widened on the placed
// creature, the use repeated until a critical comes) deafens it. Without the rule every hit deafens, so check 1 fails.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const cast = await h.cast({ creature: CREATURE }, { near: "Lanceur", disposition: -1 });
  const creature = cast?.creature;
  const others = creature ? await h.cast({ foe: FOE }, { near: "Cible", disposition: 1 }) : null;
  const foe = others?.foe;
  if (!creature || !foe) { h.expect(false, "the creatures could not be placed"); return; }
  await h.pause(1000);
  // The foe stands within melee reach: a free square touching the creature, with no wall in between.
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
      if (c.x < 0 || c.y < 0 || c.x + w * g > canvas.dimensions.width || c.y + w * g > canvas.dimensions.height) continue;
      if (rest.some((o) => o._source.x < c.x + w * g && c.x < o._source.x + (o.width ?? 1) * g
        && o._source.y < c.y + w * g && c.y < o._source.y + (o.height ?? 1) * g)) continue;
      if (["move", "sight"].some((type) => CONFIG.Canvas.polygonBackends[type]
        .testCollision(mid(from, mw), mid(c, w), { type, mode: "any" }))) continue;
      return c;
    }
    return null;`);
  if (!spot) { h.expect(false, "no free square beside the creature"); return; }
  await ctx.call("move-token", { tokenId: foe.id, x: spot.x, y: spot.y, elevation: at.elevation ?? 0 });
  await h.pause(800);

  if (!(await h.combat(creature, foe))) return;

  // The enabled Deafened effects on the foe's live actor.
  const DEAF = `const a = ${h.actorOf(foe)};
    return (a?.effects?.contents ?? []).filter((e) => !e.disabled && e.statuses?.has("deafened")).map((e) => e.id);`;
  const deafs = async () => (await h.script(DEAF)) ?? [];
  const use = { caster: creature, itemId: ITEM, activityId: ATTACK, targets: [foe], consume: false };

  // 1. A hit that is not a critical (repeated until one comes): no Deafened on the foe.
  const plainBefore = new Set(await deafs());
  const plain = await h.useUntil("hit", use, foe);
  if (!plain) return;
  await h.pause(2500);
  const afterPlain = (await deafs()).filter((id) => !plainBefore.has(id));
  h.log(`ordinary hit: new deafened effects ${JSON.stringify(afterPlain)}`);
  h.expect(afterPlain.length === 0, "check 1: a hit that is not a critical places no Deafened");

  // 2. The critical range of the placed creature's attack widened to 2-20 (put back after the run), then the use repeated
  // until a critical comes: the Deafened effect is placed.
  const WIDEN = (n) => `const a = ${h.actorOf(creature)}; const i = a?.items.get(${JSON.stringify(ITEM)});
    if (!a || !i) return false;
    await a.update({ "flags.dnd5e.weaponCriticalThreshold": ${n} });
    await i.update({ "system.critical.threshold": ${n}, "system.activities.${ATTACK}.attack.critical.threshold": ${n} });
    return true;`;
  ctx.restore(() => h.script(WIDEN("null")).catch(() => null));
  await h.script(WIDEN(2));
  await h.pause(500);
  const critBefore = new Set(await deafs());
  const crit = await h.useUntil("crit", use, foe);
  if (!crit) return;
  const placed = await h.until(async () => (await deafs()).some((id) => !critBefore.has(id)), 12);
  h.log(`critical hit: deafened placed ${placed}`);
  h.expect(placed, "check 2: a critical hit places the Deafened effect");
});
