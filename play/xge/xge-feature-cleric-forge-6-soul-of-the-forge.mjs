// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./xge-feature-cleric-forge-6-soul-of-the-forge.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.world.ddb-base-world-ddb-classes.Item.WEDbfax45W7grCKW";
const EFFECT = "xkarP1mVJhCfc30t";
const BODY = ["light", "medium", "heavy"];
const AC_KEY = "system.attributes.ac.bonus";

// covers: with no armor or medium armor the item's AC effect is off while fire resistance stays; heavy armor switches the
// effect on with its AC change alone; taking the heavy armor off switches it off again, the resistance still held.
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

  const resistsBefore = await h.script(`return [...(${actor}?.system.traits.dr.value ?? [])];`);
  const itemId = await h.give(bearer, ITEM);
  await h.pause(1000);
  const STATE = `const a = ${actor}; const it = a.items.get(${JSON.stringify(itemId)});
    const e = it?.effects.get(${JSON.stringify(EFFECT)});
    if (!e) return null;
    const changes = [...(e.system?.changes ?? e.changes ?? [])].map((c) => c.key);
    return { disabled: e.disabled === true, changes, fire: [...(a.system.traits.dr.value ?? [])].includes("fire"),
      ac: a.system.attributes.ac.value };`;
  const state = () => h.script(STATE);

  // Medium and heavy armor made for the run, not worn (removed at the end).
  const make = (name, type, value) => h.script(`const [it] = await ${actor}.createEmbeddedDocuments("Item", [{ name: ${JSON.stringify(name)},
    type: "equipment", system: { type: { value: ${JSON.stringify(type)} }, armor: { value: ${Number(value)} }, equipped: false } }]);
    return it.id;`);
  const medium = await make("Test Armor (soul of the forge, medium)", "medium", 14);
  const heavy = await make("Test Armor (soul of the forge, heavy)", "heavy", 16);
  for (const id of [medium, heavy].filter(Boolean)) {
    ctx.restore(() => h.script(`await ${actor}.items.get(${JSON.stringify(id)})?.delete(); return true;`).catch(() => {}));
  }
  if (!medium || !heavy) { h.expect(false, "the test armors could not be made"); return; }
  const equip = (id, on) => h.script(`await ${actor}.items.get(${JSON.stringify(id)})?.update({ "system.equipped": ${on === true} });
    return true;`);
  await h.pause(800);

  // Check 1: no body armor — the AC effect is off (the rule), yet the bearer resists fire (the engine's held grant).
  const bareOff = await h.until(async () => (await state())?.disabled === true, 16);
  const bare = await state();
  h.log(`resistances before: ${JSON.stringify(resistsBefore)}; no armor: ${JSON.stringify(bare)}`);
  h.expect(bareOff && !!bare?.fire, "check 1: with no body armor the AC effect is off and fire resistance is held");
  if (!bare) return;

  // Check 2: medium armor is not heavy — the effect stays off.
  await equip(medium, true);
  await h.pause(2500);
  const mid = await state();
  h.log(`medium armor on: ${JSON.stringify(mid)}`);
  h.expect(!!mid && mid.disabled === true && mid.fire, "check 2: with medium armor worn the AC effect stays off");

  // Check 3: heavy armor — the effect is on, carrying the AC change alone.
  await equip(medium, false);
  await h.pause(800);
  await equip(heavy, true);
  const on = await h.until(async () => (await state())?.disabled === false, 16);
  const hv = await state();
  h.log(`heavy armor on: ${JSON.stringify(hv)}`);
  h.expect(on && !!hv && hv.changes.length === 1 && hv.changes[0] === AC_KEY && hv.fire,
    "check 3: with heavy armor worn the effect is on and carries only the AC bonus");

  // Check 4: heavy armor off — the effect is off again, the resistance still held.
  await equip(heavy, false);
  const off = await h.until(async () => (await state())?.disabled === true, 16);
  const end = await state();
  h.log(`heavy armor off: ${JSON.stringify(end)}`);
  h.expect(off && !!end?.fire, "check 4: taking the heavy armor off switches the effect off and keeps fire resistance");
});
