// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./wow-feature-barbarian-path-of-the-elements-10-primordial-bond.json", { with: { type: "json" } })).default;
const RAGE = "Compendium.dnd-players-handbook.classes.Item.phbbrbRage000000";
const RAGE_ACTIVATE = "dnd5eactivity000";
const ITEM = "Compendium.dnd-world-warcraft.classes.Item.wowbrbPrimorBond";
const TYPES = ["cold", "fire", "lightning"];

// covers: the elemental resistances follow the Rage: absent before it, on the barbarian during it, gone once it ends.
export default handWritten(json, async (h) => {
  const barbarian = await h.caster();
  const actor = h.actorOf(barbarian);
  const rageId = await h.give(barbarian, RAGE);
  const itemId = await h.give(barbarian, ITEM);
  await h.pause(1000);
  // The prepared damage resistances of the actor (effects applied), read on its traits.
  const resists = async () => (await h.script(`return Array.from(${actor}.system.traits.dr.value ?? []);`)) ?? [];
  const has = (list) => TYPES.filter((t) => list.includes(t));
  const before = await resists();
  h.log(`resistances before Rage: ${before.join(",")}`);
  h.expect(has(before).length === 0, "check 1: before Rage the barbarian resists none of cold, fire, lightning");

  // The Rage entered as the player would (no use spent); the engine places the feature's effect on the barbarian.
  await h.script(`${actor}.items.get(${JSON.stringify(rageId)}).system.activities`
    + `.get(${JSON.stringify(RAGE_ACTIVATE)}).use({ consume: false }, { configure: false }); return true;`);
  const on = await h.until(async () => has(await resists()).length === TYPES.length, 20);
  h.log(`resistances in Rage: ${(await resists()).join(",")}`);
  h.expect(on, "check 2: in Rage the barbarian resists cold, fire and lightning");

  // The Rage ended: its effects (origin the lent Rage item) removed from the actor, as the engine's end of Rage does.
  await h.script(`const a = ${actor}; const ids = a.effects.filter((e) => String(e.origin ?? "").includes(${JSON.stringify(`Item.${rageId}`)}))`
    + `.map((e) => e.id); if (ids.length) await a.deleteEmbeddedDocuments("ActiveEffect", ids); `
    + `const own = a.items.get(${JSON.stringify(rageId)})?.effects.find((e) => !e.disabled && e._source?.disabled === false && e.system?.isOnActivity !== true); `
    + `if (own) await own.update({ disabled: true }); return ids.length;`);
  const off = await h.until(async () => has(await resists()).length === 0, 20);
  h.log(`resistances after Rage: ${(await resists()).join(",")}; item ${itemId}`);
  h.expect(on && off, "check 3: once the Rage ends the three resistances are gone");
});
