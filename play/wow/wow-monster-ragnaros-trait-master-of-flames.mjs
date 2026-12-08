// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./wow-monster-ragnaros-trait-master-of-flames.json", { with: { type: "json" } })).default;
// The monster is placed from its actor (Compendium.dnd-world-warcraft.actors.Actor.wowRagnarosjY03L); the rule's feature is the
// passive trait on that actor (Compendium.dnd-world-warcraft.actors.Actor.wowRagnarosjY03L.Item.R20IM40W2viZ3oRo), and the fire
// damage is dealt by one of the actor's own named actions (Magma Blast, item 9ImNQ98XD80yhgZt, its save activity).
const CREATURE = "Compendium.dnd-world-warcraft.actors.Actor.wowRagnarosjY03L";
const TRAIT = "R20IM40W2viZ3oRo";
const BLAST = "9ImNQ98XD80yhgZt";
const SAVE = "fUZ7oL4jpKYZecGN";
const FOE = "mmBanditCaptain0";
// covers: a foe given fire resistance fails the save against the blast and loses every point of damage rolled. Without the
// rule dnd5e halves the fire damage for the resistance, so the hit points lost would be less than the roll. The failed save
// is repeated until it comes (useUntil); the sphere is laid over the foe's own squares, as the played Magma Blast scenario does.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const cast = await h.cast({ creature: CREATURE }, { near: "Lanceur", disposition: -1 });
  const creature = cast?.creature;
  const others = creature ? await h.cast({ foe: FOE }, { near: "Cible", disposition: 1 }) : null;
  const foe = others?.foe;
  if (!creature || !foe) { h.expect(false, "the creatures could not be placed"); return; }
  await h.pause(1000);

  // 1. The placed creature carries the trait and the blast under the input's ids.
  const owned = await h.script(`const a = ${h.actorOf(creature)};
    return { trait: !!a?.items?.get(${JSON.stringify(TRAIT)}), blast: !!a?.items?.get(${JSON.stringify(BLAST)})?.system?.activities?.get(${JSON.stringify(SAVE)}) };`);
  h.log(`items on the creature: ${JSON.stringify(owned)}`);
  h.expect(owned?.trait === true && owned?.blast === true, "check 1: the placed creature holds the trait and the blast's save");
  if (!owned?.trait || !owned?.blast) return;

  // 2. The foe resists fire for the run (its resistances put back at the end).
  const actor = h.actorOf(foe);
  const was = await h.script(`return Array.from(${actor}?.system?.traits?.dr?.value ?? []);`);
  if (!Array.isArray(was)) { h.expect(false, "the foe's sheet could not be read"); return; }
  ctx.restore(() => h.script(`await ${actor}.update({ "system.traits.dr.value": ${JSON.stringify(was)} }); return true;`).catch(() => {}));
  const dr = [...new Set([...was, "fire"])];
  await h.script(`await ${actor}.update({ "system.traits.dr.value": ${JSON.stringify(dr)} }); return true;`);
  await h.pause(800);
  const resists = await h.script(`return Array.from(${actor}?.system?.traits?.dr?.value ?? []);`);
  h.expect(Array.isArray(resists) && resists.includes("fire"), "check 2: the foe resists fire damage");

  // 3. The blast's save fails (repeated until it does); every rolled point of damage is taken.
  // The foe's maximum is raised to 100 for the run: hit points set above a creature's maximum are cut back by the next
  // damage, and the hit points lost would then not equal the roll.
  await h.script(`await ${actor}.update({ "system.attributes.hp.max": 100, "system.attributes.hp.value": 100 });
    return true;`);
  await h.pause(500);
  const use = { caster: creature, itemId: BLAST, activityId: SAVE, targets: [foe], consume: false,
    area: { shape: "rectangle", ...(await ctx.box(foe)) } };
  const failed = await h.useUntil("failedSave", use, foe);
  if (!failed) return;
  await h.pause(1500);
  const cards = (await ctx.messagesSince(failed.used.usageMessageId)).filter((m) => m.type === "damage");
  const rolled = cards.flatMap((m) => m.rolls ?? []).reduce((sum, r) => sum + (Number(r.total) || 0), 0);
  const applied = failed.of(foe)?.damage?.applied;
  const left = await h.hp(foe);
  const hpNow = typeof left === "number" ? left : Number(left?.value);
  h.log(`failed save: rolled ${rolled}, applied ${applied ?? "none"}, hit points ${hpNow}`);
  h.expect(rolled >= 2 && applied === rolled && 100 - hpNow === rolled,
    "check 3: the blast's fire damage lands in full on a foe that resists fire");
});
