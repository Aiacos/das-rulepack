// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./xphb-feature-barbarian-zealot-14-rage-of-the-gods.json", { with: { type: "json" } })).default;
const PACK = "Compendium.dnd-players-handbook.classes.Item";
const RAGE = `${PACK}.phbbrbRage000000`;
const RAGE_ACTIVATE = "dnd5eactivity000";
const ITEM = `${PACK}.phbbrbRageOfTheG`;
const FORM = "L33U6oEzv0vPpPHj";
const FORM_EFFECT = "jxe9kRBshrrb5tii";

// covers: without Rage the form is stopped by the engine's warning; in Rage it is taken, and it ends when the barbarian hits 0 HP.
export default handWritten(json, async (h) => {
  const barbarian = await h.caster();
  const actor = h.actorOf(barbarian);
  const rageId = await h.give(barbarian, RAGE);
  const itemId = await h.give(barbarian, ITEM);
  await h.pause(1000);
  // The name of the item's own effect, read from the lent item: the copy the activity places carries it.
  const name = await h.script(`return ${actor}.items.get(${JSON.stringify(itemId)})?.effects.get(${JSON.stringify(FORM_EFFECT)})?.name ?? null;`);
  const placed = await h.fresh(barbarian);
  const form = async () => (await placed()).filter((e) => e.name === name);

  // Not raging: used as a player would, the engine's "use anyway?" window for a missing effect stops it; closed, nothing is placed.
  await h.playerUse({ caster: barbarian, itemId, activityId: FORM });
  const warned = await h.warned("needsEffect");
  await h.pause(1500);
  h.expect(!!name && warned && (await form()).length === 0,
    "check 1: outside Rage the form is stopped by the engine's needs-effect warning and nothing is placed");

  // The Rage entered as the player would, its effect waited for; then the form taken.
  await h.script(`${actor}.items.get(${JSON.stringify(rageId)}).system.activities`
    + `.get(${JSON.stringify(RAGE_ACTIVATE)}).use({ consume: false }, { configure: false }); return true;`);
  const raging = await h.until(async () => (await placed()).some((e) => e.name !== name), 16);
  await h.use({ caster: barbarian, itemId, activityId: FORM, targets: [barbarian], consume: false });
  const on = await h.until(async () => (await form()).length === 1, 16);
  h.log(`raging: ${raging}, form effects: ${(await form()).length}`);
  h.expect(raging && on, "check 2: in Rage the form's effect is on the barbarian");

  // Down to 0 hit points: the form's effect is removed.
  await h.setHp(barbarian, 0);
  const gone = await h.until(async () => (await form()).length === 0, 16);
  h.expect(on && gone, "check 3: the form's effect ends when the barbarian drops to 0 hit points");
});
