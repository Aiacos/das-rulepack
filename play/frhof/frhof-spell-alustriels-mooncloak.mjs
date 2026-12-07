// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./frhof-spell-alustriels-mooncloak.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.dnd-heroes-faerun.options.Item.hofAlustrielsMoo";
const CAST = "ZUsvcO7aXBD8Z9xs";
const LIBERATION = "u7YrWJiA4zbcZxIl";
const ALLY = "mmBanditCaptain0";
const FOE = "mmBandit00000000";
const TYPES = ["cold", "lightning", "radiant"];

// A page script: the damage resistances of the token's actor.
const DR = (tokenId) => `const a = canvas.scene.tokens.get(${JSON.stringify(tokenId)})?.actor;
  return a ? Array.from(a.system.traits?.dr?.value ?? []) : null;`;
// A page script: how many concentration effects of the caster belong to the lent spell (dnd5e's item flag).
const CONC = (tokenId, itemId) => `const a = canvas.scene.tokens.get(${JSON.stringify(tokenId)})?.actor;
  return (a?.effects ?? []).filter((e) => e.statuses?.has("concentrating")
    && [e.getFlag("dnd5e", "item")?.id, e.getFlag("dnd5e", "item")?.data?._id].includes(${JSON.stringify(itemId)})).length;`;
// A page script: a free square `n` squares from the caster along one of the four directions (skipping `skip`), clear of
// other tokens, of walls and of sight blockers, or null. Returns the square and the direction taken.
const FREE = (casterId, moverId, n, skip) => `const g = canvas.scene.grid.size;
  const c = canvas.scene.tokens.get(${JSON.stringify(casterId)});
  const at = { x: c._source.x, y: c._source.y };
  const rest = canvas.scene.tokens.contents.filter((o) => o.id !== ${JSON.stringify(moverId)} && o.id !== c.id);
  const centre = (p) => ({ x: p.x + g / 2, y: p.y + g / 2 });
  const dims = canvas.dimensions;
  const dirs = [[1, 0], [0, 1], [0, -1], [-1, 0]].filter((d, i) => !${JSON.stringify(skip)}.includes(i));
  for (const [dx, dy] of dirs) {
    const p = { x: at.x + dx * ${Number(n)} * g, y: at.y + dy * ${Number(n)} * g };
    if (p.x < dims.sceneX || p.y < dims.sceneY || p.x + g > dims.sceneX + dims.sceneWidth
      || p.y + g > dims.sceneY + dims.sceneHeight) continue;
    if (rest.some((o) => o._source.x < p.x + g && p.x < o._source.x + (o.width ?? 1) * g
      && o._source.y < p.y + g && p.y < o._source.y + (o.height ?? 1) * g)) continue;
    if (["move", "sight"].some((type) => CONFIG.Canvas.polygonBackends[type]
      .testCollision(centre(at), centre(p), { type, mode: "any" }))) continue;
    return { ...p, dir: [[1, 0], [0, 1], [0, -1], [-1, 0]].findIndex(([a, b]) => a === dx && b === dy) };
  }
  return null;`;

