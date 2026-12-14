// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import(
  "./xmm-monster-water-elemental-action-whelm.json", { with: { type: "json" } })).default;
// The elemental placed from its compendium actor (its id, as the played monster scenarios do); the feature is its own
// embedded item (the id at the end of the item uuid), used on the placed actor.
const CREATURE = "mmWaterElemental";
const ITEM = "mmWhelm000000000";
const ACTIVITY = "TQchFj2VXXJgU7Lq";
const VICTIM = "mmBanditCaptain0";
const ENGINE = "/modules/dnd5e-combat/scripts";
// covers: a Medium creature beside the elemental fails the save and is held; a friend standing next to it is offered the
// Strength (Athletics) DC 14 pull, and on a success the hold ends. The check is random: it is tried again (at most 20 times).
// Without the rule nobody else is offered anything, and the held creature stays grappled and restrained.

export default handWritten(json, async (h) => {
  const { ctx } = h;
  const cast = await h.cast({ creature: CREATURE }, { near: "Lanceur", disposition: -1 });
  const creature = cast?.creature;
  const victim = creature ? (await h.cast({ victim: VICTIM }, { near: "Cible", disposition: 1 }))?.victim : null;
  const friend = victim ? (await h.cast({ friend: VICTIM }, { near: "Cible", disposition: 1 }))?.friend : null;
  if (!creature || !victim || !friend) { h.expect(false, "the creatures could not be placed"); return; }
  await h.pause(1000);

  // A free square touching `of` (whatever its size), with no wall in between; `moving` is left out of the occupied squares.
  const beside = (of, moving) => h.script(`const g = canvas.scene.grid.size;
    const me = canvas.scene.tokens.get(${JSON.stringify(of.id)}); const mw = me.width ?? 1;
    const at = { x: me._source.x, y: me._source.y };
    const rest = canvas.scene.tokens.contents.filter((t) => t.id !== ${JSON.stringify(moving.id)});
    const mid = (p, n) => ({ x: p.x + n * g / 2, y: p.y + n * g / 2 });
    for (let dx = -1; dx <= mw; dx++) for (let dy = -1; dy <= mw; dy++) {
      if (dx > -1 && dx < mw && dy > -1 && dy < mw) continue;
      const c = { x: at.x + dx * g, y: at.y + dy * g };
      if (c.x < 0 || c.y < 0 || c.x + g > canvas.dimensions.width || c.y + g > canvas.dimensions.height) continue;
      if (rest.some((o) => o._source.x < c.x + g && c.x < o._source.x + (o.width ?? 1) * g
        && o._source.y < c.y + g && c.y < o._source.y + (o.height ?? 1) * g)) continue;
      if (["move", "sight"].some((type) => CONFIG.Canvas.polygonBackends[type]
        .testCollision(mid(at, mw), mid(c, 1), { type, mode: "any" }))) continue;
      return c;
    }
    return null;`);
  const at = await ctx.position(creature);
  for (const [token, of] of [[victim, creature], [friend, victim]]) {
    const spot = await beside(of, token);
    if (!spot) { h.expect(false, "no free square for the placement"); return; }
    await ctx.call("move-token", { tokenId: token.id, x: spot.x, y: spot.y, elevation: at.elevation ?? 0 });
    await h.pause(800);
  }

  // The save is random: the use is repeated until the victim fails it (the zone laid over the victim's own square).
  const area = { shape: "rectangle", ...(await ctx.box(victim)) };
  const done = await h.useUntil("failedSave", { caster: creature, itemId: ITEM, activityId: ACTIVITY, targets: [victim],
    consume: false, area }, victim);
  if (!done) return;
  const held = await h.until(async () => (await h.hasStatus(victim, "grappled")) && (await h.hasStatus(victim, "restrained")), 8);
  h.expect(held, "check 1: the victim that failed the save is grappled and restrained");

  // What another creature may end on the victim by an action, as the engine reads it.
  const offered = await h.script(`const A = await import("${ENGINE}/runtime/effects/action-end.mjs");
    const target = canvas.scene.tokens.get(${JSON.stringify(victim.id)});
    return A.endingsOn(target).map((e) => ({ item: e.item?.id ?? null, statuses: [...(e.effect?.statuses ?? [])], check: e.check }));`,
  15000);
  h.log(`offered to another creature: ${JSON.stringify(offered)}`);
  const pull = (offered ?? []).find((e) => e.item === ITEM && e.statuses.includes("grappled"));
  h.expect(!!pull && pull.check?.skill === "ath" && pull.check?.ability === "str" && Number(pull.check?.dc) === 14,
    "check 2: another creature is offered the Strength (Athletics) DC 14 pull against the hold");

  // The friend takes the action until its check succeeds (out of combat: no action budget to spend).
  let freed = false;
  for (let n = 0; n < 20 && pull && !freed; n++) {
    freed = (await h.script(`const A = await import("${ENGINE}/runtime/effects/action-end.mjs");
      const token = canvas.scene.tokens.get(${JSON.stringify(friend.id)});
      const target = canvas.scene.tokens.get(${JSON.stringify(victim.id)});
      const ending = A.endingsOn(target).find((e) => e.item?.id === ${JSON.stringify(ITEM)});
      return ending ? await A.endFor(token, target, ending) : false;`, 20000)) === true;
    await h.pause(1000);
  }
  const free = freed && !(await h.hasStatus(victim, "grappled")) && !(await h.hasStatus(victim, "restrained"));
  h.expect(free, "check 3: the friend's successful pull ends the hold: neither grappled nor restrained");
});
