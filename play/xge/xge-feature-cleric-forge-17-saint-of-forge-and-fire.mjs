// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./xge-feature-cleric-forge-17-saint-of-forge-and-fire.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.world.ddb-base-world-ddb-classes.Item.LUVimAMX57staool";
const EFFECT = "6MaZyWrmuEMWaFq0";
const BODY = ["light", "medium", "heavy"];
const PHYSICAL = ["bludgeoning", "piercing", "slashing"];

// covers: the armor-bound resistance effect is off with no armor, on (with the three resistances on the actor) once heavy
// armor is worn, and off again when medium armor replaces it. Without the rule the effect is on throughout.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const bearer = await h.caster();
  if (!bearer) { h.expect(false, "the caster could not be found"); return; }
  const actor = h.actorOf(bearer);

  // Any body armor the caster already wears is taken off for the run, and put back after it.
  const worn = await h.script(`const a = ${actor};
    const ids = a.items.filter((i) => i.type === "equipment" && ${JSON.stringify(BODY)}.includes(i.system.type?.value)
      && i.system.equipped).map((i) => i.id);
    for (const id of ids) await a.items.get(id).update({ "system.equipped": false });
    return ids;`) ?? [];
  if (worn.length) {
    ctx.restore(() => h.script(`const a = ${actor};
      for (const id of ${JSON.stringify(worn)}) await a.items.get(id)?.update({ "system.equipped": true });
      return true;`).catch(() => {}));
  }

  // The resistances the actor has of its own, before the feature is lent (read on the actor's traits).
  const RESIST = `return Array.from(${actor}.system.traits.dr.value ?? []);`;
  const innate = new Set((await h.script(RESIST)) ?? []);
  const own = PHYSICAL.filter((t) => innate.has(t));

  const itemId = await h.give(bearer, ITEM);
  await h.pause(1000);
  const STATE = `const it = ${actor}.items.get(${JSON.stringify(itemId)});
    const e = it?.effects.get(${JSON.stringify(EFFECT)});
    return e ? { disabled: e.disabled === true, dr: Array.from(${actor}.system.traits.dr.value ?? []),
      armor: ${actor}.system.attributes.ac.equippedArmor?.system?.type?.value ?? null } : null;`;
  const state = () => h.script(STATE);
  const resists = (s) => PHYSICAL.every((t) => (s?.dr ?? []).includes(t));
  const resistsNone = (s) => PHYSICAL.filter((t) => !own.includes(t)).every((t) => !(s?.dr ?? []).includes(t));

  // Heavy and medium armor made for the run, not worn (removed at the end).
  const make = (name, type, value) => h.script(`const [it] = await ${actor}.createEmbeddedDocuments("Item", [{ name: ${JSON.stringify(name)},
    type: "equipment", system: { type: { value: ${JSON.stringify(type)} }, armor: { value: ${Number(value)} }, equipped: false } }]);
    return it.id;`);
  const heavy = await make("Test Armor (saint of forge, heavy)", "heavy", 16);
  const medium = await make("Test Armor (saint of forge, medium)", "medium", 14);
  for (const id of [heavy, medium].filter(Boolean)) {
    ctx.restore(() => h.script(`await ${actor}.items.get(${JSON.stringify(id)})?.delete(); return true;`).catch(() => {}));
  }
  if (!heavy || !medium) { h.expect(false, "the test armor could not be made"); return; }
  const equip = (id, on) => h.script(`await ${actor}.items.get(${JSON.stringify(id)})?.update({ "system.equipped": ${on === true} });
    return true;`);
  await h.pause(800);

  const bareOff = await h.until(async () => (await state())?.disabled === true, 16);
  const bare = await state();
  h.log(`innate physical resistances [${own.join(", ")}]; no armor: ${JSON.stringify(bare)}`);
  h.expect(bareOff && resistsNone(bare), "check 1: with no armor worn the resistance effect is off and adds no physical resistance");
  if (!bare) return;

  await equip(heavy, true);
  const on = await h.until(async () => (await state())?.disabled === false, 16);
  const inHeavy = await state();
  h.log(`heavy armor on: ${JSON.stringify(inHeavy)}`);
  h.expect(on && resists(inHeavy), "check 2: in heavy armor the effect is on and the actor resists the three physical types");

  await equip(heavy, false);
  await h.pause(800);
  await equip(medium, true);
  const off = await h.until(async () => (await state())?.disabled === true, 16);
  const inMedium = await state();
  h.log(`medium armor on: ${JSON.stringify(inMedium)}`);
  h.expect(on && off && resistsNone(inMedium), "check 3: medium armor in place of heavy switches the resistance effect off again");
});
