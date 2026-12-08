// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./tce-feature-artificer-alchemist-15-chemical-mastery.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.dnd-tashas-cauldron.tcoe-character-options.Item.tcoealcChemicalM";
const RESISTED = ["acid", "poison"];
const ACID = 8;

// covers: lent the feature, the actor resists Acid and Poison and is immune to Poisoned (read on its traits, where the engine
// keeps the grant), and Acid damage applied through the game system is halved. Without the rule the item gives neither.
export default handWritten(json, async (h) => {
  const caster = await h.caster();
  if (!caster) { h.expect(false, "the caster could not be found"); return; }
  const actor = h.actorOf(caster);

  const TRAITS = `const t = ${actor}.system.traits;
    return { dr: Array.from(t.dr?.value ?? []), ci: Array.from(t.ci?.value ?? []) };`;
  const own = (await h.script(TRAITS)) ?? { dr: [], ci: [] };
  await h.give(caster, ITEM);
  await h.pause(1000);

  // 1. The grants, read on the actor's traits.
  let traits = null;
  const granted = await h.until(async () => {
    traits = await h.script(TRAITS);
    return RESISTED.every((t) => (traits?.dr ?? []).includes(t)) && (traits?.ci ?? []).includes("poisoned");
  }, 16);
  h.log(`before the feature dr [${own.dr.join(", ")}] ci [${own.ci.join(", ")}]; with it ${JSON.stringify(traits)}`);
  h.expect(granted, "check 1: lent the feature, the actor resists Acid and Poison and is immune to the Poisoned condition");

  // 2. Acid damage through the game system, from full hit points: half of it is taken.
  const max = Number(await h.script(`return ${actor}.system.attributes.hp.max;`)) || 0;
  if (max <= ACID) { h.expect(false, `check 2: the caster's maximum hit points (${max}) are too low for the test`); return; }
  await h.hpThroughActor(caster, max);
  await h.pause(500);
  const taken = await h.script(`const a = ${actor}; const before = a.system.attributes.hp.value;
    await a.applyDamage([{ value: ${ACID}, type: "acid" }]);
    return before - a.system.attributes.hp.value;`);
  h.log(`acid ${ACID} applied, hit points lost: ${taken}`);
  h.expect(taken === ACID / 2, `check 2: ${ACID} Acid damage costs the actor ${ACID / 2} hit points`);
});
