// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import(
  "./xmm-monster-invisible-stalker-action-vortex.json", { with: { type: "json" } })).default;
// The stalker placed from its compendium actor (actorUuid); the feature is its own embedded item (the id at the end of the
// item uuid), used on the placed actor.
const CREATURE = "Compendium.dnd-monster-manual.actors.Actor.mmInvisibleStalk";
const ITEM = "mmVortex00000000";
const SAVE = "cZy0VYbCVY8aRB4z";
const VICTIM = "mmBanditCaptain0";
// A spell with a Verbal component, lent to the victim to ask the engine whether it may still cast it.
const FIRE_BOLT = "Compendium.dnd-players-handbook.spells.Item.phbsplFireBolt00";
const ENGINE = "/modules/dnd5e-combat/scripts";
// covers: before the vortex the victim may cast a verbal spell; once it fails the save it is held by the stalker and the
// engine refuses it that spell (the rule's Silenced status rides the Grappled effect); at its own turn start nothing hits it,
// and at the stalker's next turn start it takes 2 to 12 thunder damage. A save that succeeds is tried again (useUntil).
// Without the rule the victim keeps its verbal spells and loses no hit points at the stalker's turn start.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const cast = await h.cast({ creature: CREATURE }, { near: "Lanceur", disposition: -1 });
  const creature = cast?.creature;
  const victim = creature ? (await h.cast({ victim: VICTIM }, { near: "Cible", disposition: 1 }))?.victim : null;
  if (!creature || !victim) { h.expect(false, "the creatures could not be placed"); return; }
  await h.pause(1000);
  // A free square touching the stalker (whatever side), with no wall in between.
  const at = await ctx.position(creature);
  const spot = await h.script(`const g = canvas.scene.grid.size; const at = { x: ${Number(at.x)}, y: ${Number(at.y)} };
    const me = canvas.scene.tokens.get(${JSON.stringify(creature.id)}); const mw = me.width ?? 1;
    const rest = canvas.scene.tokens.contents.filter((t) => t.id !== ${JSON.stringify(victim.id)});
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
  if (!spot) { h.expect(false, "no free square beside the stalker"); return; }
  await ctx.call("move-token", { tokenId: victim.id, x: spot.x, y: spot.y, elevation: at.elevation ?? 0 });
  await h.pause(800);

  const spellId = await h.give(victim, FIRE_BOLT, { spell: true });
  // The engine's own verdict on a verbal spell of the victim (adapter/conditions.mjs verbalBlockOf): null when it may cast it.
  const blocked = () => h.script(`const C = await import("${ENGINE}/adapter/effects/conditions.mjs");
    const item = ${h.actorOf(victim)}?.items.get(${JSON.stringify(spellId)});
    const activity = item?.system.activities.contents[0];
    return activity ? (C.verbalBlockOf(activity) ?? "free") : "no spell";`, 15000);
  // Which creatures the engine holds as grappled by the stalker.
  const held = () => h.script(`const G = await import("${ENGINE}/adapter/attack/grapple.mjs");
    const token = canvas.scene.tokens.get(${JSON.stringify(creature.id)});
    return G.victimsOf(token).map((v) => v.id);`, 15000);
  const hpOf = async () => { const v = await h.hp(victim); return typeof v === "number" ? v : Number(v?.value); };

  // 1. Before the vortex the victim may cast its verbal spell.
  const before = await blocked();
  h.log(`before: verbal spell ${before}`);
  h.expect(before === "free", "check 1: before the vortex the victim may cast a spell with a Verbal component");

  if (!(await h.combat(creature, victim))) return;

  // 2. On the stalker's turn the vortex is used until the victim fails the save; it is then held, and Silenced by the rule.
  const done = await h.useUntil("failedSave", { caster: creature, itemId: ITEM, activityId: SAVE, targets: [victim], consume: false },
    victim);
  if (!done) return;
  await h.until(async () => (await held())?.includes(victim.id), 12);
  const after = await blocked();
  h.log(`failed save: held ${JSON.stringify(await held())}, grappled ${await h.hasStatus(victim, "grappled")},`
    + ` silenced ${await h.hasStatus(victim, "silenced")}, verbal spell ${after}`);
  h.expect((await held())?.includes(victim.id) && (await h.hasStatus(victim, "grappled")) && after === "silenced",
    "check 2: the held victim may no longer cast a spell with a Verbal component");

  // 3. The victim's own turn start leaves it whole; the stalker's next turn start deals the 2d6 thunder.
  // 40: under the victim's maximum (hit points set above it are cut at the next damage, and the cut reads as damage).
  await h.setHp(victim, 40);
  await h.nextTurn();
  await h.pause(2500);
  const ownTurn = await hpOf();
  await h.nextTurn();
  await h.until(async () => (await hpOf()) < ownTurn, 12);
  const stalkerTurn = await hpOf();
  const lost = ownTurn - stalkerTurn;
  h.log(`hit points: ${ownTurn} at the victim's turn start, ${stalkerTurn} at the stalker's (lost ${lost})`);
  h.expect(ownTurn === 40 && lost >= 2 && lost <= 12,
    "check 3: the held victim takes 2 to 12 damage at the stalker's turn start, none at its own");
});
