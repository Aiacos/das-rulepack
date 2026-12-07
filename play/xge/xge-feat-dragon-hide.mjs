// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./xge-feat-dragon-hide.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.world.ddb-base-world-ddb-feats.Item.7elJoRGbumPxj1T1";
const EFFECT = "BCcuDY3Q6lTBVs0H";
const BODY = ["light", "medium", "heavy"];

// covers: the feat's scales effect is on while the bearer wears no body armor; putting on light armor switches it off (the
// rule), and taking the armor off while a shield is held switches it back on. Without the rule the effect never changes.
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

  const itemId = await h.give(bearer, ITEM);
  await h.pause(1000);
  const STATE = `const it = ${actor}.items.get(${JSON.stringify(itemId)});
    const e = it?.effects.get(${JSON.stringify(EFFECT)});
    return e ? { disabled: e.disabled === true, ac: ${actor}.system.attributes.ac.value } : null;`;
  const state = () => h.script(STATE);

  // Armor and a shield made for the run, not worn (removed at the end).
  const make = (name, type, value) => h.script(`const [it] = await ${actor}.createEmbeddedDocuments("Item", [{ name: ${JSON.stringify(name)},
    type: "equipment", system: { type: { value: ${JSON.stringify(type)} }, armor: { value: ${Number(value)} }, equipped: false } }]);
    return it.id;`);
  const armor = await make("Test Armor (dragon hide)", "light", 11);
  const shield = await make("Test Shield (dragon hide)", "shield", 2);
  for (const id of [armor, shield].filter(Boolean)) {
    ctx.restore(() => h.script(`await ${actor}.items.get(${JSON.stringify(id)})?.delete(); return true;`).catch(() => {}));
  }
  if (!armor || !shield) { h.expect(false, "the test armor or shield could not be made"); return; }
  const equip = (id, on) => h.script(`await ${actor}.items.get(${JSON.stringify(id)})?.update({ "system.equipped": ${on === true} });
    return true;`);
  await h.pause(800);

  const bare = await state();
  h.log(`no armor: ${JSON.stringify(bare)}`);
  h.expect(!!bare && bare.disabled === false, "check 1: with no body armor worn the scales effect is active");
  if (!bare) return;

  await equip(armor, true);
  const off = await h.until(async () => (await state())?.disabled === true, 16);
  h.log(`light armor on: ${JSON.stringify(await state())}`);
  h.expect(off, "check 2: putting on light armor switches the scales effect off");

  await equip(shield, true);
  await h.pause(800);
  await equip(armor, false);
  const back = await h.until(async () => (await state())?.disabled === false, 16);
  h.log(`armor off, shield held: ${JSON.stringify(await state())}`);
  h.expect(off && back, "check 3: with the armor off and a shield held the scales effect is active again");
});
