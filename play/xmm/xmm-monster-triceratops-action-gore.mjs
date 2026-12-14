// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./xmm-monster-triceratops-action-gore.json", { with: { type: "json" } })).default;
// The triceratops is placed from its compendium actor; Gore is its own embedded item
// (Compendium.dnd-monster-manual.actors.Actor.mmTriceratops000.Item.mmGore0000000000).
const CREATURE = ["Compendium.dnd-monster-manual.actors.Actor.mmTriceratops000", "mmTriceratops000"];
const ITEM = "mmGore0000000000";
const ATTACK = "OeVR19Hp2kvxSNZv";
// A Large foe: the item's own charge activity is sized for Medium or smaller, so only the rule serves it.
const FOE = "mmOgre0000000000";
const ENGINE = "/modules/dnd5e-combat/scripts";
// A d20 face that hits an Ogre with the triceratops' bonus, without being a natural 20.
const HIT_FACE = 16;

// covers: a gore hit on a Large ogre with no run adds nothing; after a straight 20-foot walk at it, the hit deals the
// extra piercing roll of the rule and knocks the Large ogre Prone.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const cast = await h.cast({ horn: CREATURE }, { near: "Lanceur", disposition: 1 });
  const horn = cast?.horn;
  const foe = horn ? (await h.cast({ foe: FOE }, { near: "Cible", disposition: -1 }))?.foe : null;
  if (!horn || !foe) { h.expect(false, "the creatures could not be placed"); return; }
  await h.pause(1000);

  // A free straight lane on one row: the triceratops, then RUN squares of room, then the foe; no wall across it.
  const lane = await h.script(`const s = canvas.scene; const g = s.grid.size; const d = canvas.dimensions;
    const S = ${JSON.stringify(horn.id)}; const T = ${JSON.stringify(foe.id)};
    const me = s.tokens.get(S); const it = s.tokens.get(T);
    const mw = me.width ?? 1; const mh = me.height ?? 1; const tw = it.width ?? 1; const th = it.height ?? 1;
    const H = Math.max(mh, th); const RUN = Math.ceil(20 / (Number(s.grid.distance) || 5));
    const cols = Math.floor(d.sceneWidth / g); const rows = Math.floor(d.sceneHeight / g);
    const rest = s.tokens.contents.filter((o) => o.id !== S && o.id !== T);
    const busy = (c, r, w, hh) => rest.some((o) => {
      const oc = Math.round((o._source.x - d.sceneX) / g); const orow = Math.round((o._source.y - d.sceneY) / g);
      return oc < c + w && c < oc + (o.width ?? 1) && orow < r + hh && r < orow + (o.height ?? 1); });
    const px = (c, r) => ({ x: d.sceneX + c * g, y: d.sceneY + r * g });
    const mid = (p, w, hh) => ({ x: p.x + w * g / 2, y: p.y + hh * g / 2 });
    for (let r = 1; r + H < rows; r++) for (let c = 1; c + mw + RUN + tw < cols; c++) {
      if (busy(c, r, mw + RUN + tw, H)) continue;
      const a = px(c, r); const b = px(c + mw + RUN, r);
      if (["move", "sight"].some((type) => CONFIG.Canvas.polygonBackends[type]
        .testCollision(mid(a, mw, mh), mid(b, tw, th), { type, mode: "any" }))) continue;
      return { start: a, near: px(c + mw, r), far: b, end: px(c + RUN, r), run: RUN, mw, tw };
    }
    return null;`, 15000);
  if (!lane) { h.expect(false, "no free straight lane for a 20-foot run on the scene"); return; }
  h.log(`lane: ${JSON.stringify(lane)}`);
  const move = (token, p, action) => h.script(`await canvas.scene.tokens.get(${JSON.stringify(token.id)})
    .move([{ x: ${Number(p.x)}, y: ${Number(p.y)}, action: ${JSON.stringify(action)} }], { "dnd5e-combat": { cleared: true } });
    return true;`, 15000);
  const charged = () => h.script(`const V = await import("${ENGINE}/adapter/monsters/variants.mjs");
    return V.chargedFeet(canvas.scene.tokens.get(${JSON.stringify(horn.id)}), canvas.scene.tokens.get(${JSON.stringify(foe.id)}));`, 15000);
  const standUp = () => h.script(`await ${h.actorOf(foe)}?.toggleStatusEffect("prone", { active: false }); return true;`);
  ctx.restore(() => standUp().catch(() => {}));
  // The engine's outcome-damage cards (flag outcomeDamage), with their rolls: the extra damage the rule deals on a hit.
  const extras = () => h.script(`return game.messages.contents.filter((m) => m.getFlag("dnd5e-combat", "outcomeDamage"))
    .map((m) => ({ id: m.id, rolls: (m.rolls ?? []).map((r) => ({ formula: r.formula, type: r.options?.type ?? null })) }));`);

  // Placed side by side before the combat (no movement of the triceratops' turn yet).
  await move(horn, lane.start, "blink");
  await move(foe, lane.near, "blink");
  await h.pause(1000);
  if (!(await h.combat(horn, foe))) return;
  await h.script(`const t = canvas.scene.tokens.get(${JSON.stringify(horn.id)});
    if (typeof t.clearMovementHistory === "function") await t.clearMovementHistory(); return true;`);
  await h.pause(800);

  // One gore attack, its d20 forced to hit; the outcome-damage cards new since before it.
  const strike = async () => {
    await h.setHp(foe, 200);
    const before = new Set((await extras()).map((m) => m.id));
    await ctx.engine("rigD20", { face: HIT_FACE, count: 1 });
    const done = await h.use({ caster: horn, itemId: ITEM, activityId: ATTACK, targets: [foe], consume: false });
    await h.pause(2500);
    const added = (await extras()).filter((m) => !before.has(m.id));
    return { outcome: done.outcome(foe), added };
  };
  const piercing2d8 = (added) => added.some((m) => m.rolls.some((r) => r.type === "piercing" && /^\s*2d8\s*$/.test(String(r.formula))));

  // 1. No run: the hit deals no extra piercing roll and leaves the ogre standing.
  const still = await charged();
  const plain = await strike();
  await h.pause(1500);
  const plainProne = await h.hasStatus(foe, "prone");
  h.log(`no run (engine reads ${still} ft): ${plain.outcome}, extra cards ${JSON.stringify(plain.added)}, prone ${plainProne}`);
  h.expect(plain.outcome === "hit" && !piercing2d8(plain.added) && !plainProne && !(still >= 20),
    "check 1: a gore hit on the Large ogre without a run adds no extra roll and leaves it standing");
  await standUp();

  // The ogre steps back RUN squares; the triceratops then walks straight at it, ending beside it.
  await move(foe, lane.far, "blink");
  await h.pause(800);
  await move(horn, lane.end, "walk");
  await h.pause(1500);
  const run = await charged();
  h.log(`run: the engine reads ${run} ft straight toward the ogre`);
  h.expect(Number(run) >= 20, "check 2: the walk is read by the engine as a straight run of 20 feet or more");

  // 3-4. The charged hit on the Large ogre: the rule's extra 2d8 piercing, and the ogre knocked Prone.
  const rush = await strike();
  h.log(`charged hit: ${rush.outcome}, extra cards ${JSON.stringify(rush.added)}`);
  h.expect(rush.outcome === "hit" && piercing2d8(rush.added), "check 3: after the run the hit on the Large ogre deals an extra 2d8 piercing");
  const down = await h.until(async () => h.hasStatus(foe, "prone"), 12);
  h.expect(down, "check 4: after the run the hit knocks the Large ogre Prone");
  await standUp();
});
