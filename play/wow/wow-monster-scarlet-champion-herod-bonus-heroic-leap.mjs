// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import(
  "./wow-monster-scarlet-champion-herod-bonus-heroic-leap.json", { with: { type: "json" } })).default;
// Herod is placed from his compendium actor (a full uuid: a bare id would be looked up in the Monster Manual); the leap is his own
// embedded item (...Actor.wowScarletChames.Item.LOH0kafXpDFegmgX), used on the placed actor.
const CREATURE = "Compendium.dnd-world-warcraft.actors.Actor.wowScarletChames";
const ITEM = "LOH0kafXpDFegmgX";
const LEAP = "Ryw1bHmI3613xJDe";
const FOE = "mmBanditCaptain0";
// Under the foe's maximum: hit points set above it are cut at the next damage, and the cut reads as damage.
const HP = 40;
// The leap: this far, for this much movement.
const FAR = 30;
const COST = 10;
// A free square for the token `me` beside the token `id` (whatever their sizes), inside the scene, with no wall in between.
const BESIDE = (id, me) => `const g = canvas.scene.grid.size; const t = canvas.scene.tokens.get(${JSON.stringify(id)});
  const m = canvas.scene.tokens.get(${JSON.stringify(me)}); const w = t.width ?? 1; const mw = m?.width ?? 1;
  const at = { x: t._source.x, y: t._source.y };
  const rest = canvas.scene.tokens.contents.filter((o) => o.id !== ${JSON.stringify(me)} && o.id !== t.id);
  const centre = (p, s) => ({ x: p.x + s * g / 2, y: p.y + s * g / 2 });
  const d = canvas.dimensions;
  const spots = [{ x: at.x + w * g, y: at.y }, { x: at.x - mw * g, y: at.y }, { x: at.x, y: at.y + w * g }, { x: at.x, y: at.y - mw * g }];
  for (const c of spots) {
    if (c.x < d.sceneX || c.y < d.sceneY || c.x + mw * g > d.sceneX + d.sceneWidth || c.y + mw * g > d.sceneY + d.sceneHeight) continue;
    if (rest.some((o) => o._source.x < c.x + mw * g && c.x < o._source.x + (o.width ?? 1) * g
      && o._source.y < c.y + mw * g && c.y < o._source.y + (o.height ?? 1) * g)) continue;
    if (["move", "sight"].some((type) => CONFIG.Canvas.polygonBackends[type]
      .testCollision(centre(at, w), centre(c, mw), { type, mode: "any" }))) continue;
    return c;
  }
  return null;`;

