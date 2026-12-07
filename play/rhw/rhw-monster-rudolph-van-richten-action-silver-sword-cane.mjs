// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./rhw-monster-rudolph-van-richten-action-silver-sword-cane.json", { with: { type: "json" } })).default;
const CREATURE = "Compendium.dnd-ravenloft-horrors-within.actors.Actor.rhwRudolphvanRic";
const ITEM = "3hV1rwvEINA52Z5K";
const ATTACK = "PBvOmQikKZ5nlKQ0";
const FOE = "mmBanditCaptain0";
// covers: a plain (non-critical) hit of the cane places nothing; a critical hit (the critical range widened on the placed
// creature, and the use repeated until a critical comes) places the Poisoned effect with the native long-rest expiry, and
// the foe's long rest removes it. Without the rule every hit poisons and the effect has no expiry, so checks 1, 3 and 4 fail.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const cast = await h.cast({ creature: CREATURE }, { near: "Lanceur", disposition: -1 });
  const creature = cast?.creature;
  const others = creature ? await h.cast({ foe: FOE }, { near: "Cible", disposition: 1 }) : null;
  const foe = others?.foe;
  if (!creature || !foe) { h.expect(false, "the creatures could not be placed"); return; }
  await h.pause(1000);
  // The foe stands within the cane's reach: a free square touching the creature, with no wall in between.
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

  // The enabled Poisoned effects on the foe's live actor, with the expiry written in their source.
  const POISONS = `const a = ${h.actorOf(foe)};
    return (a?.effects?.contents ?? []).filter((e) => !e.disabled && e.statuses?.has("poisoned"))
      .map((e) => ({ id: e.id, expiry: e._source?.duration?.expiry ?? null }));`;
  const poisons = async () => (await h.script(POISONS)) ?? [];
  const use = { caster: creature, itemId: ITEM, activityId: ATTACK, targets: [foe], consume: false };

  // 1. A hit that is not a critical (repeated until one comes): no Poisoned on the foe.
  const plainBefore = new Set((await poisons()).map((p) => p.id));
  const plain = await h.useUntil("hit", use, foe);
  if (!plain) return;
  await h.pause(1500);
  const afterPlain = (await poisons()).filter((p) => !plainBefore.has(p.id));
  h.log(`plain hit: new poisoned effects ${JSON.stringify(afterPlain)}`);
  h.expect(afterPlain.length === 0, "check 1: a hit that is not a critical places no Poisoned");

  // 2. The critical range of the placed creature's cane widened to 2-20 (put back after the run), then the use repeated until
  // a critical comes: the Poisoned effect is placed.
  const WIDEN = (n) => `const a = ${h.actorOf(creature)}; const i = a?.items.get(${JSON.stringify(ITEM)});
    if (!a || !i) return false;
    await a.update({ "flags.dnd5e.weaponCriticalThreshold": ${n} });
    await i.update({ "system.critical.threshold": ${n}, "system.activities.${ATTACK}.attack.critical.threshold": ${n} });
    return true;`;
  ctx.restore(() => h.script(WIDEN("null")).catch(() => null));
  await h.script(WIDEN(2));
  await h.pause(500);
  const critBefore = new Set((await poisons()).map((p) => p.id));
  const crit = await h.useUntil("crit", use, foe);
  if (!crit) return;
  const placed = await h.until(async () => (await poisons()).some((p) => !critBefore.has(p.id)), 12);
  const fresh = (await poisons()).filter((p) => !critBefore.has(p.id));
  h.log(`critical: new poisoned effects ${JSON.stringify(fresh)}`);
  h.expect(placed && fresh.length === 1, "check 2: a critical hit places the Poisoned effect");

  // 3. That effect ends at its bearer's long rest (native dnd5e expiry).
  h.expect(fresh.length === 1 && fresh[0].expiry === "longRest", "check 3: the Poisoned effect expires on a long rest");

  // 4. The foe completes a long rest: the effect is gone.
  const id = fresh[0]?.id ?? null;
  await h.script(`const a = ${h.actorOf(foe)}; await a?.longRest({ dialog: false, chat: false, newDay: true }); return true;`, 15000)
    .catch(() => null);
  const gone = await h.until(async () => !(await poisons()).some((p) => p.id === id), 12);
  h.log(`after the long rest: poisoned effects ${JSON.stringify(await poisons())}`);
  h.expect(!!id && gone, "check 4: the foe's long rest removes the Poisoned effect");
});
