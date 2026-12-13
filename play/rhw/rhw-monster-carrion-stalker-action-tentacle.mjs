// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./rhw-monster-carrion-stalker-action-tentacle.json", { with: { type: "json" } })).default;
// The monster is placed from its compendium actor; the tentacle is its own embedded item (the id at the end of the item uuid).
const CREATURE = "Compendium.dnd-ravenloft-horrors-within.actors.Actor.rhwCarrionStalke";
const TENTACLE = { itemId: "4tM280Qr1ZwMvON4", activityId: "x9PcL67HoLAIXKjt" };
const FOE = "mmBanditCaptain0";
const MARK = "rhw-carrion-stalker-attached";

// covers: a tentacle hit leaves the attachment mark on the foe; once the foe stands well away from the stalker, the mark is gone.
// Without the rule no mark is placed at all.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const cast = await h.cast({ creature: CREATURE }, { near: "Lanceur", disposition: -1 });
  const creature = cast?.creature;
  const others = creature ? await h.cast({ foe: FOE }, { near: "Cible", disposition: 1 }) : null;
  const foe = others?.foe;
  if (!creature || !foe) { h.expect(false, "the creatures could not be placed"); return; }
  await h.pause(1000);
  // The foe on a free square touching the stalker, with no wall in between (as the played cloaker scenario does).
  const at = await ctx.position(creature);
  const spot = await h.script(`const g = canvas.scene.grid.size;
    const me = canvas.scene.tokens.get(${JSON.stringify(creature.id)});
    const from = { x: ${Number(at.x)}, y: ${Number(at.y)} }; const mw = me.width ?? 1;
    const t = canvas.scene.tokens.get(${JSON.stringify(foe.id)}); const w = t.width ?? 1;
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
  if (!spot) { h.expect(false, "no free square beside the stalker"); return; }
  await ctx.call("move-token", { tokenId: foe.id, x: spot.x, y: spot.y, elevation: at.elevation ?? 0 });
  await h.pause(800);

  // The engine's mark of the rule, read on the foe's own actor.
  const marks = async () => Number(await h.script(`return (${h.actorOf(foe)}?.effects ?? [])
    .filter((e) => !e.disabled && e.getFlag("dnd5e-combat", "mark") === ${JSON.stringify(MARK)}).length;`)) || 0;

  // 1. A tentacle hit leaves the attachment mark on the foe.
  if (!await h.useUntil("hit", { caster: creature, ...TENTACLE, targets: [foe], consume: false }, foe)) return;
  const placed = await h.until(async () => (await marks()) === 1, 12);
  h.log(`after the hit: attachment marks on the foe ${await marks()}`);
  h.expect(placed, "check 1: a tentacle hit leaves the attachment mark on the foe");
  if (!placed) return;

  // 2. The foe is moved to a free square at least four squares from the stalker: the mark is gone.
  const far = await h.script(`const g = canvas.scene.grid.size;
    const me = canvas.scene.tokens.get(${JSON.stringify(creature.id)}); const mw = me.width ?? 1;
    const t = canvas.scene.tokens.get(${JSON.stringify(foe.id)}); const w = t.width ?? 1;
    const rest = canvas.scene.tokens.contents.filter((o) => o.id !== t.id);
    const d = canvas.scene.dimensions;
    for (const n of [4, 5, 6, 7, 8]) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const c = { x: me._source.x + dx * (mw + n) * g, y: me._source.y + dy * (mw + n) * g };
      if (c.x < d.sceneX || c.y < d.sceneY || c.x + w * g > d.sceneX + d.sceneWidth || c.y + w * g > d.sceneY + d.sceneHeight) continue;
      if (rest.some((o) => o._source.x < c.x + w * g && c.x < o._source.x + (o.width ?? 1) * g
        && o._source.y < c.y + w * g && c.y < o._source.y + (o.height ?? 1) * g)) continue;
      return c;
    }
    return null;`);
  if (!far) { h.expect(false, "no free square away from the stalker"); return; }
  await ctx.call("move-token", { tokenId: foe.id, x: far.x, y: far.y, elevation: at.elevation ?? 0 });
  const gone = await h.until(async () => (await marks()) === 0, 12);
  h.log(`after the move away: attachment marks on the foe ${await marks()}`);
  h.expect(gone, "check 2: apart from the stalker, the foe no longer carries the attachment mark");
});
