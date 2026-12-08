// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./tce-feature-druid-wildfire-14-blazing-revival.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.dnd-tashas-cauldron.tcoe-character-options.Item.tcoewilBlazingRe";

// covers: at 0 Hit Points the engine asks; accepting spends the use and the druid stands at half its maximum; a second fall asks nothing.
export default handWritten(json, async (h) => {
  const bearer = await h.caster();
  const itemId = await h.give(bearer, ITEM);
  await h.pause(1000);
  const actor = h.actorOf(bearer);
  const spent = () => h.script(`return ${actor}?.items.get(${JSON.stringify(itemId)})?.system.uses.spent ?? null;`);
  const top = Number(await h.script(`return ${actor}?.system.attributes.hp.max ?? null;`));

  // First fall: the engine's question comes, its first option (rise) is taken.
  await h.setHp(bearer, 0);
  h.expect(await h.answer(0, 30), "check 1: at 0 Hit Points the engine asks the druid whether to rise");
  let hp = 0;
  for (let k = 0; k < 20 && !(hp > 0); k++) { await h.pause(500); hp = await h.hp(bearer); }
  await h.pause(3000);
  const statuses = await h.script(`return [...(${actor}?.statuses ?? [])].sort().join(",");`);
  h.log(`maximum ${top}, hit points after rising ${hp}, uses spent ${await spent()}, statuses: ${statuses}`);
  h.expect(top > 1 && hp === Math.floor(top / 2) && (await spent()) === 1,
    "check 2: the use is spent and the druid stands at half its hit point maximum");

  // Second fall: the use is gone, nothing is asked and the druid stays down.
  await h.setHp(bearer, 0);
  const again = await h.answer(1, 12);
  h.expect(!again && (await h.hp(bearer)) === 0,
    "check 3: with the use spent, a second fall asks nothing and the druid stays at 0");
});
