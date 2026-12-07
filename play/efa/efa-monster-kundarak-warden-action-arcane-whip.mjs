// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./efa-monster-kundarak-warden-action-arcane-whip.json", { with: { type: "json" } })).default;
const CREATURE = ["Compendium.dnd-forge-artificer.actors.Actor.efaKundarakWarde", "efaKundarakWarde"];
const ITEM = "FbsMcR48cEN40KB5";
const ATTACK = "jqha9hEqYGG3JYQh";
const MEDIUM = "mmBanditCaptain0";
const LARGE = "mmOgre0000000000";
// covers: the warden's base whip attack hits a Medium foe, who is knocked Prone, then hits a Large foe, who is hurt but stays
// standing. Without the rule the item's Prone effect lands on the Large foe too (check 3 fails). Hits are repeated until they
// land (useUntil), so nothing rests on one roll.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const cast = await h.cast({ creature: CREATURE }, { near: "Lanceur", disposition: 1 });
  const creature = cast?.creature;
  if (!creature) { h.expect(false, "the warden could not be placed"); return; }
  await h.pause(1000);

  // A free square touching the warden for a foe of its own width, inside the scene, with no wall in between; the foe is moved there.
  const besideWarden = async (foe) => {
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
  const whip = (foe) => ({ caster: creature, itemId: ITEM, activityId: ATTACK, targets: [foe], consume: false });

  // 1. A Medium foe: the hit knocks it Prone (the item's own effect; the size gate holds).
  const medium = (await h.cast({ medium: MEDIUM }, { near: "Cible", disposition: -1 }))?.medium;
  if (!medium || !(await besideWarden(medium))) { h.expect(false, "the Medium foe could not be placed beside the warden"); return; }
  const first = await h.useUntil("hit", whip(medium), medium);
  if (!first) return;
  await h.until(async () => h.hasStatus(medium, "prone"), 12);
  h.expect(await h.hasStatus(medium, "prone"), "check 1: the whip hit leaves a Medium foe Prone");

  // 2-3. A Large foe: the hit hurts it, and it is not knocked Prone.
  const large = (await h.cast({ large: LARGE }, { near: "Cible", disposition: -1 }))?.large;
  if (!large || !(await besideWarden(large))) { h.expect(false, "the Large foe could not be placed beside the warden"); return; }
  const second = await h.useUntil("hit", whip(large), large);
  if (!second) return;
  await h.until(async () => (await h.hp(large)) < 100, 12);
  const left = await h.hp(large);
  h.log(`Large foe after the hit: ${left} hit points`);
  h.expect(left < 100, "check 2: the whip hit on the Large foe resolved (it lost hit points)");
  await h.pause(3000);
  const lines = (await ctx.engineLog()).filter((l) => /condition not met/.test(l));
  h.log(`engine lines on the gate: ${JSON.stringify(lines.slice(-2).map((l) => l.slice(0, 160)))}`);
  h.expect(!(await h.hasStatus(large, "prone")), "check 3: the Large foe is not knocked Prone by the whip hit");
});
