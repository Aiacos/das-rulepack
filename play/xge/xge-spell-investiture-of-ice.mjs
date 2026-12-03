// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./xge-spell-investiture-of-ice.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.world.ddb-base-world-ddb-spells.Item.ddbInvesOfIce14I";
const CONE = "ddbInvestIceCone";
const SLOW = "WKqg3E2XlS5cOF63";
const FOE = "mmBanditCaptain0";

// covers: a foe that fails the cone's save carries the slow through its own turn, and loses it when the caster's turn returns.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const caster = await h.caster();
  const foe = await h.target(FOE);
  if (!caster || !foe) { h.expect(false, "the creatures could not be placed"); return; }
  const itemId = await h.give(caster, ITEM, { spell: true });

  // The ending is read in a combat: the effect must be placed while it runs (the engine notes the turn of its placement).
  if (!(await h.combat(caster, foe))) return;
  if (!(await h.casterTurn(caster))) { h.expect(false, "check 1: the caster's turn never came back"); return; }

  // The cone is laid over the foe's square and used until the foe fails its save.
  const use = { caster, itemId, activityId: CONE, targets: [foe], consume: false,
    area: { shape: "rectangle", ...(await ctx.box(foe)) } };
  const done = await h.useUntil("failedSave", use, foe);
  if (!done) return;
  if (done.used?.regionId) {
    ctx.restore(() => ctx.call("delete-scene-object", { type: "Region", objectId: done.used.regionId }).catch(() => {}));
  }
  await h.pause(800);

  // What this use left on the foe from the lent item: the slow (item effect SLOW; the misses' leftovers were removed).
  const placed = (await h.effectsFrom(foe, itemId)).filter((e) => !e.disabled);
  h.log(`after the failed save (item effect ${SLOW} expected): ${placed.map((e) => `${e.name} (${e._id ?? e.id})`).join(", ") || "nothing"}`);
  h.expect(placed.length > 0, "check 1: the failed save leaves the slow on the foe");
  if (!placed.length) return;
  const ids = new Set(placed.map((e) => e._id ?? e.id));
  const present = async () => (await h.effects(foe)).some((e) => ids.has(e._id ?? e.id));

  // The foe's own turn begins: the slow still holds.
  await h.nextTurn();
  h.expect(await present(), "check 2: the slow is still on the foe during its own turn");

  // The caster's next turn begins: the slow is removed (not merely suspended).
  await h.nextTurn();
  const gone = await h.until(async () => !(await present()), 10);
  h.log(`at the caster's next turn: ${gone ? "removed" : "still there"}`);
  h.expect(gone, "check 3: the slow is removed when the caster's next turn starts");
});
