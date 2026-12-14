// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./efa-monster-medani-inquisitive-action-crooked-staff.json", { with: { type: "json" } })).default;
// The monster is placed from its actor; Crooked Staff is its own embedded item (the id at the end of the item uuid
// Compendium.dnd-forge-artificer.actors.Actor.efaMedaniInquisi.Item.EvhGH1ScD1fYVTrq).
const CREATURE = "Compendium.dnd-forge-artificer.actors.Actor.efaMedaniInquisi";
const ITEM = "EvhGH1ScD1fYVTrq";
const PLAIN = "jjOD5JJQYb9NhSyu";
const VARIANT = "s3vzbCzZmeEwxgJE";
const FOE = "mmBanditCaptain0";
const ENGINE = "/modules/dnd5e-combat/scripts";

// covers: against a standing foe the radiant variant fails the target requirement while the plain attack meets it; once the
// foe lies Prone the variant meets it too. Without the rule nothing is required, so check 1 fails.
export default handWritten(json, async (h) => {
  const cast = await h.cast({ creature: CREATURE }, { near: "Lanceur", disposition: -1 });
  const creature = cast?.creature;
  const others = creature ? await h.cast({ foe: FOE }, { near: "Cible", disposition: 1 }) : null;
  const foe = others?.foe;
  if (!creature || !foe) { h.expect(false, "the creatures could not be placed"); return; }
  await h.pause(1000);

  // The engine's own judgement of the target requirement of one activity for the foe (true: the requirement is missed).
  const misses = (activityId) => h.script(`const E = await import("${ENGINE}/adapter/engine/eligibility.mjs");
    const k = canvas.scene.tokens.get(${JSON.stringify(creature.id)}); const v = canvas.scene.tokens.get(${JSON.stringify(foe.id)});
    const act = k?.actor?.items.get(${JSON.stringify(ITEM)})?.system.activities.get(${JSON.stringify(activityId)});
    return act ? E.missesTargetRequirement(act, v, k) : null;`, 15000);
  const prone = async () => (await h.script(`return Array.from(${h.actorOf(foe)}?.statuses ?? []);`) ?? []).includes("prone");

  if (await prone()) { h.expect(false, "the foe already lies Prone before the play"); return; }
  const variantStanding = await misses(VARIANT);
  h.log(`standing foe: the variant misses the requirement = ${variantStanding}`);
  h.expect(variantStanding === true, "check 1: against a standing foe the radiant variant fails the target requirement");

  const plainStanding = await misses(PLAIN);
  h.log(`standing foe: the plain attack misses the requirement = ${plainStanding}`);
  h.expect(plainStanding === false, "check 2: against a standing foe the plain attack meets the target requirement");

  await h.status(foe, "prone");
  const down = await h.until(prone, 10);
  const variantProne = await misses(VARIANT);
  h.log(`prone foe (${down}): the variant misses the requirement = ${variantProne}`);
  h.expect(down && variantProne === false, "check 3: once the foe lies Prone the radiant variant meets the target requirement");
});
