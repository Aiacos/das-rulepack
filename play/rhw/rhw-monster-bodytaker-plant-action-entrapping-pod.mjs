// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import(
  "./rhw-monster-bodytaker-plant-action-entrapping-pod.json", { with: { type: "json" } })).default;
// The plant is placed from its compendium actor (uuid, then id, as the played monster scenarios outside the Monster Manual do);
// the feature is its own embedded item (the id at the end of the item uuid), used on the placed actor.
const CREATURE = ["Compendium.dnd-ravenloft-horrors-within.actors.Actor.rhwBodytakerPlan", "rhwBodytakerPlan"];
const ITEM = "27YXQMHnCqs0hdlo";
const ACTIVITY = "vcNhhABhnSAeFsLI";
const VICTIM = "mmBanditCaptain0";
// covers: a Medium creature the plant does not hold is left unaffected by the pod; a held one that fails the save is blinded
// and paralyzed; when the plant drops to 0 hit points both conditions end. A success is tried again (at most 20 times).
// Without the rule the free creature would be offered the save, and the trapped one would stay blinded and paralyzed.

export default handWritten(json, async (h) => {
  const { ctx } = h;
  const cast = await h.cast({ creature: CREATURE }, { near: "Lanceur", disposition: -1 });
  const creature = cast?.creature;
  const free = creature ? (await h.cast({ victim: VICTIM }, { near: "Cible", disposition: 1 }))?.victim : null;
  const held = free ? (await h.cast({ victim: VICTIM }, { near: "Cible", disposition: 1 }))?.victim : null;
  if (!creature || !free || !held) { h.expect(false, "the creatures could not be placed"); return; }
  await h.pause(1000);
  // Two free squares touching the plant (whatever its size), with no wall in between.
  const at = await ctx.position(creature);
  const spots = await h.script(`const g = canvas.scene.grid.size; const at = { x: ${Number(at.x)}, y: ${Number(at.y)} };
    const me = canvas.scene.tokens.get(${JSON.stringify(creature.id)}); const mw = me.width ?? 1;
    const moving = [${JSON.stringify(free.id)}, ${JSON.stringify(held.id)}];
    const rest = canvas.scene.tokens.contents.filter((t) => !moving.includes(t.id));
    const rect = canvas.scene.dimensions.sceneRect;
    const mid = (p, n) => ({ x: p.x + n * g / 2, y: p.y + n * g / 2 });
    const found = [];
    for (let dx = -1; dx <= mw; dx++) for (let dy = -1; dy <= mw; dy++) {
      if (dx > -1 && dx < mw && dy > -1 && dy < mw) continue;
      const c = { x: at.x + dx * g, y: at.y + dy * g };
      if (c.x < rect.x || c.y < rect.y || c.x + g > rect.x + rect.width || c.y + g > rect.y + rect.height) continue;
      if (rest.some((o) => o._source.x < c.x + g && c.x < o._source.x + (o.width ?? 1) * g
        && o._source.y < c.y + g && c.y < o._source.y + (o.height ?? 1) * g)) continue;
      if (found.some((f) => f.x === c.x && f.y === c.y)) continue;
      if (["move", "sight"].some((type) => CONFIG.Canvas.polygonBackends[type]
        .testCollision(mid(at, mw), mid(c, 1), { type, mode: "any" }))) continue;
      found.push(c);
      if (found.length === 2) return found;
    }
    return null;`);
  if (!spots) { h.expect(false, "no two free squares beside the plant"); return; }
  for (const [victim, spot] of [[free, spots[0]], [held, spots[1]]]) {
    await ctx.call("move-token", { tokenId: victim.id, x: spot.x, y: spot.y, elevation: at.elevation ?? 0 });
    await h.pause(800);
  }

  // The creature not held by the plant: the pod leaves it unaffected (no save, no condition).
  await h.setHp(free, 100);
  const no = await h.use({ caster: creature, itemId: ITEM, activityId: ACTIVITY, targets: [free], consume: false });
  await h.pause(2500);
  const spared = no.of(free);
  const blindFree = await h.hasStatus(free, "blinded");
  h.log(`free target: unaffected ${JSON.stringify(spared?.unaffected ?? null)}, save ${JSON.stringify(spared?.save ?? null)},`
    + ` blinded ${blindFree}`);
  h.expect(!!spared?.unaffected && !blindFree, "check 1: a creature the plant does not grapple is left unaffected by the pod");

  // The other creature is grappled by the plant: a Grappled effect whose origin is an activity of the plant (the engine reads
  // the grappler from that origin, adapter/attack/grapple.mjs grapplerOf), another of its items when it has one.
  const grappled = await h.script(`const plant = ${h.actorOf(creature)}; const victim = ${h.actorOf(held)};
    const other = plant.items.find((i) => i.id !== ${JSON.stringify(ITEM)} && i.system.activities?.size)
      ?? plant.items.get(${JSON.stringify(ITEM)});
    const activity = other.system.activities.contents[0];
    await victim.createEmbeddedDocuments("ActiveEffect", [{ name: "Grappled", img: "icons/svg/net.svg",
      statuses: ["grappled"], origin: activity.uuid }]);
    return victim.statuses.has("grappled");`);
  if (!grappled) { h.expect(false, "the second creature could not be grappled by the plant"); return; }
  const yes = await h.useUntil("failedSave", { caster: creature, itemId: ITEM, activityId: ACTIVITY, targets: [held],
    consume: false }, held);
  await h.pause(2500);
  const trapped = !!yes && (await h.hasStatus(held, "blinded")) && (await h.hasStatus(held, "paralyzed"));
  h.log(`held target: blinded and paralyzed ${trapped}`);
  h.expect(trapped, "check 2: a grappled creature that fails the save is blinded and paralyzed");

  // The plant drops to 0 hit points (through the actor, as damage would): the pod's conditions end on the trapped creature.
  await h.hpThroughActor(creature, 0);
  const ended = await h.until(async () => !(await h.hasStatus(held, "blinded")) && !(await h.hasStatus(held, "paralyzed")), 20);
  h.log(`after the plant drops: conditions ended ${ended}`);
  h.expect(ended, "check 3: when the plant drops to 0 hit points the trapped creature is no longer blinded or paralyzed");
});
