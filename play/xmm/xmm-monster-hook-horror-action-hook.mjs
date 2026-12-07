// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./xmm-monster-hook-horror-action-hook.json", { with: { type: "json" } })).default;
// The monster is placed from its actor (Compendium.dnd-monster-manual.actors.Actor.mmHookHorror0000), its own feature used
// (Compendium.dnd-monster-manual.actors.Actor.mmHookHorror0000.Item.mmHook0000000000).
const CREATURE = "Compendium.dnd-monster-manual.actors.Actor.mmHookHorror0000";
const ITEM = "mmHook0000000000";
const ATTACK = "HP0PRe5sNXTOzaD1";
const FOE = "mmBanditCaptain0";
// covers: a Medium foe standing beside the hook horror is hit by the hook and ends up farther from it. The item's data moves
// nobody: without the rule the foe stays on its square. The hit is repeated until it lands (useUntil).
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const cast = await h.cast({ creature: CREATURE }, { near: "Lanceur", disposition: -1 });
  const creature = cast?.creature;
  const others = creature ? await h.cast({ foe: FOE }, { near: "Cible", disposition: 1 }) : null;
  const foe = others?.foe;
  if (!creature || !foe) { h.expect(false, "the creatures could not be placed"); return; }
  await h.pause(1000);
  // The foe stands on a free square touching the (Large) hook horror, with every square around it that is not the horror's
  // free of tokens and walls too, so that a push of one square away from the horror has room whatever line it takes.
  const at = await ctx.position(creature);
  const spot = await h.script(`const g = canvas.scene.grid.size;
    const me = canvas.scene.tokens.get(${JSON.stringify(creature.id)});
    const from = { x: ${Number(at.x)}, y: ${Number(at.y)} }; const mw = me.width ?? 1;
    const t = canvas.scene.tokens.get(${JSON.stringify(foe.id)}); const w = t.width ?? 1;
    const rest = canvas.scene.tokens.contents.filter((o) => o.id !== t.id);
    const mid = (p, n) => ({ x: p.x + n * g / 2, y: p.y + n * g / 2 });
    const inMe = (p) => p.x >= from.x && p.x < from.x + mw * g && p.y >= from.y && p.y < from.y + mw * g;
    const taken = (c) => rest.some((o) => o._source.x < c.x + w * g && c.x < o._source.x + (o.width ?? 1) * g
      && o._source.y < c.y + w * g && c.y < o._source.y + (o.height ?? 1) * g);
    const walled = (a, b) => ["move", "sight"].some((type) => CONFIG.Canvas.polygonBackends[type]
      .testCollision(mid(a, w), mid(b, w), { type, mode: "any" }));
    const W = canvas.dimensions.sceneRect;
    for (let dx = -w; dx <= mw; dx++) for (let dy = -w; dy <= mw; dy++) {
      if (dx > -w && dx < mw && dy > -w && dy < mw) continue;
      const c = { x: from.x + dx * g, y: from.y + dy * g };
      if (taken(c) || walled({ x: from.x + (mw - 1) * g / 2, y: from.y + (mw - 1) * g / 2 }, c)) continue;
      let room = true;
      for (let ex = -1; ex <= 1 && room; ex++) for (let ey = -1; ey <= 1 && room; ey++) {
        const n = { x: c.x + ex * g, y: c.y + ey * g };
        if (inMe(n) || (ex === 0 && ey === 0)) continue;
        if (n.x < W.x || n.y < W.y || n.x + w * g > W.x + W.width || n.y + w * g > W.y + W.height) room = false;
        else if (taken(n) || walled(c, n)) room = false;
      }
      if (room) return c;
    }
    return null;`);
  if (!spot) { h.expect(false, "no free square beside the hook horror with room behind it"); return; }
  await ctx.call("move-token", { tokenId: foe.id, x: spot.x, y: spot.y, elevation: at.elevation ?? 0 });
  await h.pause(1000);

  // The distance between the two tokens' centres, in grid squares, read on the scene.
  const GAP = `const g = canvas.scene.grid.size;
    const a = canvas.scene.tokens.get(${JSON.stringify(creature.id)}); const b = canvas.scene.tokens.get(${JSON.stringify(foe.id)});
    const c = (t) => ({ x: t._source.x + (t.width ?? 1) * g / 2, y: t._source.y + (t.height ?? 1) * g / 2 });
    const p = c(a); const q = c(b);
    return { gap: Math.hypot(q.x - p.x, q.y - p.y) / g, x: b._source.x, y: b._source.y };`;
  const before = await h.script(GAP);
  h.log(`before: ${JSON.stringify(before)}`);

  const done = await h.useUntil("hit", { caster: creature, itemId: ITEM, activityId: ATTACK, targets: [foe], consume: false }, foe);
  if (!done) return;
  let after = null;
  const moved = await h.until(async () => {
    after = await h.script(GAP);
    return !!after && (after.x !== before?.x || after.y !== before?.y);
  }, 12);
  h.log(`after the hit: ${JSON.stringify(after)}`);
  h.expect(moved && Number(after?.gap) - Number(before?.gap) >= 0.5,
    "check 1: a hook that hits a Medium foe moves it one square farther from the hook horror");
});
