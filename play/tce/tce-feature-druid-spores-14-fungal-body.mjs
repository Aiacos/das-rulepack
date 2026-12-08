// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./tce-feature-druid-spores-14-fungal-body.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.dnd-tashas-cauldron.tcoe-character-options.Item.tcoespoFungalBod";
const GRANTED = ["blinded", "deafened", "frightened", "poisoned"];

// covers: holding the feature (whose data carries no effect) gives its bearer immunity to the four conditions, read on the
// actor's traits.
export default handWritten(json, async (h) => {
  const bearer = await h.caster();
  if (!bearer) { h.expect(false, "the caster could not be placed"); return; }
  const immune = async () => (await h.script(`return [...(${h.actorOf(bearer)}?.system.traits.ci.value ?? [])];`)) ?? [];

  const before = await immune();
  h.log(`condition immunities before: ${JSON.stringify(before)}`);
  if (GRANTED.every((s) => before.includes(s))) {
    h.expect(false, "the caster is already immune to all four conditions: nothing could be checked");
    return;
  }

  await h.give(bearer, ITEM);
  const granted = await h.until(async () => {
    const now = await immune();
    return GRANTED.every((s) => now.includes(s));
  }, 16);
  h.log(`condition immunities with the feature: ${JSON.stringify(await immune())}`);
  h.expect(granted, "check 1: holding the feature makes the bearer immune to Blinded, Deafened, Frightened and Poisoned");
});
