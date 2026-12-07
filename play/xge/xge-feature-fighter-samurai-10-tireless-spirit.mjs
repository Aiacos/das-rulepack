// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./xge-feature-fighter-samurai-10-tireless-spirit.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.world.ddb-base-world-ddb-classes.Item.sAYIDCyV5c5yUD1j";
// Fighting Spirit, the DDB Importer item whose uses the feature gives back (found on the actor by its identifier).
const FIGHTING_SPIRIT = "Compendium.world.ddb-base-world-ddb-classes.Item.AIUXLdypAjcckNR5";
const FOE = "mmBanditCaptain0";

// covers: the bearer has spent every use of Fighting Spirit; at its first Initiative of a combat one use comes back.
export default handWritten(json, async (h) => {
  const bearer = await h.caster();
  const foe = await h.target(FOE);
  if (!bearer || !foe) return;
  const actor = h.actorOf(bearer);

  // Fighting Spirit with every use spent, then the feature.
  const spirit = await h.give(bearer, FIGHTING_SPIRIT);
  await h.pause(800);
  const max = await h.script(`const i = ${actor}.items.get(${JSON.stringify(spirit)});
    await i?.update({ "system.uses.spent": Number(i.system.uses.max) || 0 }); return Number(i?.system.uses.max) || 0;`);
  const itemId = await h.give(bearer, ITEM);
  await h.pause(1000);
  const read = () => h.script(`const i = ${actor}.items.get(${JSON.stringify(spirit)});
    return { spent: i?.system.uses.spent ?? null, identifier: i?.system.identifier ?? null };`);
  const before = await read();
  const own = await h.script(`return ${actor}.items.get(${JSON.stringify(itemId)})?.system.identifier ?? null;`);
  h.log(`fighting spirit max ${max}, before ${JSON.stringify(before)}, feature identifier ${own}`);

  // The combat gives the bearer its first Initiative (20): the engine gives back one use.
  if (!(await h.combat(bearer, foe))) return;
  let after = null;
  await h.until(async () => { after = await read(); return after?.spent !== before?.spent; }, 20);
  h.log(`fighting spirit after the Initiative ${JSON.stringify(after)}`);
  h.expect(max >= 1 && before?.spent === max && after?.spent === max - 1,
    "check 1: with no use of Fighting Spirit left, the first Initiative gives exactly one back");
});
