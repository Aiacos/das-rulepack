// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./xmm-monster-piercer-action-drop.json", { with: { type: "json" } })).default;
// The piercer is placed from its compendium actor; the feature is its own embedded item (the id at the end of the item uuid).
const CREATURE = "Compendium.dnd-monster-manual.actors.Actor.mmPiercer0000000";
const ITEM = "mmDrop0000000000";
const ACTIVITY = "yaKOcl4gDETLWHTE";
const FOE = "mmBanditCaptain0";
// covers: the save is repeated until it is passed (useUntil resets the foe to 100 hit points before each try): with the rule
// the foe keeps all 100; the item's data alone would still deal part of the damage on a pass. Then the save is repeated until
// it is failed: the damage lands, so the rule did not take away the failure's damage.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const cast = await h.cast({ creature: CREATURE }, { near: "Lanceur", disposition: -1 });
  const creature = cast?.creature;
  const others = creature ? await h.cast({ foe: FOE }, { near: "Cible", disposition: 1 }) : null;
  const foe = others?.foe;
  if (!creature || !foe) { h.expect(false, "the creatures could not be placed"); return; }
  await h.pause(1000);
  // The foe stands on a free square touching the piercer, with no wall in between.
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
      if (c.x < 0 || c.y < 0) continue;
      if (rest.some((o) => o._source.x < c.x + w * g && c.x < o._source.x + (o.width ?? 1) * g
        && o._source.y < c.y + w * g && c.y < o._source.y + (o.height ?? 1) * g)) continue;
      if (["move", "sight"].some((type) => CONFIG.Canvas.polygonBackends[type]
        .testCollision(mid(from, mw), mid(c, w), { type, mode: "any" }))) continue;
      return c;
    }
    return null;`);
  if (!spot) { h.expect(false, "no free square beside the piercer"); return; }
  await ctx.call("move-token", { tokenId: foe.id, x: spot.x, y: spot.y, elevation: at.elevation ?? 0 });
  await h.pause(800);

  if (!(await h.combat(creature, foe))) return;
  const hpOf = async () => { const v = await h.hp(foe); return typeof v === "number" ? v : Number(v?.value); };
  const use = { caster: creature, itemId: ITEM, activityId: ACTIVITY, targets: [foe], consume: false };

  // 1. A passed save: no damage at all (useUntil put the foe at 100 before the use).
  const saved = await h.useUntil("savedSave", use, foe);
  if (!saved) return;
  await h.pause(2000);
  const afterPass = await hpOf();
  h.log(`savedSave: hit points ${afterPass}`);
  h.expect(afterPass === 100, "check 1: a foe that passes the save keeps all 100 hit points");

  // 2. A failed save: the piercing damage lands.
  const failed = await h.useUntil("failedSave", use, foe);
  if (!failed) return;
  const hurt = await h.until(async () => (await hpOf()) < 100, 12);
  h.log(`failedSave: hit points ${await hpOf()}`);
  h.expect(hurt, "check 2: a foe that fails the save takes the damage");
});
