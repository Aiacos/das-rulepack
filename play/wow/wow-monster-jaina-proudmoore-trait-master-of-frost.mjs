// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./wow-monster-jaina-proudmoore-trait-master-of-frost.json", { with: { type: "json" } })).default;
// The monster is placed from its actor (Compendium.dnd-world-warcraft.actors.Actor.wowJainaProudmiL); the rule's feature is the
// passive trait on that actor (Compendium.dnd-world-warcraft.actors.Actor.wowJainaProudmiL.Item.zHTQR15cpzEbf7Ep), and the cold
// damage is dealt by one of the actor's own named actions (Shattering Lance, item CtrFTABL1JjJMvwI, its save activity).
const CREATURE = "Compendium.dnd-world-warcraft.actors.Actor.wowJainaProudmiL";
const TRAIT = "zHTQR15cpzEbf7Ep";
const LANCE = "CtrFTABL1JjJMvwI";
const SAVE = "vPdlM4Ew6lFqqTRM";
const FOE = "mmBanditCaptain0";
// covers: a foe given cold resistance fails the save against the lance and loses every point of cold damage rolled. Without
// the rule dnd5e halves the damage for the resistance, so the hit points lost would be half the roll (rounded down). The
// failed save is repeated until it comes (useUntil).
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const cast = await h.cast({ creature: CREATURE }, { near: "Lanceur", disposition: -1 });
  const creature = cast?.creature;
  const others = creature ? await h.cast({ foe: FOE }, { near: "Cible", disposition: 1 }) : null;
  const foe = others?.foe;
  if (!creature || !foe) { h.expect(false, "the creatures could not be placed"); return; }
  await h.pause(1000);

  // 1. The placed creature carries the trait and the lance under the input's ids.
  const owned = await h.script(`const a = ${h.actorOf(creature)};
    return { trait: !!a?.items?.get(${JSON.stringify(TRAIT)}), lance: !!a?.items?.get(${JSON.stringify(LANCE)})?.system?.activities?.get(${JSON.stringify(SAVE)}) };`);
  h.log(`items on the creature: ${JSON.stringify(owned)}`);
  h.expect(owned?.trait === true && owned?.lance === true, "check 1: the placed creature holds the trait and the lance's save");
  if (!owned?.trait || !owned?.lance) return;

  // 2. The foe resists cold for the run (its resistances put back at the end).
  const actor = h.actorOf(foe);
  const was = await h.script(`return Array.from(${actor}?.system?.traits?.dr?.value ?? []);`);
  if (!Array.isArray(was)) { h.expect(false, "the foe's sheet could not be read"); return; }
  ctx.restore(() => h.script(`await ${actor}.update({ "system.traits.dr.value": ${JSON.stringify(was)} }); return true;`).catch(() => {}));
  const dr = [...new Set([...was, "cold"])];
  await h.script(`await ${actor}.update({ "system.traits.dr.value": ${JSON.stringify(dr)} }); return true;`);
  await h.pause(800);
  const resists = await h.script(`return Array.from(${actor}?.system?.traits?.dr?.value ?? []);`);
  h.expect(Array.isArray(resists) && resists.includes("cold"), "check 2: the foe resists cold damage");

  // 3. The lance's save fails (repeated until it does); every rolled point of cold damage is taken.
  // The foe's maximum is raised to 100 for the run: hit points set above a creature's maximum are cut back by the next
  // damage, and the hit points lost would then not equal the roll.
  await h.script(`await ${h.actorOf(foe)}.update({ "system.attributes.hp.max": 100, "system.attributes.hp.value": 100 });
    return true;`);
  await h.pause(500);
  const use = { caster: creature, itemId: LANCE, activityId: SAVE, targets: [foe], consume: false };
  const failed = await h.useUntil("failedSave", use, foe);
  if (!failed) return;
  await h.pause(1500);
  const cards = (await ctx.messagesSince(failed.used.usageMessageId)).filter((m) => m.type === "damage");
  const rolled = cards.flatMap((m) => m.rolls ?? []).reduce((sum, r) => sum + (Number(r.total) || 0), 0);
  const applied = failed.of(foe)?.damage?.applied;
  const left = await h.hp(foe);
  const hpNow = typeof left === "number" ? left : Number(left?.value);
  h.log(`failed save: rolled ${rolled}, applied ${applied ?? "none"}, hit points ${hpNow}`);
  h.expect(rolled >= 8 && applied === rolled && 100 - hpNow === rolled,
    "check 3: the lance's cold damage lands in full on a foe that resists cold");
});
