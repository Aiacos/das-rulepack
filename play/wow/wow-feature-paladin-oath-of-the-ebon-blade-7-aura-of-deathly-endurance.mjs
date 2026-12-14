// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import(
  "./wow-feature-paladin-oath-of-the-ebon-blade-7-aura-of-deathly-endurance.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.dnd-world-warcraft.classes.Item.wowpdnAuraDeathl";
// Seven paladin levels for the run: the aura's radius formula (@scale.paladin.aura) then reads 10 feet.
const CLASS = "Compendium.dnd-players-handbook.classes.Item.phbpdnPaladin000";
const ALLY = "mmBerserker00000";
const FOE = "mmBanditCaptain0";
const TYPES = ["cold", "necrotic", "psychic"];

// A free square for `mover` whose Chebyshev distance to `center` is between `min` and `max` squares, inside the scene, with no
// other token on it and (for an adjacent square) no wall between them; null when there is none (as the Springvale scenario).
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

// Fix (wow-fix lot 1, unplayed): a type the creature is already immune to is not asked of its Resistances (dnd5e removes it).
// covers: an ally beside the paladin and the paladin carry the three Resistances, an adjacent foe does not; the ally walked
// out of the aura loses them while the paladin keeps them. Without the rule nobody gains any of the three.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const paladin = await h.caster();
  const side = await h.script(`return canvas.scene.tokens.get(${JSON.stringify(paladin.id)})?.disposition ?? 1;`);
  const friendly = side === -1 ? -1 : 1;
  const cast = await h.cast({ ally: ALLY }, { near: "Lanceur", disposition: friendly });
  const foes = cast?.ally ? await h.cast({ foe: FOE }, { near: "Cible", disposition: -friendly }) : null;
  const ally = cast?.ally ?? null;
  const foe = foes?.foe ?? null;
  if (!ally || !foe) { h.expect(false, "the creatures could not be placed"); return; }

  // The three types each creature resists now, before the feature is lent: the play proves nothing if any is already there.
  const resisted = (token) => h.script(`const dr = ${h.actorOf(token)}?.system.traits.dr.value;
    return ${JSON.stringify(TYPES)}.filter((t) => dr?.has?.(t));`);
  // The three types a creature is IMMUNE to. dnd5e drops from the prepared Resistances every type the creature is immune to
  // (data/actor/templates/traits.mjs, prepareResistImmune: `di` values deleted from `dr.value`): a Resistance the aura grants to
  // such a type never shows. The arena's caster is kept immune to some damage between runs (the first play read it resisting
  // cold and necrotic but not psychic while the ally read all three), so those types are owed by the immunity, not the aura.
  const immune = (token) => h.script(`const di = ${h.actorOf(token)}?.system.traits.di.value;
    return ${JSON.stringify(TYPES)}.filter((t) => di?.has?.(t));`);
  const resistsNone = async (token) => ((await resisted(token)) ?? [null]).length === 0;
  for (const token of [paladin, ally, foe]) {
    if (!(await resistsNone(token))) { h.expect(false, `a creature already resists ${(await resisted(token)).join(", ")}`); return; }
  }
  // What each creature must show once in the aura: every type it is not already immune to. At least one type must be owed by the
  // aura on each, else the check could hold without the rule.
  const owed = new Map();
  for (const token of [paladin, ally]) {
    const im = (await immune(token)) ?? [];
    const need = TYPES.filter((t) => !im.includes(t));
    h.log(`${token === paladin ? "paladin" : "ally"} immune to: ${im.join(",") || "none"}; the aura must show: ${need.join(",")}`);
    if (!need.length) { h.expect(false, "a creature is immune to all three types: the aura cannot be seen on it"); return; }
    owed.set(token.id, need);
  }
  const resistsAll = async (token) => {
    const got = (await resisted(token)) ?? [];
    return (owed.get(token.id) ?? TYPES).every((t) => got.includes(t));
  };

  await ctx.ensureItem(paladin, CLASS, { system: { levels: 7 } });
  await h.give(paladin, ITEM);
  await h.pause(1000);
  const level = await h.script(`return ${h.actorOf(paladin)}?.getRollData()?.scale?.paladin?.aura?.value ?? null;`);

  // The ally and the foe each on a free square next to the paladin (5 feet, inside the 10-foot aura).
  const at = await ctx.position(paladin);
  for (const token of [ally, foe]) {
    const spot = await h.script(SPOT(paladin.id, token.id, 1, 1));
    if (!spot) { h.expect(false, "no free square beside the paladin"); return; }
    await ctx.call("move-token", { tokenId: token.id, x: spot.x, y: spot.y, elevation: at.elevation ?? 0 });
    await h.pause(800);
  }
  if (!(await h.combat(paladin, foe))) return;
  await h.pause(1000);

  const held = await h.until(async () => (await resistsAll(paladin)) && (await resistsAll(ally)), 16);
  h.log(`aura scale ${level}; paladin resists ${(await resisted(paladin)).join(",")}; ally ${(await resisted(ally)).join(",")}`);
  h.expect(held, "check 1: the paladin and the ally beside the paladin resist cold, necrotic and psychic damage (or are immune)");

  await h.pause(1500);
  h.log(`foe beside the paladin resists: ${(await resisted(foe)).join(",") || "none"}`);
  h.expect(await resistsNone(foe), "check 2: the hostile creature beside the paladin gains none of the three");

  // The ally walked 25 to 35 feet away, out of the aura.
  const far = await h.script(SPOT(paladin.id, ally.id, 5, 7));
  if (!far) { h.expect(false, "no free square far from the paladin"); return; }
  await ctx.call("move-token", { tokenId: ally.id, x: far.x, y: far.y, elevation: at.elevation ?? 0 });
  const lost = await h.until(async () => resistsNone(ally), 16);
  h.log(`after the move: ally resists ${(await resisted(ally)).join(",") || "none"}; paladin ${(await resisted(paladin)).join(",")}`);
  h.expect(lost && (await resistsAll(paladin)), "check 3: out of the aura the ally loses the three, the paladin keeps them");
});
