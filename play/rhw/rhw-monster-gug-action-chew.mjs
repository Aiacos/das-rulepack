// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./rhw-monster-gug-action-chew.json", { with: { type: "json" } })).default;
// The gug placed from its compendium actor; the feature is its own embedded item (the id at the end of the item uuid), used on
// the placed actor.
const CREATURE = "Compendium.dnd-ravenloft-horrors-within.actors.Actor.rhwGug0000000000";
const ITEM = "r6g6Z6O7TM7sMgNi";
const SAVE = "KdxZst6o4oazgjAN";
const FOE = "mmBanditCaptain0";
// covers: a foe that fails the save carries the item's Restrained effect, which stays while the gug stands; once the gug is set
// to 0 Hit Points the effect and its Restrained condition are gone. Without the rule nothing removes them.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const cast = await h.cast({ creature: CREATURE }, { near: "Lanceur", disposition: -1 });
  const creature = cast?.creature;
  const others = creature ? await h.cast({ foe: FOE }, { near: "Cible", disposition: 1 }) : null;
  const foe = others?.foe;
  if (!creature || !foe) { h.expect(false, "the creatures could not be placed"); return; }
  await h.pause(1000);
  // The foe stands on a free square touching the gug, inside the scene, with no wall in between.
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
  if (!spot) { h.expect(false, "no free square beside the gug"); return; }
  await ctx.call("move-token", { tokenId: foe.id, x: spot.x, y: spot.y, elevation: at.elevation ?? 0 });
  await h.pause(800);

  const idOf = (e) => e?._id ?? e?.id;
  // The effect the item places carries no origin on the foe (seen on the test world, 0.303.0): it is found as the enabled
  // Restrained effect placed on the foe since this point, which has no other source in this scenario.
  const since = await h.fresh(foe);
  const held = async () => (await since()).filter((e) => !e.disabled && (e.statuses ?? []).includes("restrained"));

  // 1. The save is used until the foe fails it (a save is random: at most 20 tries): the item's Restrained effect is on the foe,
  // and it is still there a few seconds later, while the gug stands.
  const failed = await h.useUntil("failedSave", { caster: creature, itemId: ITEM, activityId: SAVE, targets: [foe], consume: false }, foe);
  if (!failed) return;
  await h.until(async () => (await held()).length > 0, 12);
  await h.pause(2000);
  const placed = await held();
  h.log(`failed save: Restrained effects of the item on the foe: ${JSON.stringify(placed.map((e) => ({ id: idOf(e), name: e.name, statuses: e.statuses })))}`);
  h.expect(placed.length === 1 && (await h.hasStatus(foe, "restrained")), "check 1: the failed save leaves the item's Restrained effect on the foe, and it stays while the gug stands");
  if (!placed.length) return;

  // 2. The gug drops to 0 Hit Points: the effect ends and the foe is no longer Restrained.
  // Through the actor's own update: what answers a drop to 0 listens there.
  await h.hpThroughActor(creature, 0);
  const freed = await h.until(async () => (await held()).length === 0 && !(await h.hasStatus(foe, "restrained")), 16);
  h.log(`gug at 0 HP: Restrained effects of the item left on the foe: ${(await held()).length}`);
  h.expect(freed, "check 2: once the gug is at 0 Hit Points, the item's Restrained effect is gone from the foe");
});
