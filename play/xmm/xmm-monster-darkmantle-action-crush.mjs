// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./xmm-monster-darkmantle-action-crush.json", { with: { type: "json" } })).default;
// The darkmantle placed from its compendium actor; the feature is its own embedded item (the id at the end of the item uuid),
// used on the placed actor.
const CREATURE = "Compendium.dnd-monster-manual.actors.Actor.mmDarkmantle0000";
const ITEM = "mmCrush000000000";
const ATTACK = "JAaa1Dvp2A9kH7cI";
const FOE = "mmBanditCaptain0";
// covers: the darkmantle's hit leaves the item's Blinded cover on a Medium foe; the engine then offers the foe an action to end
// it with a DC 13 Strength (Athletics) check, and the attempt is repeated until one succeeds and the cover is gone. Without the
// rule the engine offers the foe nothing to end (no ending listed, no escape line, the cover stays).
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const cast = await h.cast({ creature: CREATURE }, { near: "Lanceur", disposition: -1 });
  const creature = cast?.creature;
  const others = creature ? await h.cast({ foe: FOE }, { near: "Cible", disposition: 1 }) : null;
  const foe = others?.foe;
  if (!creature || !foe) { h.expect(false, "the creatures could not be placed"); return; }
  await h.pause(1000);
  // The foe stands within the attack's reach: a free square touching the darkmantle, with no wall in between.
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
      if (c.x < 0 || c.y < 0 || c.x + w * g > canvas.dimensions.width || c.y + w * g > canvas.dimensions.height) continue;
      if (rest.some((o) => o._source.x < c.x + w * g && c.x < o._source.x + (o.width ?? 1) * g
        && o._source.y < c.y + w * g && c.y < o._source.y + (o.height ?? 1) * g)) continue;
      if (["move", "sight"].some((type) => CONFIG.Canvas.polygonBackends[type]
        .testCollision(mid(from, mw), mid(c, w), { type, mode: "any" }))) continue;
      return c;
    }
    return null;`);
  if (!spot) { h.expect(false, "no free square beside the darkmantle"); return; }
  await ctx.call("move-token", { tokenId: foe.id, x: spot.x, y: spot.y, elevation: at.elevation ?? 0 });
  await h.pause(800);

  const idOf = (e) => e?._id ?? e?.id;
  // The item's Blinded cover on the foe (the item's other effect, if the use places it too, is not counted).
  const covering = async () => (await h.effectsFrom(foe, ITEM)).filter((e) => !e.disabled && (e.statuses ?? []).includes("blinded"));

  // 1. The attack is used until it hits: the item's own cover effect (Blinded) is placed on the foe.
  const hit = await h.useUntil("hit", { caster: creature, itemId: ITEM, activityId: ATTACK, targets: [foe], consume: false }, foe);
  if (!hit) return;
  await h.until(async () => (await covering()).length > 0, 12);
  const placed = await covering();
  h.log(`hit: cover effects of the item on the foe: ${JSON.stringify(placed.map((e) => ({ id: idOf(e), name: e.name, statuses: e.statuses })))}`);
  h.expect(placed.length === 1 && (await h.hasStatus(foe, "blinded")), "check 1: the hit leaves the cover (Blinded) on the foe");
  if (!placed.length) return;

  // 2. The engine lists the cover among what the foe's own action can end, with the DC 13 check.
  const offered = await ctx.engine("endings", { tokenId: foe.id });
  h.log(`endings offered to the foe: ${JSON.stringify(offered)}`);
  h.expect((offered?.own ?? []).some((e) => e.roll === "check" && Number(e.dc) === 13),
    "check 2: the foe is offered an action to end the cover with a DC 13 check");

  // 3. The foe tries (the engine's Escape) until a check succeeds (a check is random: at most 20 tries); the success, rolled
  // against DC 13, removes the cover and its Blinded condition.
  let freed = false;
  let success = false;
  for (let n = 0; n < 20 && !freed; n++) {
    await ctx.engine("actionEnd", { tokenId: foe.id }, { timeoutMs: 30000 });
    await h.pause(2500);
    const results = (await ctx.engineLog()).filter((l) => /break(?:s)? free of .*vs DC \d+/.test(l));
    const left = (await covering()).length;
    h.log(`attempt ${n + 1}: last result ${JSON.stringify(results.at(-1)?.slice(0, 160) ?? null)}, cover left: ${left}`);
    if (left === 0) {
      freed = true;
      success = results.some((l) => /breaks free of .*vs DC 13\)/.test(l));
    }
  }
  h.expect(freed && success && !(await h.hasStatus(foe, "blinded")),
    "check 3: a successful DC 13 check ends the cover and the foe is no longer Blinded");
});
