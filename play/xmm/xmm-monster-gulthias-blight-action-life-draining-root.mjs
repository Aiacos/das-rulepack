// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./xmm-monster-gulthias-blight-action-life-draining-root.json", { with: { type: "json" } })).default;
// The monster is placed from its actor (Compendium.dnd-monster-manual.actors.Actor.mmGulthiasBlight), its own feature used
// (Compendium.dnd-monster-manual.actors.Actor.mmGulthiasBlight.Item.mmLifedrainingRo).
const CREATURE = "mmGulthiasBlight";
const ITEM = "mmLifedrainingRo";
const ACTIVITY = "3wTX71UEAiIZ5cr4";
// A Medium creature the roots can take, and a Gargantuan one (the Kraken) they cannot.
const ALLOWED = "mmBanditCaptain0";
const REFUSED = "mmKraken00000000";

export default handWritten(json, async (h) => {
  const { ctx } = h;
  const cast = await h.cast({ creature: CREATURE }, { near: "Lanceur", disposition: -1 });
  const creature = cast?.creature;
  const others = creature ? await h.cast({ allowed: ALLOWED, refused: REFUSED }, { near: "Cible", disposition: -1 }) : null;
  const { allowed, refused } = others ?? {};
  if (!creature || !allowed || !refused) { h.expect(false, "the creatures could not be placed"); return; }
  await h.pause(1000);
  // Each target is moved to a free spot touching the creature's footprint (well inside the 30-foot range), with no wall
  // between the two centres. Both footprints are read on the scene: the creature and the Kraken cover several squares.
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
  for (const token of [refused, allowed]) {
    const spot = await beside(token);
    if (!spot) { h.expect(false, "no free spot beside the creature"); return; }
    await ctx.call("move-token", { tokenId: token.id, x: spot.x, y: spot.y, elevation: at.elevation ?? 0 });
    await h.pause(1000);
  }

  // The Gargantuan creature: the use leaves it unaffected — no save, no damage, no grapple.
  await h.setHp(refused, 200);
  const no = await h.use({ caster: creature, itemId: ITEM, activityId: ACTIVITY, targets: [refused], consume: false });
  await h.pause(2500);
  const spared = no.of(refused);
  const grabbed = await h.hasStatus(refused, "grappled");
  const hp = await h.hp(refused);
  h.log(`refused target: unaffected ${JSON.stringify(spared?.unaffected ?? null)}, save ${JSON.stringify(spared?.save ?? null)},`
    + ` grappled ${grabbed}, hit points ${hp}`);
  h.expect(!!spared?.unaffected, "check 1: a Gargantuan creature is left unaffected by the roots");
  h.expect(!grabbed && hp === 200, "check 2: the Gargantuan creature is neither grappled nor damaged");

  // The Medium creature: on a failed save it is grappled and restrained, as the item's own data says.
  const yes = await h.useUntil("failedSave", { caster: creature, itemId: ITEM, activityId: ACTIVITY, targets: [allowed],
    consume: false }, allowed);
  await h.pause(2500);
  const held = !!yes && (await h.hasStatus(allowed, "grappled")) && (await h.hasStatus(allowed, "restrained"));
  h.log(`allowed target: hit points ${await h.hp(allowed)}, grappled and restrained ${held}`);
  h.expect(held, "check 3: a Medium creature that fails the save is grappled and restrained");
});
