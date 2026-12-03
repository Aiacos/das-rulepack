// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./xge-spell-druid-grove.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.world.ddb-base-world-ddb-spells.Item.ddbDruidGrove14I";
const ACTIVITY = "utilityDruidGrov";
// covers: the grove's fog zone, laid over a creature, triples the movement cost there and cuts sight both ways between the
// creature inside and the caster outside.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const caster = await h.caster();
  const target = await h.target("mmBanditCaptain0");
  if (!target) return;
  const itemId = await h.give(caster, ITEM, { spell: true });
  const grid = await ctx.gridSize();
  let regionId = null;
  ctx.restore(async () => {
    if (regionId) await ctx.call("delete-scene-object", { type: "Region", objectId: regionId }).catch(() => {});
  });

  // The fog is laid over the creature's square and one square around it; the engine's own mouse placement is turned off.
  const box = await ctx.box(target);
  const used = await ctx.use({ tokenId: caster.id, itemId, activityId: ACTIVITY, targetTokenIds: [], consume: false,
    usageConfig: { create: { measuredTemplate: false } },
    area: { shape: "rectangle", x: box.x - grid, y: box.y - grid, width: box.width + 2 * grid, height: box.height + 2 * grid } });
  if (used?.used === false || !used?.usageMessageId) {
    throw new Error(`the use of activity ${ACTIVITY} was refused (${used?.reason ?? used?.error ?? "no usage message"})`);
  }
  regionId = used?.regionId ?? null;
  if (!regionId) { h.expect(false, "check 1: the fog zone could not be laid"); return; }

  // The movement cost behaviour is added by the engine on the region's creation.
  let cost = null;
  await h.until(async () => {
    const region = (await ctx.call("get-scene-object", { type: "Region", objectId: regionId }))?.data ?? null;
    h.log(`zone behaviors: ${(region?.behaviors ?? []).map((b) => b.type).join(", ")}`);
    cost = (region?.behaviors ?? []).find((b) => b.type === "modifyMovementCost") ?? null;
    return !!cost;
  }, 12);
  h.log(`cost ${JSON.stringify(cost?.system?.difficulties ?? null)}`);
  h.expect(cost?.system?.difficulties?.walk === 3, "check 1: moving through the fog costs three times the distance");

  await h.pause(1500);
  const rows = (await ctx.engine("visionMatrix", { observerIds: [caster.id, target.id], targetIds: [caster.id, target.id],
    screen: false }))?.rows ?? [];
  const out = rows.find((r) => r.observerId === caster.id && r.targetId === target.id) ?? null;
  const inside = rows.find((r) => r.observerId === target.id && r.targetId === caster.id) ?? null;
  h.log(`caster -> creature: blocked ${JSON.stringify(out?.rules?.blocked ?? null)}, sees ${out?.rules?.sees}`);
  h.log(`creature -> caster: blocked ${JSON.stringify(inside?.rules?.blocked ?? null)}, sees ${inside?.rules?.sees}`);
  h.expect((out?.rules?.blocked ?? []).includes("fog"), "check 2: the caster's sight of the creature in the fog is cut by it");
  h.expect((inside?.rules?.blocked ?? []).includes("fog"), "check 3: the creature in the fog cannot see out through it");
});
