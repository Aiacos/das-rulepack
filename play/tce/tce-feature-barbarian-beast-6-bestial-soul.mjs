// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./tce-feature-barbarian-beast-6-bestial-soul.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.dnd-tashas-cauldron.tcoe-character-options.Item.tcoebeaBestialSo";
const ADAPT = "Ib7XC3eYgfZA5Ovv";
const AQUATIC = "CgjFC0BXGqeW5dUL";
const OPTIONS = ["CgjFC0BXGqeW5dUL", "YQFHCSrTE8Ljoj7n", "3IYBkzHRJlIVk3aK"];

// covers: the rest activity asks which adaptation; answered with the aquatic one, only that effect is placed, the barbarian's
// swim speed equals its walking speed, and the effect ends at the next short rest.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const barbarian = await h.caster();
  if (!barbarian) { h.expect(false, "the barbarian could not be found"); return; }
  const actor = h.actorOf(barbarian);
  const itemId = await h.give(barbarian, ITEM);
  await h.pause(1000);
  const item = `${actor}.items.get(${JSON.stringify(itemId)})`;
  // The three effect names, and the place of the aquatic one among the activity's own effects (the order of the engine's question).
  const info = await h.script(`const it = ${item}; const act = it?.system.activities.get(${JSON.stringify(ADAPT)});
    const own = Array.from(act?.applicableEffects ?? []).map((e) => e?.id ?? e?._id ?? null);
    const ids = own.length ? own : Array.from(act?.effects ?? []).map((e) => e?._id ?? e?.effect?.id ?? null);
    return { names: ${JSON.stringify(OPTIONS)}.map((id) => it?.effects.get(id)?.name ?? null),
      pick: ids.indexOf(${JSON.stringify(AQUATIC)}), walk: ${actor}.system.attributes.movement.walk ?? null,
      swim: ${actor}.system.attributes.movement.swim ?? 0 };`);
  h.log(`effects ${JSON.stringify(info?.names)}, aquatic option ${info?.pick}, walk ${info?.walk}, swim before ${info?.swim}`);
  if (!info || info.names.some((n) => !n) || info.pick < 0 || !(Number(info.walk) > 0)) {
    h.expect(false, "the item's effects or the barbarian's speed could not be read"); return;
  }
  const placed = await h.fresh(barbarian);
  const adaptations = async () => (await placed()).filter((e) => info.names.includes(e.name));

  // The adaptation used (a utility with nothing to resolve: read on the barbarian), the engine's question answered meanwhile.
  let asking = true;
  const answering = (async () => { while (asking) await h.answer(info.pick, 2); })();
  await ctx.use({ tokenId: barbarian.id, itemId, activityId: ADAPT, targetTokenIds: [barbarian.id], consume: false });
  const came = await h.until(async () => (await adaptations()).length > 0, 20);
  await h.pause(2000);
  asking = false;
  await answering;
  const got = await adaptations();
  h.log(`placed: ${JSON.stringify(got.map((e) => e.name))}`);
  h.expect(came && got.length === 1 && got[0].name === info.names[0],
    "check 1: only the chosen adaptation (aquatic) is placed, not all three");

  // Check 2: the aquatic adaptation gives a swim speed equal to the walking speed.
  const swim = await h.script(`return ${actor}.system.attributes.movement.swim ?? 0;`);
  h.log(`swim speed now ${swim}, walk ${info.walk}`);
  h.expect(Number(info.swim) < Number(info.walk) && Number(swim) === Number(info.walk),
    "check 2: the barbarian's swim speed now equals its walking speed");

  // Check 3: the placed effect ends at the barbarian's next short rest.
  const expiry = await h.script(`return ${actor}.effects.find((e) => e.name === ${JSON.stringify(info.names[0])}
    && !e.transfer)?.duration?.expiry ?? null;`);
  h.log(`expiry of the placed effect: ${expiry}`);
  h.expect(expiry === "shortRest", "check 3: the placed adaptation is set to end at the next short rest");
});
