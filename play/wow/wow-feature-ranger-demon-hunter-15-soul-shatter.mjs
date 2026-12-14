// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./wow-feature-ranger-demon-hunter-15-soul-shatter.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.dnd-world-warcraft.classes.Item.wowrngSoulShatte";
// Soul Fragments, the item whose uses the feature gives back (found on the actor by its identifier).
const FRAGMENTS = "Compendium.dnd-world-warcraft.classes.Item.wowrngSoulFragme";
const FOE = "mmBanditCaptain0";

// covers: every fragment spent before the combat, Soul Fragments recovering on a Long Rest only; at the bearer's first
// Initiative exactly one fragment comes back. A start with a fragment still left is not played.
export default handWritten(json, async (h) => {
  const bearer = await h.caster();
  const foe = await h.target(FOE);
  if (!bearer || !foe) return;
  const actor = h.actorOf(bearer);

  // Soul Fragments with three uses, all spent, and no recovery of its own on Initiative (only the feature may give one back).
  const fragments = await h.give(bearer, FRAGMENTS);
  await h.pause(800);
  await h.script(`await ${actor}.items.get(${JSON.stringify(fragments)})?.update({ "system.uses.max": "3", "system.uses.spent": 3,
    "system.uses.recovery": [{ period: "lr", type: "recoverAll" }] }); return true;`);
  const itemId = await h.give(bearer, ITEM);
  await h.pause(1000);
  const read = () => h.script(`const i = ${actor}.items.get(${JSON.stringify(fragments)});
    return { spent: i?.system.uses.spent ?? null, max: Number(i?.system.uses.max) || 0, identifier: i?.system.identifier ?? null,
      periods: (i?.system.uses.recovery ?? []).map((r) => r.period) };`);
  const before = await read();
  const own = await h.script(`return ${actor}.items.get(${JSON.stringify(itemId)})?.system.identifier ?? null;`);
  h.log(`soul fragments before ${JSON.stringify(before)}, feature identifier ${own}`);

  // The combat gives the bearer its first Initiative (20): the engine gives back one fragment.
  if (!(await h.combat(bearer, foe))) return;
  let after = null;
  await h.until(async () => { after = await read(); return after?.spent !== before?.spent; }, 20);
  await h.pause(1500);
  after = await read();
  h.log(`soul fragments after the Initiative ${JSON.stringify(after)}`);
  h.expect(before?.max === 3 && before?.spent === 3 && !before.periods.includes("initiative") && after?.spent === 2,
    "check 1: with no fragment left, the first Initiative gives exactly one back");
});
