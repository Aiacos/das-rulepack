// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./efa-monster-cannith-artificer-action-battering-mace.json", { with: { type: "json" } })).default;
// The monster placed from its compendium actor; its feature is its own embedded item
// (Compendium.dnd-forge-artificer.actors.Actor.efaCannithArtifi.Item.jr6TkHSsoKgb5G31).
const CREATURE = ["Compendium.dnd-forge-artificer.actors.Actor.efaCannithArtifi", "efaCannithArtifi"];
const ITEM = "jr6TkHSsoKgb5G31";
const ATTACK = "Fwf6GwweTXbeoujI";
// A Medium foe the Prone rider may take, and a Huge one it may not.
const SMALL = "mmBanditCaptain0";
const BIG = "mmGiantApe000000";

// covers: a hit on a Medium foe leaves it Prone, while a hit on a Huge foe deals the damage and leaves it standing.
// Without the rule the item's data lays Prone on the Huge foe as well, so check 2 fails.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const cast = await h.cast({ creature: CREATURE }, { near: "Lanceur", disposition: -1 });
  const creature = cast?.creature;
  const others = creature ? await h.cast({ small: SMALL, big: BIG }, { near: "Cible", disposition: 1 }) : null;
  const { small, big } = others ?? {};
  if (!creature || !small || !big) { h.expect(false, "the creatures could not be placed"); return; }
  await h.pause(1000);

  // Each foe stands within the mace's reach: a free area touching the creature, on any side, with no wall in between.
  const at = await ctx.position(creature);
  const beside = (foe) => h.script(`const g = canvas.scene.grid.size;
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
  for (const foe of [small, big]) {
    const spot = await beside(foe);
    if (!spot) { h.expect(false, "no free square beside the creature"); return; }
    await ctx.call("move-token", { tokenId: foe.id, x: spot.x, y: spot.y, elevation: at.elevation ?? 0 });
    await h.pause(800);
  }
  h.log(`standing at the start: medium prone ${await h.hasStatus(small, "prone")}, huge prone ${await h.hasStatus(big, "prone")}`);

  const use = (foe) => ({ caster: creature, itemId: ITEM, activityId: ATTACK, targets: [foe], consume: false });

  // 1. The mace hits the Medium foe (repeated until a plain hit comes): it is knocked Prone.
  const one = await h.useUntil("hit", use(small), small);
  if (!one) return;
  const down = await h.until(() => h.hasStatus(small, "prone"), 8);
  h.log(`medium foe after a hit: prone ${down}, hit points ${await h.hp(small)}`);
  h.expect(down, "check 1: a Medium creature hit by the mace is Prone");

  // 2. The mace hits the Huge foe: it takes the damage but stays on its feet.
  const two = await h.useUntil("hit", use(big), big);
  if (!two) return;
  const fell = await h.until(() => h.hasStatus(big, "prone"), 8);
  h.log(`huge foe after a hit: prone ${fell}, hit points ${await h.hp(big)}`);
  h.expect(!fell, "check 2: a Huge creature hit by the mace is not Prone");
});
