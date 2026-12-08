// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import(
  "./wow-monster-commander-springvale-trait-aura-of-desecration.json", { with: { type: "json" } })).default;
// Springvale placed from his compendium actor (a full uuid: a bare id would be looked up in the Monster Manual); the aura is
// his own embedded item (...Actor.wowCommanderSpHY.Item.ZVDw7Ft27P2JRwf5), held by the engine as an aura.
const CREATURE = "Compendium.dnd-world-warcraft.actors.Actor.wowCommanderSpHY";
const ITEM = "ZVDw7Ft27P2JRwf5";
// A living creature, and an Undead, which the aura spares.
const LIVING = "mmBanditCaptain0";
const UNDEAD = "mmZombie00000000";
// Under the living creature's maximum: hit points set above it are cut at the next damage, and the cut reads as damage.
const HP = 40;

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

// covers: a living creature and an Undead stand beside Springvale in combat: only the living one carries the aura; at the end
// of its own turn there the aura's 1d6 necrotic activity hurts it; once Springvale is Incapacitated the copy is gone. Without
// the rule nothing is copied and no damage comes.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const cast = await h.cast({ creature: CREATURE }, { near: "Lanceur", disposition: -1 });
  const springvale = cast?.creature ?? null;
  const others = springvale ? await h.cast({ living: LIVING, undead: UNDEAD }, { near: "Cible", disposition: 1 }) : null;
  const { living, undead } = others ?? {};
  if (!springvale || !living || !undead) { h.expect(false, "the creatures could not be placed"); return; }
  await h.pause(1000);

  // Both on free squares beside Springvale (well inside 20 feet).
  const at = await ctx.position(springvale);
  for (const token of [living, undead]) {
    const spot = await h.script(SPOT(springvale.id, token.id, 1, 2));
    if (!spot) { h.expect(false, "no free square beside Springvale"); return; }
    await ctx.call("move-token", { tokenId: token.id, x: spot.x, y: spot.y, elevation: at.elevation ?? 0 });
    await h.pause(800);
  }

  // A combat with Springvale first, then the living creature.
  if (!(await h.combat(springvale, living))) return;
  await h.pause(1000);

  const copies = async (token) => (await h.effectsFrom(token, ITEM)).length;
  const held = await h.until(async () => (await copies(living)) === 1, 16);
  await h.pause(1500);
  const spared = await copies(undead);
  h.log(`aura copies: living ${await copies(living)}, undead ${spared}`);
  h.expect(held && spared === 0, "check 1: beside Springvale the living creature carries the aura and the Undead does not");

  // The living creature's turn comes; its hit points set; its turn ends inside the aura.
  if (!(await h.nextTurn())) return;
  await h.pause(800);
  await h.setHp(living, HP);
  await h.pause(800);
  if (!(await h.nextTurn())) return;
  await h.until(async () => (await h.hp(living)) < HP, 16);
  await h.pause(1500);
  const hp = await h.hp(living);
  h.log(`end of the living creature's turn: ${HP} -> ${hp}`);
  h.expect(HP - hp >= 1 && HP - hp <= 6, `check 2: ending its turn in the aura costs the living creature 1d6 (${HP} -> ${hp})`);

  // Springvale Incapacitated: the aura stops, and the copy leaves the living creature.
  await h.status(springvale, "incapacitated");
  const gone = await h.until(async () => (await copies(living)) === 0, 16);
  h.log(`copies once Springvale is Incapacitated: ${await copies(living)}`);
  h.expect(gone, "check 3: with Springvale Incapacitated the living creature no longer carries the aura");
});
