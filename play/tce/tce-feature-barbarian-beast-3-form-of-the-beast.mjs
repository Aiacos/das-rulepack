// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./tce-feature-barbarian-beast-3-form-of-the-beast.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.dnd-tashas-cauldron.tcoe-character-options.Item.tcoebeaFormOfThe";
const BITE = "NNlzWCLqW12iWUrf";
const CLAWS = "va1EB0JJHZiNb26z";
const TAIL = "TIPLrpLB6igzjr9o";
const RAGE = "Compendium.dnd-players-handbook.classes.Item.phbbrbRage000000";
const RAGE_ACTIVATE = "dnd5eactivity000";

// covers: outside Rage each of the three natural weapons meets the engine's needs-effect warning; in Rage the bite does not.
export default handWritten(json, async (h) => {
  const barbarian = await h.caster();
  if (!barbarian) { h.expect(false, "the barbarian could not be found"); return; }
  const actor = h.actorOf(barbarian);
  const rageId = await h.give(barbarian, RAGE);
  const itemId = await h.give(barbarian, ITEM);
  await h.pause(1000);
  const closeLegality = () => h.script(`for (const app of [...foundry.applications.instances.values()]) {
      if (app.rendered && app.options?.classes?.includes("dnd5e-combat-legality")) await app.close(); }
    return true;`);
  // One natural weapon used as a player would: was the needs-effect warning shown (it is closed without going on)?
  // A foe to strike at: with no target the engine stops an attack before it looks at the limits, and no warning opens.
  const foe = await h.target("mmBanditCaptain0");
  if (!foe) { h.expect(false, "the foe could not be placed"); return; }
  const tried = async (activityId, tries) => {
    await h.script(`canvas.tokens.setTargets([${JSON.stringify(foe.id)}]); return true;`);
    await h.playerUse({ caster: barbarian, itemId, activityId });
    const warned = await h.warned("needsEffect", tries);
    await h.pause(1500);
    await closeLegality();
    return warned;
  };

  // Checks 1 to 3: not raging, each weapon is stopped by the warning.
  h.expect(await tried(BITE), "check 1: outside Rage the bite is stopped by the needs-effect warning");
  h.expect(await tried(CLAWS), "check 2: outside Rage the claws are stopped by the needs-effect warning");
  h.expect(await tried(TAIL), "check 3: outside Rage the tail is stopped by the needs-effect warning");

  // The Rage entered as the player would, its effect waited for.
  const mine = await h.fresh(barbarian);
  await h.script(`${actor}.items.get(${JSON.stringify(rageId)}).system.activities`
    + `.get(${JSON.stringify(RAGE_ACTIVATE)}).use({ consume: false }, { configure: false }); return true;`);
  const raging = await h.until(async () => (await mine()).length > 0, 16);

  // Check 4: in Rage the bite meets no such warning.
  const warnedInRage = raging ? await tried(BITE, 8) : true;
  h.log(`raging: ${raging}, warned in Rage: ${warnedInRage}`);
  h.expect(raging && !warnedInRage, "check 4: in Rage the bite is no longer stopped by that warning");
});
