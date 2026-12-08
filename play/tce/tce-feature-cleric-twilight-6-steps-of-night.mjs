// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./tce-feature-cleric-twilight-6-steps-of-night.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.dnd-tashas-cauldron.tcoe-character-options.Item.tcoetwiStepsOfNi";
const RISE = "DCllxOV2vMMuQXGD";

// covers: in the arena's bright light the use meets the wrong-light warning and spends nothing; in darkness it goes through
// without that warning and spends one use.
export default handWritten(json, async (h) => {
  const cleric = await h.caster();
  if (!cleric) { h.expect(false, "the caster could not be found"); return; }
  const actor = h.actorOf(cleric);
  const itemId = await h.give(cleric, ITEM);
  await h.pause(1000);
  const spent = () => h.script(`return Number(${actor}?.items.get(${JSON.stringify(itemId)})?.system.uses.spent) || 0;`);
  const closeLegality = () => h.script(`for (const app of [...foundry.applications.instances.values()]) {
      if (app.rendered && app.options?.classes?.includes("dnd5e-combat-legality")) await app.close(); }
    return true;`);

  // Check 1: the arena as it is (bright light): the use as a player would make it is stopped by the light warning.
  const first = await spent();
  await h.playerUse({ caster: cleric, itemId, activityId: RISE });
  const warned = await h.warned("wrongLight");
  await h.pause(1500);
  await closeLegality();
  const afterBright = await spent();
  h.log(`bright: warned ${warned}, uses spent ${first} -> ${afterBright}`);
  h.expect(warned && afterBright === first, "check 1: in bright light the use meets the wrong-light warning and spends no use");

  // Check 2: no light at all for the run: the same use goes through and spends one use.
  await h.darkness();
  await h.playerUse({ caster: cleric, itemId, activityId: RISE });
  const warnedDark = await h.warned("wrongLight");
  await closeLegality();
  const used = await h.until(async () => (await spent()) === afterBright + 1, 12);
  h.log(`dark: warned ${warnedDark}, uses spent now ${await spent()}`);
  h.expect(!warnedDark && used, "check 2: in darkness the use is not warned about the light and spends one use");
});
