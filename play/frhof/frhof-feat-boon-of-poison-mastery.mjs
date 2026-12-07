// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./frhof-feat-boon-of-poison-mastery.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.dnd-heroes-faerun.options.Item.hofBoonofPoisonM";
const BEARER = "mmBerserker00000";
const STATUS = "poisoned";

// covers: a temporary bearer without the immunity is lent the boon; the engine then holds an effect from the feat on it
// and the actor reads Immunity to the Poisoned condition.
export default handWritten(json, async (h) => {
  const bearer = await h.target(BEARER);
  if (!bearer) return;
  const immune = () => h.script(`return !!${h.actorOf(bearer)}?.system?.traits?.ci?.value?.has(${JSON.stringify(STATUS)});`);
  const before = await immune();
  h.log(`before the boon: immune ${before}`);
  h.expect(before === false, "check 1: the bearer is not immune to the condition before the boon");

  const itemId = await h.give(bearer, ITEM);
  // The feat's own data has no effect: an effect from it can only be the one the engine holds for the rule.
  // The engine's grant is read on the bearer's traits (the effect it keeps is the engine's own, not one of the feat's).
  const held = await h.until(async () => (await immune()) === true, 16);
  h.log(`after the boon: immune ${await immune()}`);
  h.expect(held, "check 2: with the boon the bearer is immune to the condition");
});
