// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./fraif-monster-nimblewright-steed-action-hooves.json", { with: { type: "json" } })).default;
// The steed is placed from its compendium actor; Hooves is its own embedded item
// (Compendium.dnd-adventures-faerun.actors.Actor.aifNimblewrightS.Item.6QT5WotOgpcztHWT).
const CREATURE = ["Compendium.dnd-adventures-faerun.actors.Actor.aifNimblewrightS", "aifNimblewrightS"];
const ITEM = "6QT5WotOgpcztHWT";
const EXTRA = "Wykbe2adF4CJyO6N";
const ATTACK = "MI6ZVfnQFH3EFnUu";
// The item's separate damage activity (the extra die and Prone), which the rule plays itself on a charge.
const FOE = "mmBanditCaptain0";
const ENGINE = "/modules/dnd5e-combat/scripts";
// A d20 face that hits a Bandit Captain with the steed's bonus, without being a natural 20.
const HIT_FACE = 16;

// covers: a hoof hit without a run adds nothing; after a straight 20-foot walk at a Medium foe in the steed's turn, the hit
// rolls one more bludgeoning die and knocks the foe Prone; using the separate damage activity by hand is warned.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const cast = await h.cast({ steed: CREATURE }, { near: "Lanceur", disposition: 1 });
  const steed = cast?.steed;
  const foe = steed ? (await h.cast({ foe: FOE }, { near: "Cible", disposition: -1 }))?.foe : null;
  if (!steed || !foe) { h.expect(false, "the creatures could not be placed"); return; }
  await h.pause(1000);

  // A free straight lane on one row: the steed, then RUN squares of room, then the foe; no wall across it.
  const lane = await h.script(`const s = canvas.scene; const g = s.grid.size; const d = canvas.dimensions;
    const S = ${JSON.stringify(steed.id)}; const T = ${JSON.stringify(foe.id)};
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
    return V.chargedFeet(canvas.scene.tokens.get(${JSON.stringify(steed.id)}), canvas.scene.tokens.get(${JSON.stringify(foe.id)}));`, 15000);
  const standUp = () => h.script(`await ${h.actorOf(foe)}?.toggleStatusEffect("prone", { active: false }); return true;`);
  ctx.restore(() => standUp().catch(() => {}));

  // Placed side by side before the combat (no movement of the steed's turn yet).
  await move(steed, lane.start, "blink");
  await move(foe, lane.near, "blink");
  await h.pause(1000);
  if (!(await h.combat(steed, foe))) return;
  await h.script(`const t = canvas.scene.tokens.get(${JSON.stringify(steed.id)});
    if (typeof t.clearMovementHistory === "function") await t.clearMovementHistory(); return true;`);
  await h.pause(800);

  // One hoof attack, its d20 forced to hit; the damage rolls of its damage cards, read once they are there.
  const strike = async () => {
    await h.setHp(foe, 100);
    await ctx.engine("rigD20", { face: HIT_FACE, count: 1 });
    const done = await h.use({ caster: steed, itemId: ITEM, activityId: ATTACK, targets: [foe], consume: false });
    await h.pause(2500);
    const rolls = (await ctx.messagesSince(done.used.usageMessageId)).filter((m) => m.type === "damage")
      .flatMap((m) => m.rolls ?? []);
    return { outcome: done.outcome(foe), rolls };
  };
  const describe = (rolls) => rolls.map((r) => `${r.formula ?? "?"}=${r.total ?? "?"} ${r.options?.type ?? "?"}`).join(", ");

  // 1. No run: the hit adds no die and leaves the foe standing.
  const still = await charged();
  const plain = await strike();
  await h.pause(1500);
  const plainProne = await h.hasStatus(foe, "prone");
  h.log(`no run (engine reads ${still} ft): ${plain.outcome}, rolls [${describe(plain.rolls)}], prone ${plainProne}`);
  h.expect(plain.outcome === "hit" && plain.rolls.length >= 1 && !plainProne && !(still >= 20),
    "check 1: a hoof hit without a run rolls its own damage only and leaves the foe standing");
  await standUp();

  // The foe steps back RUN squares; the steed then walks straight at it, ending beside it.
  await move(foe, lane.far, "blink");
  await h.pause(800);
  await move(steed, lane.end, "walk");
  await h.pause(1500);
  const run = await charged();
  h.log(`run: the engine reads ${run} ft straight toward the foe`);
  h.expect(Number(run) >= 20, "check 2: the steed's walk is read by the engine as a straight run of 20 feet or more");

  // 3-4. The charged hit: one more bludgeoning die, and the foe knocked Prone.
  const rush = await strike();
  h.log(`charged hit: ${rush.outcome}, rolls [${describe(rush.rolls)}]`);
  const extra = rush.rolls.length === plain.rolls.length + 1
    && rush.rolls.some((r) => r?.options?.type === "bludgeoning" && /^\s*1d8\s*$/.test(String(r.formula ?? "1d8")));
  h.expect(rush.outcome === "hit" && extra, "check 3: after the run the hit rolls one extra bludgeoning d8");
  const down = await h.until(async () => h.hasStatus(foe, "prone"), 12);
  h.expect(down, "check 4: after the run the hit knocks the Medium foe Prone");
  await standUp();

  // 5. The separate damage activity, used by hand at a designated foe as its bearer would, is stopped by the engine's warning.
  // (With no target designated the engine first asks for one and the warning never comes: the foe is targeted before the use.)
  await h.script(`canvas.tokens.setTargets([${JSON.stringify(foe.id)}]); return true;`);
  await h.playerUse({ caster: steed, itemId: ITEM, activityId: EXTRA });
  h.expect(await h.warned("automatic"), "check 5: using the extra-damage activity by hand is warned as already automatic");
  await h.script(`canvas.tokens.setTargets([]); return true;`);
});
