// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./tce-feature-cleric-peace-1-emboldening-bond.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.dnd-tashas-cauldron.tcoe-character-options.Item.tcoepeaEmboldeni";
const BOND = "lK7gMEk4Whg1VxRv";
const BONDED = "xZy08QEiAwwP0q6s";
const ALLY = "mmBerserker00000";
// A free square beside a token, with no wall in between.
const BESIDE = (id, me) => `const g = canvas.scene.grid.size; const t = canvas.scene.tokens.get(${JSON.stringify(id)});
  const at = { x: t._source.x, y: t._source.y };
  const rest = canvas.scene.tokens.contents.filter((o) => o.id !== ${JSON.stringify(me)} && o.id !== t.id);
  const centre = (p) => ({ x: p.x + g / 2, y: p.y + g / 2 });
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) {
    const c = { x: at.x + dx * g, y: at.y + dy * g };
    if (rest.some((o) => o._source.x < c.x + g && c.x < o._source.x + (o.width ?? 1) * g
      && o._source.y < c.y + g && c.y < o._source.y + (o.height ?? 1) * g)) continue;
    if (["move", "sight"].some((type) => CONFIG.Canvas.polygonBackends[type]
      .testCollision(centre(at), centre(c), { type, mode: "any" }))) continue;
    return c;
  }
  return null;`;

// covers: the cleric bonds itself and an ally; used again on the cleric alone, the ally's former bond ends and the cleric
// carries one bond only. Without the rule the ally keeps the first bond for its ten minutes.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const cleric = await h.caster();
  const own = cleric ? await h.cast({ ally: ALLY }, { near: "Lanceur", disposition: 1 }) : null;
  const ally = own?.ally;
  if (!cleric || !ally) { h.expect(false, "the creatures could not be placed"); return; }
  const actor = h.actorOf(cleric);
  const itemId = await h.give(cleric, ITEM);
  await h.pause(1000);
  const spot = await h.script(BESIDE(cleric.id, ally.id));
  if (!spot) { h.expect(false, "no free square beside the cleric"); return; }
  await ctx.call("move-token", { tokenId: ally.id, x: spot.x, y: spot.y, elevation: 0 });
  await h.pause(800);

  // The name of the item's own effect: the copies the activity places carry it.
  const name = await h.script(`return ${actor}.items.get(${JSON.stringify(itemId)})?.effects.get(${JSON.stringify(BONDED)})?.name ?? null;`);
  const onCleric = await h.fresh(cleric);
  const onAlly = await h.fresh(ally);
  const bonds = async (list) => (await list()).filter((e) => e.name === name);
  // A utility use: read on the creatures, not settled.
  const bond = (targets) => ctx.use({ tokenId: cleric.id, itemId, activityId: BOND, targetTokenIds: targets.map((t) => t.id),
    consume: false });

  await bond([cleric, ally]);
  const both = await h.until(async () => (await bonds(onCleric)).length === 1 && (await bonds(onAlly)).length === 1, 16);
  h.log(`effect name: ${name}; first bond on the cleric ${(await bonds(onCleric)).length}, on the ally ${(await bonds(onAlly)).length}`);
  h.expect(!!name && both, "check 1: the first use bonds the cleric and the ally");
  if (!both) return;

  await bond([cleric]);
  const allyFreed = await h.until(async () => (await bonds(onAlly)).length === 0, 16);
  h.log(`after the second use: ally bonds ${(await bonds(onAlly)).length}`);
  h.expect(allyFreed, "check 2: using the feature again ends the ally's former bond");
  await h.pause(1500);
  const mine = await bonds(onCleric);
  h.log(`after the second use: cleric bonds ${mine.length}`);
  h.expect(mine.length === 1, "check 3: the cleric carries the new bond only, the former one ended");
});
