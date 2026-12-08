// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./fraif-monster-spirit-dragon-wyrmling-action-time-warping-breath.json", { with: { type: "json" } })).default;
// The monster is placed from its compendium actor; the breath is its own embedded item
// (Compendium.dnd-adventures-faerun.actors.Actor.aifSpiritDragonW.Item.fhCQRM6BzKY0CRdG).
const CREATURE = "Compendium.dnd-adventures-faerun.actors.Actor.aifSpiritDragonW";
const ITEM = "fhCQRM6BzKY0CRdG";
const ACTIVITY = "JJX4hXDBxdXpYfCG";
const EFFECT = "RDFyIpsBxk9cVJIE";
const FOE = "mmBanditCaptain0";

// covers: a first breath slows one bandit captain; a second breath over it and a fresh captain spares the slowed one
// (no save) while the fresh one rolls its save. Without the rule the slowed captain would roll a save again.
export default handWritten(json, async (h) => {
  const cast = await h.cast({ creature: CREATURE }, { near: "Lanceur", disposition: 1 });
  const wyrmling = cast?.creature;
  const others = wyrmling ? await h.cast({ first: FOE, second: FOE }, { near: "Cible", disposition: -1 }) : null;
  const { first, second } = others ?? {};
  if (!wyrmling || !first || !second) { h.expect(false, "the creatures could not be placed"); return; }
  for (const t of [first, second]) await h.setHp(t, 100);
  await h.pause(1000);

  // The slowing effect a failed save leaves: a copy of the item's own effect, told by its name.
  const name = await h.script(`const item = ${h.actorOf(wyrmling)}?.items.get(${JSON.stringify(ITEM)});
    return item?.effects.get(${JSON.stringify(EFFECT)})?.name ?? null;`);
  const placed = await h.fresh(first);
  const slowed = async () => (await placed()).some((e) => e.name === name);

  // First breath, laid over the first captain's square only, repeated until it fails its save.
  const one = { shape: "rectangle", ...(await h.ctx.box(first)) };
  const done = await h.useUntil("failedSave", { caster: wyrmling, itemId: ITEM, activityId: ACTIVITY, targets: [first],
    consume: false, area: one }, first);
  const on = !!done && (await h.until(slowed, 8));
  h.expect(!!name && on, "check 1: the first captain fails its save and is slowed by the breath");
  if (!on) return;

  // Second breath over both captains: one rectangle holding both squares.
  const a = await h.ctx.box(first);
  const b = await h.ctx.box(second);
  const x = Math.min(a.x, b.x);
  const y = Math.min(a.y, b.y);
  const both = { shape: "rectangle", x, y, width: Math.max(a.x + a.width, b.x + b.width) - x,
    height: Math.max(a.y + a.height, b.y + b.height) - y };
  const again = await h.use({ caster: wyrmling, itemId: ITEM, activityId: ACTIVITY, targets: [first, second], consume: false,
    area: both });
  await h.pause(2000);

  const r1 = again.of(first);
  h.log(`first: unaffected ${JSON.stringify(r1?.unaffected ?? null)}, save ${JSON.stringify(r1?.save?.total ?? null)}`);
  h.expect(!!r1 && !!r1.unaffected && (r1?.save?.total ?? null) === null,
    "check 2: the captain already slowed is left out of the second breath (no save)");

  const r2 = again.of(second);
  h.log(`second: outcome ${again.outcome(second) ?? "none"}`);
  h.expect(!!r2 && !r2.unaffected && ["failedSave", "savedSave"].includes(again.outcome(second)),
    "check 3: the fresh captain rolls its save against the second breath");
});
