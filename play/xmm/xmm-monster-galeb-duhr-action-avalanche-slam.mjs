// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./xmm-monster-galeb-duhr-action-avalanche-slam.json", { with: { type: "json" } })).default;
// The monster is placed from its actor (Compendium.dnd-monster-manual.actors.Actor.mmGalebDuhr00000), its own feature used
// (Compendium.dnd-monster-manual.actors.Actor.mmGalebDuhr00000.Item.mmAvalancheSlam0).
const CREATURE = "mmGalebDuhr00000";
const ITEM = "mmAvalancheSlam0";
const BASE = "RGsNfG12GpGcodD5";
const CHARGE = "M8ntOH8iSnEUaYhj";

export default handWritten(json, async (h) => {
  const { ctx } = h;
  const cast = await h.cast({ creature: CREATURE }, { near: "Lanceur", disposition: -1 });
  const creature = cast?.creature;
  const target = await h.target("mmBanditCaptain0");
  if (!creature || !target) { h.expect(false, "the creature and its target could not be placed"); return; }
  await h.pause(1000);
  // The slam reaches 5 feet: the target is moved to a free square beside the creature, with no wall in between.
  const at = await ctx.position(creature);
  const spot = await h.script(`const g = canvas.scene.grid.size;
    const me = canvas.scene.tokens.get(${JSON.stringify(creature.id)});
    const from = { x: ${Number(at.x)}, y: ${Number(at.y)} }; const mw = me.width ?? 1;
    const t = canvas.scene.tokens.get(${JSON.stringify(target.id)}); const w = t.width ?? 1;
    const rest = canvas.scene.tokens.contents.filter((o) => o.id !== t.id);
    const mid = (p, n) => ({ x: p.x + n * g / 2, y: p.y + n * g / 2 });
    const spots = [];
    for (let dx = -w; dx <= mw; dx++) for (let dy = -w; dy <= mw; dy++) {
      if (dx > -w && dx < mw && dy > -w && dy < mw) continue;
      spots.push({ x: from.x + dx * g, y: from.y + dy * g });
    }
    for (const c of spots) {
      if (rest.some((o) => o._source.x < c.x + w * g && c.x < o._source.x + (o.width ?? 1) * g
        && o._source.y < c.y + w * g && c.y < o._source.y + (o.height ?? 1) * g)) continue;
      if (["move", "sight"].some((type) => CONFIG.Canvas.polygonBackends[type]
        .testCollision(mid(from, mw), mid(c, w), { type, mode: "any" }))) continue;
      return c;
    }
    return null;`);
  if (!spot) { h.expect(false, "no free square beside the creature"); return; }
  await ctx.call("move-token", { tokenId: target.id, x: spot.x, y: spot.y, elevation: at.elevation ?? 0 });
  await h.pause(1000);
  const prone = async () => (await h.script(`return Array.from(${h.actorOf(target)}?.statuses ?? []);`) ?? []).includes("prone");

  // The plain slam (the creature has not moved: no charge) hits: the target stays on its feet.
  const plain = await h.useUntil("hit", { caster: creature, itemId: ITEM, activityId: BASE, targets: [target], consume: false },
    target);
  await h.pause(3500);
  const afterPlain = await prone();
  h.expect(!!plain && !afterPlain, "check 1: a hit with the plain slam does not knock the target Prone");
  if (!plain || afterPlain) return;

  // The charge variant hits a Medium target: it is knocked Prone.
  const charged = await h.useUntil("hit", { caster: creature, itemId: ITEM, activityId: CHARGE, targets: [target],
    consume: false }, target);
  const down = !!charged && (await h.until(prone, 10));
  h.expect(down, "check 2: a hit with the charge variant knocks a Large or smaller target Prone");
});
