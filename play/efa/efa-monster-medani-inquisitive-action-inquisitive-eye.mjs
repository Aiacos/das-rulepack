// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./efa-monster-medani-inquisitive-action-inquisitive-eye.json", { with: { type: "json" } })).default;
// The monster is placed from its actor; Inquisitive Eye is its own embedded item (the id at the end of the item uuid
// Compendium.dnd-forge-artificer.actors.Actor.efaMedaniInquisi.Item.iBdt405I7XLGhuLy). Its Crooked Staff (the same actor's item
// EvhGH1ScD1fYVTrq, plain attack jjOD5JJQYb9NhSyu) is the attack whose Advantage the engine is asked about.
const CREATURE = "Compendium.dnd-forge-artificer.actors.Actor.efaMedaniInquisi";
const ITEM = "iBdt405I7XLGhuLy";
const SAVE = "82uorFWecfUXV0dP";
const STAFF = "EvhGH1ScD1fYVTrq";
const STAFF_ATTACK = "jjOD5JJQYb9NhSyu";
const FIRST = "mmBanditCaptain0";
const SECOND = "mmKnight00000000";
const ENGINE = "/modules/dnd5e-combat/scripts";

// covers: a failed save marks the first foe; the inquisitive's attacks then have Advantage against it and not against an
// unmarked foe, the marked foe is known to it; a new use on the second foe ends the first mark. Without the rule checks 2-5 fail.
export default handWritten(json, async (h) => {
  const cast = await h.cast({ creature: CREATURE }, { near: "Lanceur", disposition: -1 });
  const creature = cast?.creature;
  const others = creature ? await h.cast({ first: FIRST, second: SECOND }, { near: "Cible", disposition: 1 }) : null;
  const { first, second } = others ?? {};
  if (!creature || !first || !second) { h.expect(false, "the creatures could not be placed"); return; }
  await h.pause(1000);

  // The enabled effects on a foe's live actor that carry the Marked status.
  const marks = (token) => h.script(`const a = ${h.actorOf(token)};
    return (a?.effects?.contents ?? []).filter((e) => !e.disabled && e.statuses?.has("marked")).map((e) => e.id);`);
  // The engine's declared Advantage reasons for the staff's plain attack of the inquisitive against a foe.
  const advantage = (token) => h.script(`const T = await import("${ENGINE}/adapter/engine/triggers.mjs");
    const k = canvas.scene.tokens.get(${JSON.stringify(creature.id)}); const v = canvas.scene.tokens.get(${JSON.stringify(token.id)});
    const act = k?.actor?.items.get(${JSON.stringify(STAFF)})?.system.activities.get(${JSON.stringify(STAFF_ATTACK)});
    const eye = k?.actor?.items.get(${JSON.stringify(ITEM)});
    if (!act || !eye) return null;
    return T.declaredAttackModifiers(k, v, act).advantage.includes(eye.name);`, 15000);
  // The engine's judgement of whether a foe is known to the inquisitive (no hiding, no Invisible benefit against it).
  const known = (token) => h.script(`const F = await import("${ENGINE}/adapter/engine/facts.mjs");
    const k = canvas.scene.tokens.get(${JSON.stringify(creature.id)}); const v = canvas.scene.tokens.get(${JSON.stringify(token.id)});
    return F.knownTo(v?.actor, k?.actor);`, 15000);
  const use = (token) => ({ caster: creature, itemId: ITEM, activityId: SAVE, targets: [token], consume: false });

  // 1. The eye used on the first foe until it fails its save: the foe carries the mark.
  const marked = await h.useUntil("failedSave", use(first), first);
  if (!marked) return;
  const onFirst = await h.until(async () => ((await marks(first)) ?? []).length > 0, 12);
  const firstIds = new Set((await marks(first)) ?? []);
  h.log(`first foe marked: ${onFirst} (${firstIds.size})`);
  h.expect(onFirst, "check 1: a failed save leaves the first foe marked");

  // 2. The inquisitive's attack against the marked foe has a declared Advantage from the eye.
  const withMark = await advantage(first);
  h.log(`advantage against the marked foe: ${withMark}`);
  h.expect(withMark === true, "check 2: the inquisitive attacks the marked foe with Advantage");

  // 3. No such Advantage against a foe that is not marked.
  const withoutMark = await advantage(second);
  h.log(`advantage against the unmarked foe: ${withoutMark}`);
  h.expect(withoutMark === false, "check 3: an unmarked foe gives the inquisitive no Advantage from the eye");

  // 4. The marked foe is known to the inquisitive (it cannot hide from it, Invisible is no help against it); the other is not.
  const knownFirst = await known(first);
  const knownSecond = await known(second);
  h.log(`known to the inquisitive: marked ${knownFirst}, unmarked ${knownSecond}`);
  h.expect(knownFirst === true && knownSecond === false, "check 4: only the marked foe is known to the inquisitive");

  // 5. The eye used again, on the second foe: the first foe's mark ends.
  await h.use(use(second));
  const freed = await h.until(async () => !((await marks(first)) ?? []).some((id) => firstIds.has(id)), 16);
  h.log(`first foe's mark gone after a new use: ${freed}`);
  h.expect(freed, "check 5: a new use of the eye ends the former mark");
});
