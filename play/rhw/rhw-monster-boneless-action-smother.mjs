// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import(
  "./rhw-monster-boneless-action-smother.json", { with: { type: "json" } })).default;
// The creature placed from its compendium actor (uuid, then id, as the played monster scenarios outside the Monster Manual do);
// the feature is its own embedded item (the id at the end of the item uuid), used on the placed actor.
const CREATURE = ["Compendium.dnd-ravenloft-horrors-within.actors.Actor.rhwBoneless00000", "rhwBoneless00000"];
const ITEM = "91wal1aZ1z9VWcvX";
const ACTIVITY = "wpJZEQ6QzS18fn9Y";
const VICTIM = "mmBanditCaptain0";
const ENGINE = "/modules/dnd5e-combat/scripts";
// covers: the boneless smothers one Medium creature, then a second; the second is held and the first let go, no longer grappled,
// blinded or restrained. A miss is tried again (at most 20 times). Without the rule both stay smothered.

export default handWritten(json, async (h) => {
  const { ctx } = h;
  const cast = await h.cast({ creature: CREATURE }, { near: "Lanceur", disposition: -1 });
  const creature = cast?.creature;
  const one = creature ? (await h.cast({ victim: VICTIM }, { near: "Cible", disposition: 1 }))?.victim : null;
  const two = one ? (await h.cast({ victim: VICTIM }, { near: "Cible", disposition: 1 }))?.victim : null;
  if (!creature || !one || !two) { h.expect(false, "the creatures could not be placed"); return; }
  await h.pause(1000);
  // Two free squares touching the boneless (whatever its size), with no wall in between.
  const at = await ctx.position(creature);
  const spots = await h.script(`const g = canvas.scene.grid.size; const at = { x: ${Number(at.x)}, y: ${Number(at.y)} };
    const me = canvas.scene.tokens.get(${JSON.stringify(creature.id)}); const mw = me.width ?? 1;
    const moving = [${JSON.stringify(one.id)}, ${JSON.stringify(two.id)}];
    const rest = canvas.scene.tokens.contents.filter((t) => !moving.includes(t.id));
    const mid = (p, n) => ({ x: p.x + n * g / 2, y: p.y + n * g / 2 });
    const found = [];
    for (let dx = -1; dx <= mw; dx++) for (let dy = -1; dy <= mw; dy++) {
      if (dx > -1 && dx < mw && dy > -1 && dy < mw) continue;
      const c = { x: at.x + dx * g, y: at.y + dy * g };
      if (c.x < 0 || c.y < 0 || c.x + g > canvas.dimensions.width || c.y + g > canvas.dimensions.height) continue;
      if (rest.some((o) => o._source.x < c.x + g && c.x < o._source.x + (o.width ?? 1) * g
        && o._source.y < c.y + g && c.y < o._source.y + (o.height ?? 1) * g)) continue;
      if (found.some((f) => f.x === c.x && f.y === c.y)) continue;
      if (["move", "sight"].some((type) => CONFIG.Canvas.polygonBackends[type]
        .testCollision(mid(at, mw), mid(c, 1), { type, mode: "any" }))) continue;
      found.push(c);
      if (found.length === 2) return found;
    }
    return null;`);
  if (!spots) { h.expect(false, "no two free squares beside the boneless"); return; }
  for (const [victim, spot] of [[one, spots[0]], [two, spots[1]]]) {
    await ctx.call("move-token", { tokenId: victim.id, x: spot.x, y: spot.y, elevation: at.elevation ?? 0 });
    await h.pause(800);
  }

  // Which creatures the engine holds as grappled by the boneless.
  const held = () => h.script(`const G = await import("${ENGINE}/adapter/attack/grapple.mjs");
    const token = canvas.scene.tokens.get(${JSON.stringify(creature.id)});
    return G.victimsOf(token).map((v) => v.id);`, 15000);
  // The attack is used on a victim until the engine holds it (a miss is tried again).
  const grab = async (victim) => {
    for (let n = 0; n < 20; n++) {
      await h.setHp(victim, 100);
      await h.use({ caster: creature, itemId: ITEM, activityId: ACTIVITY, targets: [victim], consume: false });
      await h.pause(1500);
      if ((await held())?.includes(victim.id)) return true;
    }
    return false;
  };

  const first = await grab(one);
  const heldFirst = await held();
  h.log(`after the first smother: ${JSON.stringify(heldFirst)}`);
  h.expect(first && heldFirst?.length === 1 && heldFirst[0] === one.id && (await h.hasStatus(one, "blinded")),
    "check 1: the first creature is held, and blinded while held");

  const second = await grab(two);
  await h.pause(1500);
  const heldSecond = await held();
  h.log(`after the second smother: ${JSON.stringify(heldSecond)}`);
  h.expect(second && heldSecond?.length === 1 && heldSecond[0] === two.id && (await h.hasStatus(two, "grappled")),
    "check 2: the second creature is now the only one held");
  const gone = !(await h.hasStatus(one, "grappled")) && !(await h.hasStatus(one, "blinded"))
    && !(await h.hasStatus(one, "restrained"));
  h.expect(gone, "check 3: the first creature was let go: no longer grappled, blinded or restrained");
});
