// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import(
  "./xmm-monster-tarrasque-legendary-world-shaking-movement.json", { with: { type: "json" } })).default;
// The monster placed from its compendium actor; the legendary action is its own embedded item
// (Compendium.dnd-monster-manual.actors.Actor.mmTarrasque00000.Item.kBI2qYix7GyXmhaD), its one utility activity.
const CREATURE = "Compendium.dnd-monster-manual.actors.Actor.mmTarrasque00000";
const ITEM = "kBI2qYix7GyXmhaD";
const ACTIVITY = "g4W0ovZxBeUrZKb8";
const MEDIUM = "mmBanditCaptain0";
const LARGE = "mmOgre0000000000";
const ENGINE = "/modules/dnd5e-combat/scripts";

// covers: a Medium foe and a Large foe stand beside the tarrasque; the engine keeps the Large one out of the shock wave's reach,
// and the wave (its area laid over both foes, as the runner places the zone the engine would ask for) leaves the Medium foe
// Prone and the Large foe standing.
// Without the rule the engine counts both foes within reach (check 1 fails) and the item's Prone lands on both (check 3 fails).
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const cast = await h.cast({ creature: CREATURE }, { near: "Lanceur", disposition: -1 });
  const creature = cast?.creature;
  const foes = creature ? await h.cast({ medium: MEDIUM, large: LARGE }, { near: "Cible", disposition: 1 }) : null;
  const { medium, large } = foes ?? {};
  if (!creature || !medium || !large) { h.expect(false, "the creatures could not be placed"); return; }
  await h.pause(1000);

  // A free square touching the tarrasque for a foe of its own width, inside the scene, with no wall in between (any side).
  const beside = async (foe) => {
    const at = await ctx.position(creature);
    const spot = await h.script(`const g = canvas.scene.grid.size;
      const me = canvas.scene.tokens.get(${JSON.stringify(creature.id)});
      const from = { x: ${Number(at.x)}, y: ${Number(at.y)} }; const mw = me.width ?? 1;
      const t = canvas.scene.tokens.get(${JSON.stringify(foe.id)}); const w = t.width ?? 1;
      const rest = canvas.scene.tokens.contents.filter((o) => o.id !== t.id);
      const d = canvas.dimensions;
      const inside = (p) => p.x >= d.sceneX && p.y >= d.sceneY && p.x + w * g <= d.sceneX + d.sceneWidth
        && p.y + w * g <= d.sceneY + d.sceneHeight;
      const mid = (p, n) => ({ x: p.x + n * g / 2, y: p.y + n * g / 2 });
      const spots = [];
      for (let dx = -w; dx <= mw; dx++) for (let dy = -w; dy <= mw; dy++) {
        if (dx > -w && dx < mw && dy > -w && dy < mw) continue;
        spots.push({ x: from.x + dx * g, y: from.y + dy * g });
      }
      for (const c of spots) {
        if (!inside(c)) continue;
        if (rest.some((o) => o._source.x < c.x + w * g && c.x < o._source.x + (o.width ?? 1) * g
          && o._source.y < c.y + w * g && c.y < o._source.y + (o.height ?? 1) * g)) continue;
        if (["move", "sight"].some((type) => CONFIG.Canvas.polygonBackends[type]
          .testCollision(mid(from, mw), mid(c, w), { type, mode: "any" }))) continue;
        return c;
      }
      return null;`);
    if (!spot) return false;
    await ctx.call("move-token", { tokenId: foe.id, x: spot.x, y: spot.y, elevation: at.elevation ?? 0 });
    await h.pause(800);
    return true;
  };
  if (!(await beside(medium)) || !(await beside(large))) { h.expect(false, "the foes could not be placed beside the tarrasque"); return; }

  // 1. The engine's own reading of who the wave can reach: the Medium foe yes, the Large foe no.
  const reach = await h.script(`const El = await import("${ENGINE}/adapter/engine/eligibility.mjs");
    const me = canvas.scene.tokens.get(${JSON.stringify(creature.id)});
    const activity = me.actor.items.get(${JSON.stringify(ITEM)})?.system.activities.get(${JSON.stringify(ACTIVITY)});
    if (!activity) return null;
    return { medium: El.excludedByRule(activity, canvas.scene.tokens.get(${JSON.stringify(medium.id)})),
      large: El.excludedByRule(activity, canvas.scene.tokens.get(${JSON.stringify(large.id)})) };`);
  h.log(`out of reach: ${JSON.stringify(reach)}`);
  h.expect(reach?.medium === false && reach?.large === true,
    "check 1: the engine keeps the Medium foe within the wave's reach and puts the Large foe out of it");

  // 2-3. The wave: a utility use, read on the foes. The engine does not lay the emanation itself: without a zone it waits for the
  // template to be placed ("area of effect: waiting for the template to be placed") and nothing lands. The zone is laid by the
  // runner (`area`, which also tells the engine it is placed): one rectangle holding both foes' squares, inside the 60 ft wave.
  const a = await ctx.box(medium);
  const b = await ctx.box(large);
  const x = Math.min(a.x, b.x);
  const y = Math.min(a.y, b.y);
  const area = { shape: "rectangle", x, y, width: Math.max(a.x + a.width, b.x + b.width) - x,
    height: Math.max(a.y + a.height, b.y + b.height) - y };
  const used = await ctx.use({ tokenId: creature.id, itemId: ITEM, activityId: ACTIVITY,
    targetTokenIds: [medium.id, large.id], consume: false, area });
  if (used?.used === false || !used?.usageMessageId) {
    throw new Error(`the use of activity ${ACTIVITY} was refused (${used?.reason ?? used?.error ?? "no usage message"})`);
  }
  const down = await h.until(async () => h.hasStatus(medium, "prone"), 16);
  h.expect(down, "check 2: the shock wave leaves the Medium foe Prone");
  if (!down) return;
  await h.pause(3000);
  const largeDown = await h.hasStatus(large, "prone");
  h.log(`after the wave: medium prone ${down}, large prone ${largeDown}`);
  h.expect(!largeDown, "check 3: the Large foe in the same wave is not Prone");
});
