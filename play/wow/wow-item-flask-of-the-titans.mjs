// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./wow-item-flask-of-the-titans.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.dnd-world-warcraft.items.Item.wowFlaskOfTheTit";
const DRINK = "ScZ16u5NLFvIjSnj";
const EFFECT = "vOw5s9YDm4BiJm29";
const ALLY = "mmBandit00000000";
// A page script: a free square beside a token, inside the scene, clear of other tokens and of walls between the two, or null.
const BESIDE = (id, me) => `const g = canvas.scene.grid.size; const t = canvas.scene.tokens.get(${JSON.stringify(id)});
  const r = canvas.scene.dimensions.sceneRect; const at = { x: t._source.x, y: t._source.y };
  const rest = canvas.scene.tokens.contents.filter((o) => o.id !== ${JSON.stringify(me)} && o.id !== t.id);
  const centre = (p) => ({ x: p.x + g / 2, y: p.y + g / 2 });
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) {
    const c = { x: at.x + dx * g, y: at.y + dy * g };
    if (c.x < r.x || c.y < r.y || c.x + g > r.x + r.width || c.y + g > r.y + r.height) continue;
    if (rest.some((o) => o._source.x < c.x + g && c.x < o._source.x + (o.width ?? 1) * g
      && o._source.y < c.y + g && c.y < o._source.y + (o.height ?? 1) * g)) continue;
    if (["move", "sight"].some((type) => CONFIG.Canvas.polygonBackends[type]
      .testCollision(centre(at), centre(c), { type, mode: "any" }))) continue;
    return c;
  }
  return null;`;

// covers: an ally at full health is given the flask: its maximum rises by 30 and its current hit points reach that new maximum.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const caster = await h.caster();
  const cast = caster ? await h.cast({ ally: ALLY }, { near: "Lanceur", disposition: 1 }) : null;
  const ally = cast?.ally;
  if (!caster || !ally) { h.expect(false, "the creatures could not be placed"); return; }
  const itemId = await h.give(caster, ITEM);
  await h.pause(1000);
  const spot = await h.script(BESIDE(caster.id, ally.id));
  if (!spot) { h.expect(false, "no free square beside the caster"); return; }
  await ctx.call("move-token", { tokenId: ally.id, x: spot.x, y: spot.y, elevation: 0 });
  await h.pause(800);

  const allyActor = h.actorOf(ally);
  const hpOf = async () => (await h.script(`const hp = ${allyActor}?.system.attributes.hp;
    return hp ? { value: Number(hp.value), max: Number(hp.effectiveMax ?? hp.max) } : null;`)) ?? null;
  const before = await hpOf();
  if (!before || !Number.isFinite(before.max) || before.max < 1) { h.expect(false, "the ally's hit points could not be read"); return; }
  // The ally at full health: without the effect placed first, the healing would be capped at this maximum.
  await h.setHp(ally, before.max);
  await h.pause(600);
  const effectName = await h.script(`return ${h.actorOf(caster)}.items.get(${JSON.stringify(itemId)})?.effects
    .get(${JSON.stringify(EFFECT)})?.name ?? null;`);
  const placed = await h.fresh(ally);
  ctx.restore(async () => {
    const doc = await h.documentOf(ally);
    for (const e of await placed().catch(() => [])) {
      await ctx.call("remove-embedded-effect", { ...doc.target, effectId: e?._id ?? e?.id }).catch(() => {});
    }
  });

  const used = await ctx.use({ tokenId: caster.id, itemId, activityId: DRINK, targetTokenIds: [ally.id], consume: false,
    rollDamage: true });
  if (used?.used === false || !used?.usageMessageId) {
    throw new Error(`the use of activity ${DRINK} was refused (${used?.reason ?? used?.error ?? "no usage message"})`);
  }
  await ctx.settle(used.usageMessageId).catch(() => null);
  await h.until(async () => (await hpOf())?.max === before.max + 30, 16);
  await h.pause(1000);
  const after = await hpOf();
  const flask = (await placed()).filter((e) => e.name === effectName);
  h.log(`before ${JSON.stringify(before)}, after ${JSON.stringify(after)}, flask effects ${flask.length}`);
  h.expect(flask.length === 1 && after?.max === before.max + 30, "check 1: the flask's effect raises the ally's maximum by 30");
  h.expect(after?.value === before.max + 30,
    "check 2: the ally already at full health gains the 30 hit points, its current hit points reaching the new maximum");
});
