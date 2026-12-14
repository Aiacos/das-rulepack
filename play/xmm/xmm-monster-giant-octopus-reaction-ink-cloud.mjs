// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import(
  "./xmm-monster-giant-octopus-reaction-ink-cloud.json", { with: { type: "json" } })).default;
// The monster is placed from its actor (Compendium.dnd-monster-manual.actors.Actor.mmGiantOctopus00); the reaction is its own
// embedded item (Compendium.dnd-monster-manual.actors.Actor.mmGiantOctopus00.Item.mmInkCloud000000).
const CREATURE = "mmGiantOctopus00";
const ITEM = "mmInkCloud000000";
const ACTIVITY = "1MiIPcVuCpfgBIkS";
// The region's state: still on the scene, and the world time it is due to end.
const ZONE = (regionId) => `const r = canvas.scene.regions.get(${JSON.stringify(regionId)});
  return { alive: !!r, expiresAt: r?.getFlag("dnd5e-combat", "expiresAt") ?? null, now: game.time.worldTime };`;

// covers: the ink cube laid around the octopus is timed for one minute, cuts sight of the octopus, and goes when the minute is over.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const caster = await h.caster();
  const cast = await h.cast({ creature: CREATURE }, { near: "Cible", disposition: -1 });
  const octopus = cast?.creature;
  if (!caster || !octopus) { h.expect(false, "the creatures could not be placed"); return; }
  await h.pause(1000);
  // Afterwards: the world's clock back where it was, and the zone removed if it is still there.
  const t0 = (await ctx.engine("advanceTime", { seconds: 0 })).worldTime;
  let regionId = null;
  ctx.restore(async () => {
    const now = (await ctx.engine("advanceTime", { seconds: 0 })).worldTime;
    if (now !== t0) await ctx.engine("advanceTime", { seconds: t0 - now });
    if (regionId) await ctx.call("delete-scene-object", { type: "Region", objectId: regionId }).catch(() => {});
  });

  // The 10-foot cube centred on the octopus, laid by its reaction used directly (no damage taken: the use is the subject).
  const grid = await ctx.gridSize();
  const feet = await h.script("return canvas.scene.grid.distance;");
  const side = (10 / Number(feet)) * grid;
  const box = await ctx.box(octopus);
  const cx = box.x + box.width / 2;
  const cy = box.y + box.height / 2;
  const used = await ctx.use({ tokenId: octopus.id, itemId: ITEM, activityId: ACTIVITY, targetTokenIds: [], consume: false,
    usageConfig: { create: { measuredTemplate: false } },
    area: { shape: "rectangle", x: cx - side / 2, y: cy - side / 2, width: side, height: side } });
  if (used?.used === false || !used?.usageMessageId) {
    throw new Error(`the use of activity ${ACTIVITY} was refused (${used?.reason ?? used?.error ?? "no usage message"})`);
  }
  regionId = used.regionId ?? null;
  let zone0 = null;
  if (regionId) await h.until(async () => (zone0 = await h.script(ZONE(regionId)))?.expiresAt !== null, 12);
  h.log(`pose: region ${regionId ?? "none"}, ${JSON.stringify(zone0)}`);
  const left = Number(zone0?.expiresAt) - Number(zone0?.now);
  h.expect(!!regionId && zone0?.alive === true && left > 0 && left <= 60,
    "check 1: the ink zone is due to end within one minute of world time");
  if (!regionId) return;

  // The caster, outside the cube, looks at the octopus inside it.
  await h.pause(1500);
  const rows = (await ctx.engine("visionMatrix", { observerIds: [caster.id], targetIds: [octopus.id], screen: false }))?.rows ?? [];
  const look = rows.find((r) => r.observerId === caster.id && r.targetId === octopus.id) ?? null;
  h.log(`caster -> octopus: blocked ${JSON.stringify(look?.rules?.blocked ?? null)}, sees ${look?.rules?.sees}`);
  h.expect((look?.rules?.blocked ?? []).includes("fog"), "check 2: the ink cuts the caster's sight of the octopus inside it");

  // A minute and a second of world time later, the zone is gone.
  await ctx.engine("advanceTime", { seconds: 61 });
  let zone1 = null;
  await h.until(async () => (zone1 = await h.script(ZONE(regionId)))?.alive === false, 12);
  h.log(`after one minute: ${JSON.stringify(zone1)}`);
  h.expect(zone1?.alive === false, "check 3: once the minute has passed the ink zone is removed");
});
