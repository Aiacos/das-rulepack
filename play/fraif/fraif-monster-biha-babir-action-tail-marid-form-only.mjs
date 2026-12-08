// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import(
  "./fraif-monster-biha-babir-action-tail-marid-form-only.json", { with: { type: "json" } })).default;
// The monster is placed from its compendium actor; the feature is its own embedded item (the id at the end of the item uuid
// Compendium.dnd-adventures-faerun.actors.Actor.aifBihaBabir0000.Item.MlwHFUOiTJ3hSPr8), used on the placed actor.
const CREATURE = "Compendium.dnd-adventures-faerun.actors.Actor.aifBihaBabir0000";
const ITEM = "MlwHFUOiTJ3hSPr8";
const ATTACK = "G1mH9HOmCUJ3Z89a";
// A Medium creature the tail knocks down, and a Gargantuan one (the Kraken) it does not.
const SMALLER = "mmBanditCaptain0";
const BIGGER = "mmKraken00000000";

// covers: a hit on a Gargantuan Kraken leaves it standing; a hit on a Medium creature leaves it Prone. Without the rule the
// item's own Prone effect lands on both.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const cast = await h.cast({ creature: CREATURE }, { near: "Lanceur", disposition: -1 });
  const creature = cast?.creature;
  const others = creature ? await h.cast({ smaller: SMALLER, bigger: BIGGER }, { near: "Cible", disposition: 1 }) : null;
  const { smaller, bigger } = others ?? {};
  if (!creature || !smaller || !bigger) { h.expect(false, "the creatures could not be placed"); return; }
  await h.pause(1000);
  // Each target is moved to a free spot touching the creature's footprint (well inside the tail's reach), with no wall
  // between the two centres. Both footprints are read on the scene: the Kraken covers several squares.
  const at = await ctx.position(creature);
  const beside = (token) => h.script(`const g = canvas.scene.grid.size;
    const me = canvas.scene.tokens.get(${JSON.stringify(creature.id)});
    const from = { x: ${Number(at.x)}, y: ${Number(at.y)} }; const mw = me.width ?? 1;
    const t = canvas.scene.tokens.get(${JSON.stringify(token.id)}); const w = t.width ?? 1;
    const rest = canvas.scene.tokens.contents.filter((o) => o.id !== t.id);
    const rect = canvas.scene.dimensions.sceneRect;
    const mid = (p, n) => ({ x: p.x + n * g / 2, y: p.y + n * g / 2 });
    const spots = [];
    for (let dx = -w; dx <= mw; dx++) for (let dy = -w; dy <= mw; dy++) {
      if (dx > -w && dx < mw && dy > -w && dy < mw) continue;
      spots.push({ x: from.x + dx * g, y: from.y + dy * g });
    }
    for (const c of spots) {
      if (c.x < rect.x || c.y < rect.y || c.x + w * g > rect.x + rect.width || c.y + w * g > rect.y + rect.height) continue;
      if (rest.some((o) => o._source.x < c.x + w * g && c.x < o._source.x + (o.width ?? 1) * g
        && o._source.y < c.y + w * g && c.y < o._source.y + (o.height ?? 1) * g)) continue;
      if (["move", "sight"].some((type) => CONFIG.Canvas.polygonBackends[type]
        .testCollision(mid(from, mw), mid(c, w), { type, mode: "any" }))) continue;
      return c;
    }
    return null;`);
  for (const token of [bigger, smaller]) {
    const spot = await beside(token);
    if (!spot) { h.expect(false, "no free spot beside the creature"); return; }
    await ctx.call("move-token", { tokenId: token.id, x: spot.x, y: spot.y, elevation: at.elevation ?? 0 });
    await h.pause(1000);
  }

  // The situation is the one meant: the Kraken is Gargantuan and not immune to Prone, the other target is Medium, and
  // neither starts Prone (otherwise a missing Prone below would prove nothing).
  const traits = (token) => h.script(`const a = ${h.actorOf(token)};
    return { size: a?.system?.traits?.size ?? null, ci: [...(a?.system?.traits?.ci?.value ?? [])] };`);
  const big = await traits(bigger);
  const small = await traits(smaller);
  h.log(`targets: Kraken ${JSON.stringify(big)}, other ${JSON.stringify(small)}`);
  h.expect(big?.size === "grg" && !(big?.ci ?? []).includes("prone") && small?.size === "med"
    && !(await h.hasStatus(bigger, "prone")) && !(await h.hasStatus(smaller, "prone")),
    "check 1: a Gargantuan target that is not immune to Prone and a Medium one, both standing");

  // The Gargantuan Kraken: the tail hits (repeated until it does) and the Prone effect of the item is not placed.
  const struck = await h.useUntil("hit", { caster: creature, itemId: ITEM, activityId: ATTACK, targets: [bigger],
    consume: false }, bigger);
  if (!struck) return;
  await h.pause(2500);
  const bigProne = await h.hasStatus(bigger, "prone");
  h.log(`Kraken after the hit: prone ${bigProne}, hit points ${await h.hp(bigger)}`);
  h.expect(!bigProne, "check 2: a hit on the Gargantuan Kraken leaves it standing");

  // The Medium creature: the same hit leaves it Prone, as the item's own effect says.
  const felled = await h.useUntil("hit", { caster: creature, itemId: ITEM, activityId: ATTACK, targets: [smaller],
    consume: false }, smaller);
  if (!felled) return;
  const down = await h.until(() => h.hasStatus(smaller, "prone"), 12);
  h.log(`Medium creature after the hit: prone ${down}, hit points ${await h.hp(smaller)}`);
  h.expect(down, "check 3: a hit on the Medium creature leaves it Prone");
});
