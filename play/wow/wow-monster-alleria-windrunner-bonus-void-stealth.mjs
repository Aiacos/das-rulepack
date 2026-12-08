// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./wow-monster-alleria-windrunner-bonus-void-stealth.json", { with: { type: "json" } })).default;
// The monster placed from its compendium actor; the feature is its own embedded item
// (Compendium.dnd-world-warcraft.actors.Actor.wowAlleriaWindf2.Item.vXySQ0leVImqpLcu), with a native teleport activity.
const CREATURE = ["Compendium.dnd-world-warcraft.actors.Actor.wowAlleriaWindf2", "wowAlleriaWindf2"];
const ITEM = "vXySQ0leVImqpLcu";
const ACTIVITY = "auHpV3odJmCfUhjB";
const GEOMETRY = `const s = canvas.scene; const r = s.dimensions.sceneRect;
  return { id: s.id, grid: s.grid.size, step: s.grid.distance, rect: { x: r.x, y: r.y, width: r.width, height: r.height },
    tokens: s.tokens.contents.map((t) => ({ id: t.id, x: t._source.x, y: t._source.y, w: t.width ?? 1, h: t.height ?? 1 })) };`;

// covers: in bright light the jump is refused; from a dark patch she lands on a dark square, and a lit square is refused.
// Without the rule the native teleport takes any free square in reach, lit or not.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const cast = await h.cast({ creature: CREATURE }, { near: "Lanceur", disposition: -1 });
  const alleria = cast?.creature;
  if (!alleria) { h.expect(false, "the creature could not be placed"); return; }
  await h.pause(1000);
  const reach = await h.script(`const a = ${h.actorOf(alleria)}?.items.get(${JSON.stringify(ITEM)})
    ?.system.activities.get(${JSON.stringify(ACTIVITY)}); return { value: Number(a?.teleport?.value) || 0, units: a?.teleport?.units ?? null,
    senses: ${h.actorOf(alleria)}?.system.attributes?.senses ?? null };`);
  const geo = await h.script(GEOMETRY);
  const p = await ctx.position(alleria);
  const grid = geo.grid;
  // A free square of her row, `dx` squares away, inside the scene and within the activity's reach.
  const free = (dx) => {
    const x = p.x + dx * grid;
    return x >= geo.rect.x && x + grid <= geo.rect.x + geo.rect.width && Math.abs(dx) * geo.step <= reach.value
      && !geo.tokens.some((t) => t.id !== alleria.id && x < t.x + t.w * grid && t.x < x + grid && p.y < t.y + t.h * grid && t.y < p.y + grid);
  };
  const near = [2, -2, 1, -1].find(free);
  const lit = [5, -5, 6, -6].find(free);
  h.log(`reach ${JSON.stringify(reach)}, near ${near}, lit ${lit}`);
  if (near === undefined || lit === undefined) { h.expect(false, "no free squares on her row within reach"); return; }
  const light = async () => (await ctx.engine("stealth", { tokenId: alleria.id })).light;
  const hop = (dx) => ctx.engine("teleport", { tokenId: alleria.id, itemId: ITEM, x: p.x + dx * grid, y: p.y });
  ctx.restore(() => ctx.call("move-token", { tokenId: alleria.id, x: p.x, y: p.y, elevation: 0 }).catch(() => {}));

  // 1. In bright light, a free square in reach is refused.
  const day = await light();
  const refused = await hop(near);
  h.log(`light at the start: ${day} (2 is bright) - teleport: ${JSON.stringify(refused).slice(0, 160)}`);
  h.expect(day === 2 && refused?.accepted === false, "check 1: standing in bright light, the teleport is refused");

  // Darkness four squares to each side of her, for the run; the squares five away stay lit.
  const region = await ctx.call("create-region", { sceneId: geo.id, name: "rulepack darkness", color: "#000000",
    shapes: [{ type: "rectangle", x: p.x - grid * 4, y: p.y - grid, width: grid * 9, height: grid * 3 }],
    behaviors: [{ type: "adjustDarknessLevel", name: "darkness", system: { mode: 0, modifier: 1 } }] });
  const regionId = region?.id ?? region?.regionId ?? region?.region?.id;
  ctx.restore(() => ctx.call("delete-scene-object", { type: "Region", objectId: regionId }).catch(() => {}));
  await h.pause(1500);

  // 2. From the dark patch to a dark square: accepted, and she stands there.
  const dark = await light();
  const into = await hop(near);
  await h.pause(800);
  const landed = await ctx.position(alleria);
  h.log(`light in the region: ${dark} - teleport: ${JSON.stringify(into).slice(0, 160)} - now at ${landed.x},${landed.y}`);
  h.expect(dark !== 2 && into?.accepted === true && landed.x === p.x + near * grid,
    "check 2: in darkness, the teleport to a dark square is accepted and she stands there");

  // 3. Back at the start (dark), a lit square in reach is refused.
  await ctx.call("move-token", { tokenId: alleria.id, x: p.x, y: p.y, elevation: 0 });
  await h.pause(800);
  const out = await hop(lit);
  h.log(`teleport to a lit square: ${JSON.stringify(out).slice(0, 160)}`);
  h.expect(out?.accepted === false, "check 3: from the darkness, the teleport to a lit square in reach is refused");
});
