// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./frhof-feat-boon-of-the-furious-storm.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.dnd-heroes-faerun.options.Item.hofBoonoftheFuri";
const BEARER = "mmBerserker00000";

// covers: lent to a creature with no such resistance, the boon makes it resist lightning and thunder (read on its traits), and
// 10 damage of each type applied to it takes off 5, while 10 fire damage still takes off 10.
export default handWritten(json, async (h) => {
  const bearer = (await h.cast({ bearer: BEARER }, { near: "Cible lointaine", disposition: 1 }))?.bearer ?? null;
  if (!bearer) { h.expect(false, "the bearer could not be placed"); return; }
  const actor = h.actorOf(bearer);
  const resists = async () => (await h.script(`return [...(${actor}?.system.traits.dr.value ?? [])];`)) ?? [];
  const both = (list) => ["lightning", "thunder"].every((t) => list.includes(t));

  const before = await resists();
  await h.give(bearer, ITEM);
  const granted = await h.until(async () => both(await resists()), 16);
  const after = await resists();
  h.log(`resistances before: ${JSON.stringify(before)}, after: ${JSON.stringify(after)}`);
  h.expect(!both(before) && granted, "check 1: once the boon is held, the bearer resists lightning and thunder");

  // dnd5e's own damage application (traits applied) on the bearer at 40 hit points, one type at a time.
  const hit = async (type) => {
    await h.setHp(bearer, 40);
    await h.pause(500);
    return h.script(`await ${actor}.applyDamage([{ value: 10, type: ${JSON.stringify(type)}, properties: new Set() }]);
      return ${actor}.system.attributes.hp.value;`);
  };
  const left = { lightning: await hit("lightning"), thunder: await hit("thunder"), fire: await hit("fire") };
  h.log(`hit points left from 40 after 10 damage: ${JSON.stringify(left)}`);
  h.expect(left.lightning === 35 && left.thunder === 35 && left.fire === 30,
    "check 2: lightning and thunder damage are halved, fire damage is not");
});
