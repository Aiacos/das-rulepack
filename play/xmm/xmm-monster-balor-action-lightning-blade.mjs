// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./xmm-monster-balor-action-lightning-blade.json", { with: { type: "json" } })).default;
const CREATURE = "Compendium.dnd-monster-manual.actors.Actor.mmBalor000000000";
const ITEM = "mmLightningBlade";
const ATTACK = "Pd0OXDusQbSepRl7";
const FOE = "mmBanditCaptain0";
const MARK = "xmm-balor-lightning-blade";
// covers: before the hit the foe may react; the balor's landed blade leaves the rule's mark and the engine reports the foe
// unable to react, still so on the foe's own turn, and free again once the balor's next turn starts. The hit is repeated until
// it lands (useUntil); a hit that would drop the foe is taken back and tried again. Without the rule the item places nothing on
// a hit, so no mark is found and the engine keeps reporting the foe's Reactions as available.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const cast = await h.cast({ creature: CREATURE }, { near: "Lanceur", disposition: -1 });
  const creature = cast?.creature;
  const others = creature ? await h.cast({ foe: FOE }, { near: "Cible", disposition: 1 }) : null;
  const foe = others?.foe;
  if (!creature || !foe) { h.expect(false, "the creatures could not be placed"); return; }
  await h.pause(1000);
  // The foe stands within the blade's reach: a free square touching the (Huge) balor, with no wall in between.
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
  if (!spot) { h.expect(false, "no free square beside the balor"); return; }
  await ctx.call("move-token", { tokenId: foe.id, x: spot.x, y: spot.y, elevation: at.elevation ?? 0 });
  await h.pause(800);

  if (!(await h.combat(creature, foe))) return;

  // The rule's mark (flags["dnd5e-combat"].mark), read on the live actor of the foe's token; the engine's own verdict on
  // Reactions comes from its prepared statistics (reactionBlocked).
  const MARKS = `const a = ${h.actorOf(foe)};
    return (a?.effects?.contents ?? []).filter((e) => !e.disabled && e.getFlag("dnd5e-combat", "mark") === ${JSON.stringify(MARK)})
      .map((e) => ({ id: e.id, name: e.name }));`;
  const marks = async () => (await h.script(MARKS)) ?? [];
  const blocked = async () => (await ctx.engine("stats", { tokenId: foe.id }).catch(() => null))?.reactionBlocked;
  const hpOf = async () => { const v = await h.hp(foe); return typeof v === "number" ? v : Number(v?.value); };

  // 1. Before any hit the foe may react.
  const before = await blocked();
  h.log(`before: reactionBlocked ${before}, marks ${(await marks()).length}`);
  h.expect(before === false, "check 1: before the hit the engine lets the foe react");

  // 2. On the balor's turn the blade hits; a hit that drops the foe to 0 (a rare critical) is taken back and tried again.
  let hit = null;
  for (let k = 0; k < 3 && !hit; k++) {
    const placed = await h.fresh(foe);
    const done = await h.useUntil("hit", { caster: creature, itemId: ITEM, activityId: ATTACK, targets: [foe], consume: false }, foe);
    if (!done) return;
    if ((await hpOf()) > 0) { hit = done; break; }
    const ids = (await placed()).map((e) => e?._id ?? e?.id).filter(Boolean);
    await h.script(`const a = ${h.actorOf(foe)}; await a?.deleteEmbeddedDocuments("ActiveEffect", `
      + `${JSON.stringify(ids)}.filter((id) => a.effects.has(id))); return true;`).catch(() => null);
    await h.setHp(foe, 100);
  }
  if (!hit) { h.expect(false, "no hit that left the foe standing"); return; }
  await h.until(async () => (await marks()).length > 0, 12);
  const after = await blocked();
  h.log(`hit: hit points ${await hpOf()}, marks ${JSON.stringify(await marks())}, reactionBlocked ${after}`);
  h.expect((await marks()).length === 1 && after === true, "check 2: the landed blade marks the foe and it cannot react");

  // 3. The foe's own turn starts: the ban runs to the balor's next turn, so it holds.
  await h.pause(1500);
  await h.nextTurn();
  await h.pause(2500);
  const own = await blocked();
  h.log(`foe's turn start: marks ${(await marks()).length}, reactionBlocked ${own}`);
  h.expect((await marks()).length === 1 && own === true, "check 3: on the foe's own turn it still cannot react");

  // 4. The balor's next turn starts: the mark is gone and the foe may react again.
  await h.nextTurn();
  const gone = await h.until(async () => (await marks()).length === 0, 12);
  const freed = await blocked();
  h.log(`balor's turn start: marks ${(await marks()).length}, reactionBlocked ${freed}`);
  h.expect(gone && freed === false, "check 4: once the balor's next turn starts the foe may react again");
});