// Instrumented (wow-fix lot 1, unplayed): the jump is made through the engine's test function on the page, its error stack logged.
// covers: the bonus action marks Herod; marked, he jumps 30 feet for 10 feet of movement; his next attack roll has Advantage and
// spends the mark, the one after is normal; used again and left unspent, the mark is gone when his turn ends.
// The leap is a utility activity: it is used with ctx.use and its outcome read on the actors, not settled.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const cast = await h.cast({ herod: CREATURE }, { near: "Lanceur", disposition: -1 });
  const herod = cast?.herod;
  // The foe is on Herod's side: a hostile one beside him is offered an Opportunity Attack before the jump, the move is cut
  // and Foundry's token animation throws on a path of intermediate waypoints only (seen 2026-12-14).
  const second = herod ? await h.cast({ foe: FOE }, { near: "Cible", disposition: -1 }) : null;
  const foe = second?.foe;
  if (!herod || !foe) { h.expect(false, "the creatures could not be placed"); return; }
  await h.pause(1000);
  // Herod's own melee weapon attack, read on the placed actor.
  const weapon = await h.script(`const a = canvas.scene.tokens.get(${JSON.stringify(herod.id)})?.actor;
    for (const i of a?.items ?? []) for (const act of i.system.activities ?? []) {
      if (act.type === "attack" && act.attack?.type?.value === "melee") return { itemId: i.id, activityId: act.id };
    }
    return null;`);
  if (!weapon) { h.expect(false, "Herod has no melee attack"); return; }
  // A landing square FAR feet away in a straight line: no wall and no token on the way.
  const land = await h.script(`const t = canvas.scene.tokens.get(${JSON.stringify(herod.id)}); const grid = canvas.scene.grid;
    const g = grid.size; const n = Math.round(${FAR} / grid.distance); const w = t.width ?? 1;
    const from = { x: t._source.x, y: t._source.y };
    const mid = (p) => ({ x: p.x + w * g / 2, y: p.y + w * g / 2 });
    const rest = canvas.scene.tokens.contents.filter((o) => o.id !== t.id);
    const d = canvas.dimensions;
    const inside = (p) => p.x >= d.sceneX && p.y >= d.sceneY && p.x + w * g <= d.sceneX + d.sceneWidth
      && p.y + w * g <= d.sceneY + d.sceneHeight;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const to = { x: from.x + dx * n * g, y: from.y + dy * n * g };
      if (!inside(to)) continue;
      // No token on any square of the way either: Foundry cuts the move at a creature's space, and its animation then throws
      // on the cut path ("Cannot set properties of undefined (setting 'last')", seen 2026-12-14).
      const hit = (p) => rest.some((o) => o._source.x < p.x + w * g && p.x < o._source.x + (o.width ?? 1) * g
        && o._source.y < p.y + w * g && p.y < o._source.y + (o.height ?? 1) * g);
      let blocked = false;
      for (let i = 1; i <= n; i++) if (hit({ x: from.x + dx * i * g, y: from.y + dy * i * g })) { blocked = true; break; }
      if (blocked) continue;
      if (CONFIG.Canvas.polygonBackends.move.testCollision(mid(from), mid(to), { type: "move", mode: "any" })) continue;
      const k = Math.floor((w - 1) / 2) * g;
      return { cell: grid.getOffset({ x: to.x + k, y: to.y + k }), x: to.x, y: to.y, units: grid.units };
    }
    return null;`);
  if (!land) { h.expect(false, "no free landing square in a straight line"); return; }
  await h.combat(herod, foe);
  await h.pause(800);
  // The leap's mark on Herod (the engine's trace of the item), and the mode of the last attack roll a token made (1, 0, -1).
  const marks = () => h.script(`const a = canvas.scene.tokens.get(${JSON.stringify(herod.id)})?.actor;
    const it = a?.items.get(${JSON.stringify(ITEM)});
    return (a?.effects ?? []).filter((e) => it && e.getFlag("dnd5e-combat", "trace") === it.uuid && !e.disabled).length;`);
  const lastMode = () => h.script(`const m = game.messages.contents
    .filter((x) => x.type === "attack" && x.speaker?.token === ${JSON.stringify(herod.id)}).at(-1);
    return m?.rolls?.[0]?.options?.advantageMode ?? null;`);
  const leap = async () => {
    const used = await ctx.use({ tokenId: herod.id, itemId: ITEM, activityId: LEAP, targetTokenIds: [], consume: false });
    if (used?.used === false || !used?.usageMessageId) {
      throw new Error(`the use of activity ${LEAP} was refused (${used?.reason ?? used?.error ?? "no usage message"})`);
    }
  };
  const strike = async () => {
    await h.setHp(foe, HP);
    await h.use({ caster: herod, ...weapon, targets: [foe], consume: false });
    await h.pause(1500);
    return lastMode();
  };

  // The bonus action leaves the mark.
  const before = await marks();
  await leap();
  const placed = await h.until(async () => (await marks()) === 1, 12);
  h.log(`marks on Herod: ${before} before the leap, placed: ${placed}`);
  h.expect(before === 0 && placed, "check 1: the bonus action leaves the leap's mark on Herod");

  // Marked, he jumps 30 feet for 10 feet of movement.
  // Instrumentation (wow-fix lot 1): twice (r4, r12b) this call stopped the run with "Cannot set properties of undefined (setting
  // 'last')", a message that appears nowhere in the engine's sources; the Monster Manual leaps made the same call and held (core
  // 0.290). What Herod carries at that moment is logged, and the engine's own test function is called on the page so that the
  // error's stack (which file sets `last`) is read instead of the bare message.
  const state = await h.script(`const t = canvas.scene.tokens.get(${JSON.stringify(herod.id)}); const a = t?.actor;
    const seq = globalThis.Sequencer?.EffectManager?.getEffects?.({ object: t.object }) ?? null;
    return { size: [t?.width, t?.height], movementAction: t?._source?.movementAction ?? null, history: t?.movementHistory?.length ?? null,
      effects: (a?.effects ?? []).map((e) => ({ name: e.name, origin: e.origin, showIcon: e.showIcon, flags: Object.keys(e.flags ?? {}) })),
      sequencer: seq ? seq.map((s) => s.data?.name ?? s.data?.file ?? "?") : null };`);
  h.log(`before the jump: ${JSON.stringify(state)}`);
  const probe = await h.script(`const seen = [];
    const pick = (m) => ({ id: m?.id, method: m?.method, chain: m?.chain?.length ?? null, constrained: m?.constrained ?? null,
      passed: (m?.passed?.waypoints ?? []).map((w) => [w.x, w.y, w.action, !!w.intermediate, !!w.checkpoint]),
      pending: (m?.pending?.waypoints ?? []).map((w) => [w.x, w.y, w.action, !!w.intermediate, !!w.checkpoint]) });
    const h1 = Hooks.on("preMoveToken", (d, m) => { seen.push(["pre", pick(m)]); });
    const h2 = Hooks.on("moveToken", (d, m) => { seen.push(["move", pick(m)]); });
    try {
      const r = await game.modules.get("dnd5e-combat").api.mcp.jump({ tokenId: ${JSON.stringify(herod.id)}, cell: ${JSON.stringify(land.cell)} });
      return { ok: true, r, seen };
    } catch (err) { return { ok: false, seen, message: err?.message ?? String(err), stack: String(err?.stack ?? "").split("\\n").slice(0, 3) }; }
    finally { Hooks.off("preMoveToken", h1); Hooks.off("moveToken", h2); }`, 40000);
  h.log(`jump on the page: ${JSON.stringify(probe).slice(0, 2400)}`);
  if (!probe?.ok) { h.expect(false, "check 2: marked, Herod lands 30 feet away for 10 feet of movement (the jump threw)"); return; }
  const r = probe.r;
  await h.pause(1500);
  const at = await ctx.position(herod);
  h.log(`allowed: ${JSON.stringify(r?.options ?? null)} — result: ${JSON.stringify(r?.result ?? null)}`
    + ` — budget: ${JSON.stringify(r?.budget ?? null)} — at ${at.x},${at.y}, landing ${land.x},${land.y} (${land.units})`);
  const fixed = r?.options?.fixed;
  h.expect(fixed?.distance === FAR && fixed?.cost === COST && r?.result?.done === true && r.result.fixed === true
    && r.result.cost === COST && at.x === land.x && at.y === land.y && land.units === "ft" && r?.budget?.jumped === FAR - COST,
  "check 2: marked, Herod lands 30 feet away for 10 feet of movement, 20 given back to the turn");

  // The foe beside him where he landed; his next attack roll has Advantage and spends the mark, the one after does not.
  const foeAt = await h.script(BESIDE(herod.id, foe.id));
  if (!foeAt) { h.expect(false, "no free square beside Herod"); return; }
  await ctx.call("move-token", { tokenId: foe.id, x: foeAt.x, y: foeAt.y, elevation: 0 });
  await h.pause(1000);
  const first = await strike();
  const left = await marks();
  const next = await strike();
  h.log(`Herod's attack rolls: mode ${first} (marks left ${left}), then ${next}`);
  h.expect(first === 1 && left === 0, "check 3: his next attack roll has Advantage and spends the mark");
  h.expect(next === 0, "check 4: his following attack roll is normal");

  // On his next turn, the leap used again and left unspent: the mark is gone once that turn ends.
  await h.nextTurn();
  await h.nextTurn();
  await leap();
  const again = await h.until(async () => (await marks()) === 1, 12);
  await h.nextTurn();
  const gone = await h.until(async () => (await marks()) === 0, 10);
  h.log(`a second mark: placed ${again}, gone after his turn: ${gone}`);
  h.expect(again && gone, "check 5: unspent, the mark ends with the turn it was placed in");
});
