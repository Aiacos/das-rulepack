// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./efa-feature-artificer-cartographer-3-adventurers-atlas.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.dnd-forge-artificer.options.Item.efacarAdventurer";
const CREATE = "ycKpQgdpgpKcxJAu";
const MAP = "aqtKMWAFjvMq6MPd";
const ALLY = "mmBerserker00000";
// A free square beside a token, with no wall in between, other than the squares already taken.
const BESIDE = (id, me, taken) => `const g = canvas.scene.grid.size; const t = canvas.scene.tokens.get(${JSON.stringify(id)});
  const at = { x: t._source.x, y: t._source.y }; const taken = ${JSON.stringify(taken)};
  const rest = canvas.scene.tokens.contents.filter((o) => o.id !== ${JSON.stringify(me)} && o.id !== t.id);
  const centre = (p) => ({ x: p.x + g / 2, y: p.y + g / 2 });
  for (const [dx, dy] of [[1, 0], [0, 1], [0, -1], [-1, 0], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
    const c = { x: at.x + dx * g, y: at.y + dy * g };
    if (c.x < 0 || c.y < 0) continue;
    if (taken.some((o) => o.x === c.x && o.y === c.y)) continue;
    if (rest.some((o) => o._source.x < c.x + g && c.x < o._source.x + (o.width ?? 1) * g
      && o._source.y < c.y + g && c.y < o._source.y + (o.height ?? 1) * g)) continue;
    if (["move", "sight"].some((type) => CONFIG.Canvas.polygonBackends[type]
      .testCollision(centre(at), centre(c), { type, mode: "any" }))) continue;
    return c;
  }
  return null;`;

// covers: maps made for the caster and a first ally; made again for the caster and a second ally, the first ally's map
// vanishes and the caster carries one map only.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const caster = await h.caster();
  const cast = await h.cast({ first: ALLY, second: ALLY }, { near: "Cible lointaine", disposition: 1 });
  const { first, second } = cast ?? {};
  if (!first || !second) { h.expect(false, "the allies could not be placed"); return; }
  const itemId = await h.give(caster, ITEM);
  await h.pause(800);
  // Both allies within touch of the caster.
  const firstAt = await h.script(BESIDE(caster.id, first.id, []));
  if (!firstAt) { h.expect(false, "no free square beside the caster"); return; }
  await ctx.call("move-token", { tokenId: first.id, x: firstAt.x, y: firstAt.y, elevation: 0 });
  await h.pause(800);
  const secondAt = await h.script(BESIDE(caster.id, second.id, [firstAt]));
  if (!secondAt) { h.expect(false, "no second free square beside the caster"); return; }
  await ctx.call("move-token", { tokenId: second.id, x: secondAt.x, y: secondAt.y, elevation: 0 });
  await h.pause(1000);

  // The map effect's name, read from the lent item: the copies the activity places carry it.
  const name = await h.script(`return ${h.actorOf(caster)}.items.get(${JSON.stringify(itemId)})?.effects
    .get(${JSON.stringify(MAP)})?.name ?? null;`);
  const marks = { caster: await h.fresh(caster), first: await h.fresh(first), second: await h.fresh(second) };
  const maps = async (who) => (await marks[who]()).filter((e) => e.name === name).length;
  // The caster's own maps are taken off at the end of the run.
  const doc = await h.documentOf(caster);
  ctx.restore(async () => {
    for (const e of (await marks.caster()).filter((x) => x.name === name)) {
      await ctx.call("remove-embedded-effect", { ...doc.target, effectId: e._id ?? e.id }).catch(() => {});
    }
  });
  const make = async (targets) => {
    const used = await ctx.use({ tokenId: caster.id, itemId, activityId: CREATE, targetTokenIds: targets.map((t) => t.id),
      consume: false });
    if (used?.usageMessageId) await ctx.settle(used.usageMessageId).catch(() => null);
    return used?.used !== false && !!used?.usageMessageId;
  };

  const once = await make([caster, first]);
  const placed = await h.until(async () => (await maps("caster")) === 1 && (await maps("first")) === 1, 16);
  h.log(`map name: ${name}; first use: ${once}; maps caster/first: ${await maps("caster")}/${await maps("first")}`);
  h.expect(!!name && once && placed, "check 1: the first use gives the caster and the first ally one map each");

  const twice = await make([caster, second]);
  await h.until(async () => (await maps("second")) === 1, 16);
  const gone = await h.until(async () => (await maps("first")) === 0 && (await maps("caster")) === 1, 16);
  h.log(`second use: ${twice}; maps caster/first/second: ${await maps("caster")}/${await maps("first")}/${await maps("second")}`);
  h.expect(twice && (await maps("second")) === 1, "check 2: the second use gives the second ally a map");
  h.expect(gone, "check 3: the first ally's map vanishes and the caster keeps a single map");
});