// covers: cast, the moonlight gives the caster and an ally 10 feet away cold, lightning and radiant resistance, not a foe
// 15 feet away; the ally moved 30 feet away loses it; Liberation used, the spell's concentration and the caster's ward end.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const caster = await h.caster();
  const cast = caster ? await h.cast({ ally: ALLY }, { near: "Cible", disposition: 1 }) : null;
  const ally = cast?.ally ?? null;
  const foe = ally ? await h.target(FOE) : null;
  if (!caster || !ally || !foe) { h.expect(false, "the creatures could not be placed"); return; }
  const itemId = await h.give(caster, ITEM, { spell: true });
  await h.pause(1000);

  // The ally two squares (10 feet) from the caster, the foe three squares (15 feet) along another direction.
  const homes = { [ally.id]: await ctx.position(ally), [foe.id]: await ctx.position(foe) };
  ctx.restore(async () => {
    for (const t of [ally, foe]) {
      const p = homes[t.id];
      await ctx.call("move-token", { tokenId: t.id, x: p.x, y: p.y, elevation: p.elevation ?? 0 }).catch(() => {});
    }
  });
  const place = async (token, n, skip = []) => {
    const spot = await h.script(FREE(caster.id, token.id, n, skip));
    if (!spot) return null;
    await ctx.call("move-token", { tokenId: token.id, x: spot.x, y: spot.y, elevation: 0 }).catch(() => null);
    await h.pause(1200);
    const at = await ctx.position(token);
    return (at.x === spot.x && at.y === spot.y) ? spot : null;
  };
  const near = await place(ally, 2);
  const close = near ? await place(foe, 3, [near.dir]) : null;
  if (!near || !close) { h.expect(false, "the ally and the foe could not be placed near the caster"); return; }

  const resists = async (token) => (await h.script(DR(token.id))) ?? [];
  const hasAll = (list) => TYPES.every((t) => list.includes(t));
  const same = (now, was) => TYPES.every((t) => now.includes(t) === was.includes(t));
  const casterBefore = await resists(caster);
  const allyBefore = await resists(ally);
  const foeBefore = await resists(foe);

  // The cast: a utility with nothing to resolve, so it is used and not settled. It gives back the use the options spend.
  const used = await ctx.use({ tokenId: caster.id, itemId, activityId: CAST, targetTokenIds: [],
    usageConfig: { create: { measuredTemplate: false } } });
  if (used?.used === false || !used?.usageMessageId) {
    throw new Error(`the use of activity ${CAST} was refused (${used?.reason ?? used?.error ?? "no usage message"})`);
  }
  const holding = await h.until(async () => (await h.script(CONC(caster.id, itemId))) > 0, 12);
  const allyOn = await h.until(async () => hasAll(await resists(ally)), 16);
  const allyAfter = await resists(ally);
  h.log(`cast: concentration ${holding}; ally before ${JSON.stringify(allyBefore)}, after ${JSON.stringify(allyAfter)}`);
  h.expect(holding && allyOn && !hasAll(allyBefore), "check 1: an ally 10 feet away gains the three resistances of the moonlight");
  const casterAfter = await resists(caster);
  h.log(`caster before ${JSON.stringify(casterBefore)}, after ${JSON.stringify(casterAfter)}`);
  h.expect(hasAll(casterAfter), "check 2: the caster has the three resistances too");
  const foeAfter = await resists(foe);
  h.log(`foe before ${JSON.stringify(foeBefore)}, after ${JSON.stringify(foeAfter)}`);
  h.expect(same(foeAfter, foeBefore), "check 3: a foe 15 feet away gains none of them");

  // The ally steps out to six squares (30 feet) along its own direction.
  const far = await place(ally, 6, [0, 1, 2, 3].filter((i) => i !== near.dir));
  const allyOff = far ? await h.until(async () => same(await resists(ally), allyBefore), 16) : false;
  h.log(`ally at 30 feet: ${far ? JSON.stringify(await resists(ally)) : "not placed"}`);
  h.expect(!!far && allyOff, "check 4: the ally 30 feet away no longer has them");

  // Liberation (a reaction utility with nothing to resolve) is used: the spell ends with it.
  const freed = await ctx.use({ tokenId: caster.id, itemId, activityId: LIBERATION, targetTokenIds: [],
    usageConfig: { create: { measuredTemplate: false } } });
  h.log(`liberation: ${freed?.used === false ? `refused (${freed?.reason ?? freed?.error ?? ""})` : "used"}`);
  const ended = await h.until(async () => (await h.script(CONC(caster.id, itemId))) === 0, 16);
  h.expect(freed?.used !== false && ended, "check 5: using Liberation ends the concentration on the spell");
  const casterOff = await h.until(async () => same(await resists(caster), casterBefore), 16);
  h.log(`caster after the end: ${JSON.stringify(await resists(caster))}`);
  h.expect(casterOff, "check 6: with the spell ended, the caster's resistances are as before the cast");
});
