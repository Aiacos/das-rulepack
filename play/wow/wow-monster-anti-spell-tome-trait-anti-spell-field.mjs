// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./wow-monster-anti-spell-tome-trait-anti-spell-field.json", { with: { type: "json" } })).default;
// The tome placed from its compendium actor; the field is its own embedded item (the id at the end of the item uuid
// Compendium.dnd-world-warcraft.actors.Actor.wowAntiSpellToqB.Item.qRyA2yv4fN3DmGUy), held by the engine as an aura.
const CREATURE = "Compendium.dnd-world-warcraft.actors.Actor.wowAntiSpellToqB";
const ITEM = "qRyA2yv4fN3DmGUy";
// A cantrip cast with an action (Mind Sliver), lent to the arena's caster.
const SPELL = "Compendium.dnd-players-handbook.spells.Item.phbsplMindSliver";
const CAST = "pIHrgeAoBDsA7vv8";

// A free square for `mover` whose Chebyshev distance to `center` is between `min` and `max` squares, inside the scene, with no
// other token on it and (for an adjacent square) no wall between them; null when there is none.
const SPOT = (center, mover, min, max) => `const g = canvas.scene.grid.size;
  const me = canvas.scene.tokens.get(${JSON.stringify(center)}); const t = canvas.scene.tokens.get(${JSON.stringify(mover)});
  if (!me || !t) return null;
  const w = Math.max(1, Math.ceil(t.width ?? 1)); const mw = Math.max(1, Math.ceil(me.width ?? 1));
  const from = { x: me._source.x, y: me._source.y };
  const rest = canvas.scene.tokens.contents.filter((o) => o.id !== t.id);
  const mid = (p, n) => ({ x: p.x + n * g / 2, y: p.y + n * g / 2 });
  for (let r = ${Number(min)}; r <= ${Number(max)}; r++) {
    for (let dx = -r - w + 1; dx <= r + mw - 1; dx++) for (let dy = -r - w + 1; dy <= r + mw - 1; dy++) {
      const ring = Math.max(dx < 0 ? -dx - w + 1 : dx - mw + 1, dy < 0 ? -dy - w + 1 : dy - mw + 1);
      if (ring !== r) continue;
      const c = { x: from.x + dx * g, y: from.y + dy * g };
      if (c.x < 0 || c.y < 0 || c.x + w * g > canvas.dimensions.width || c.y + w * g > canvas.dimensions.height) continue;
      if (rest.some((o) => o._source.x < c.x + w * g && c.x < o._source.x + (o.width ?? 1) * g
        && o._source.y < c.y + w * g && c.y < o._source.y + (o.height ?? 1) * g)) continue;
      if (r === 1 && ["move", "sight"].some((type) => CONFIG.Canvas.polygonBackends[type]
        .testCollision(mid(from, mw), mid(c, w), { type, mode: "any" }))) continue;
      return c;
    }
  }
  return null;`;

// covers: a hostile tome is placed beside the caster: the caster carries the field's mark and its spell meets the engine's
// no-spells warning; the tome moved 30 feet or more away, the mark is gone. Without the rule no mark and no warning come.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const caster = await h.caster();
  const cast = await h.cast({ creature: CREATURE }, { near: "Lanceur", disposition: -1 });
  const tome = cast?.creature;
  if (!caster || !tome) { h.expect(false, "the creatures could not be placed"); return; }
  const spellId = await h.give(caster, SPELL, { spell: true });
  await h.pause(1000);

  // The tome on a free square touching the caster (well inside 10 feet).
  const at = await ctx.position(caster);
  const near = await h.script(SPOT(caster.id, tome.id, 1, 1));
  if (!near) { h.expect(false, "no free square beside the caster"); return; }
  await ctx.call("move-token", { tokenId: tome.id, x: near.x, y: near.y, elevation: at.elevation ?? 0 });
  await h.pause(1000);

  // A combat with the caster's turn first: auras are held whatever the world's "in combat only" setting.
  if (!(await h.combat(caster, tome))) return;
  await h.pause(1000);

  const marks = async () => (await h.effectsFrom(caster, ITEM)).length;
  const marked = await h.until(async () => (await marks()) === 1, 16);
  h.log(`field marks on the caster beside the tome: ${await marks()}`);
  h.expect(marked, "check 1: beside the hostile tome the caster carries one copy of the field");

  // Cast as a player would, at the tome: the engine's "use anyway?" window for the no-spells issue comes, and is closed.
  await h.script(`canvas.tokens.setTargets([${JSON.stringify(tome.id)}]); return true;`);
  await h.playerUse({ caster, itemId: spellId, activityId: CAST });
  const warned = await h.warned("noSpells");
  await h.script(`for (const app of [...foundry.applications.instances.values()]) {
      if (app.rendered && app.options?.classes?.includes("dnd5e-combat-legality")) await app.close(); }
    canvas.tokens.setTargets([]); return true;`);
  h.log(`spell inside the field: warned ${warned}`);
  h.expect(warned, "check 2: inside the field the caster's spell is stopped by the no-spells warning");

  // The tome moved six squares or more away (30 feet and beyond): the copy leaves the caster.
  const far = await h.script(SPOT(caster.id, tome.id, 6, 12));
  if (!far) { h.expect(false, "no free square far from the caster"); return; }
  await ctx.call("move-token", { tokenId: tome.id, x: far.x, y: far.y, elevation: at.elevation ?? 0 });
  const gone = await h.until(async () => (await marks()) === 0, 16);
  h.log(`field marks once the tome is away: ${await marks()}`);
  h.expect(marked && gone, "check 3: with the tome out of range the caster no longer carries the field");
});
