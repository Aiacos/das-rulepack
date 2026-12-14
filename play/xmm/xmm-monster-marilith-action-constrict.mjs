// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import(
  "./xmm-monster-marilith-action-constrict.json", { with: { type: "json" } })).default;
const CREATURE = "mmMarilith000000";
const ITEM = "mmConstrict00000";
const ACTIVITY = "IgOMjRxAt7UISkJq";
// A Medium creature the feature may take, and a Large one it may not (the data allows Large).
const ALLOWED = "mmBanditCaptain0";
const REFUSED = "mmOgre0000000000";

export default handWritten(json, async (h) => {
  const { ctx } = h;
  const cast = await h.cast({ creature: CREATURE }, { near: "Lanceur", disposition: -1 });
  const creature = cast?.creature;
  const others = creature ? await h.cast({ allowed: ALLOWED, refused: REFUSED }, { near: "Cible", disposition: -1 }) : null;
  const { allowed, refused } = others ?? {};
  if (!creature || !allowed || !refused) { h.expect(false, "the creatures could not be placed"); return; }
  await h.pause(1000);
  // Each one is moved to a free square touching the creature (tokens of any size), inside the scene, no wall in between.
  const beside = (token) => h.script(`const g = canvas.scene.grid.size; const d = canvas.dimensions;
    const me = canvas.scene.tokens.get(${JSON.stringify(token.id)});
    const host = canvas.scene.tokens.get(${JSON.stringify(creature.id)});
    const at = { x: host._source.x, y: host._source.y }; const W = host.width ?? 1, H = host.height ?? 1;
    const w = me.width ?? 1, hh = me.height ?? 1;
    const rest = canvas.scene.tokens.contents.filter((t) => t.id !== me.id);
    const centre = (p, a, b) => ({ x: p.x + a * g / 2, y: p.y + b * g / 2 });
    const spots = [];
    for (let dx = -w; dx <= W; dx++) for (let dy = -hh; dy <= H; dy++) {
      const touching = (dx === -w || dx === W || dy === -hh || dy === H);
      if (touching) spots.push([dx, dy]);
    }
    spots.sort((a, b) => (Math.abs(a[1]) - Math.abs(b[1])) || (b[0] - a[0]));
    for (const [dx, dy] of spots) {
      const c = { x: at.x + dx * g, y: at.y + dy * g };
      if (c.x < d.sceneX || c.y < d.sceneY || c.x + w * g > d.sceneX + d.sceneWidth || c.y + hh * g > d.sceneY + d.sceneHeight) continue;
      if (rest.some((o) => o._source.x < c.x + w * g && c.x < o._source.x + (o.width ?? 1) * g
        && o._source.y < c.y + hh * g && c.y < o._source.y + (o.height ?? 1) * g)) continue;
      if (["move", "sight"].some((type) => CONFIG.Canvas.polygonBackends[type]
        .testCollision(centre(at, W, H), centre(c, w, hh), { type, mode: "any" }))) continue;
      return c;
    }
    return null;`);
  const elevation = (await ctx.position(creature))?.elevation ?? 0;
  for (const token of [allowed, refused]) {
    const spot = await beside(token);
    if (!spot) { h.expect(false, "no free square beside the creature"); return; }
    await ctx.call("move-token", { tokenId: token.id, x: spot.x, y: spot.y, elevation });
    await h.pause(800);
  }
  // The Large creature: the use leaves it out entirely (no save, no damage, no grapple), whatever its save would have been.
  await h.setHp(refused, 200);
  const no = await h.use({ caster: creature, itemId: ITEM, activityId: ACTIVITY, targets: [refused], consume: false });
  await h.pause(2500);
  const spared = no.of(refused);
  const refusedHp = await h.hp(refused);
  const refusedHeld = await h.hasStatus(refused, "grappled");
  h.log(`refused target: unaffected ${JSON.stringify(spared?.unaffected ?? null)}, save ${JSON.stringify(spared?.save ?? null)},`
    + ` hit points ${refusedHp}, grappled ${refusedHeld}`);
  h.expect(!!spared?.unaffected && refusedHp === 200 && !refusedHeld, "check 1: a Large creature is left unaffected");

  // The Medium creature: on a failed save it takes the damage, grappled and restrained.
  const yes = await h.useUntil("failedSave", { caster: creature, itemId: ITEM, activityId: ACTIVITY, targets: [allowed],
    consume: false }, allowed);
  await h.pause(2500);
  const hp = await h.hp(allowed);
  h.log(`allowed target: hit points ${hp}`);
  h.expect(!!yes && hp < 100, "check 2: a Medium creature that fails the save takes the damage");
  h.expect(!!yes && (await h.hasStatus(allowed, "grappled")) && (await h.hasStatus(allowed, "restrained")), "check 3: the Medium creature that failed is grappled and restrained");
});
