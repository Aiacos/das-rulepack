// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./frhof-feature-fighter-banneret-18-inspiring-commander.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.dnd-heroes-faerun.options.Item.hofPdkInspiringC";
const BEARER = "mmBerserker00000";

// covers: before the feature the temporary bearer has neither immunity; lent the feature, its traits hold both.
export default handWritten(json, async (h) => {
  const bearer = await h.target(BEARER);
  if (!bearer) { h.expect(false, "the bearer could not be placed"); return; }
  const actor = h.actorOf(bearer);
  const immune = () => h.script(`const ci = ${actor}?.system.traits.ci.value;
    return { charmed: !!ci?.has("charmed"), frightened: !!ci?.has("frightened") };`);
  const before = await immune();
  h.log(`immunities before: ${JSON.stringify(before)}`);
  h.expect(!before.charmed && !before.frightened, "check 1: without the feature the bearer has neither immunity");

  await h.give(bearer, ITEM);
  // The grant is an effect the active game master keeps on the actor: read on its traits once it is there.
  const held = await h.until(async () => { const now = await immune(); return now.charmed && now.frightened; }, 16);
  h.log(`immunities after: ${JSON.stringify(await immune())}`);
  h.expect(held, "check 2: with the feature the bearer is immune to Charmed and Frightened");
});
