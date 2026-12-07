// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import(
  "./rhw-monster-deaths-head-tree-trait-overhanging-branches.json", { with: { type: "json" } })).default;
// The monster placed from its compendium actor; the trait is its own embedded item
// (Compendium.dnd-ravenloft-horrors-within.actors.Actor.rhwDeathsHeadTre.Item.sgU6xcIKK9h5Xsyt).
const CREATURE = ["Compendium.dnd-ravenloft-horrors-within.actors.Actor.rhwDeathsHeadTre", "rhwDeathsHeadTre"];
const ITEM = "sgU6xcIKK9h5Xsyt";
const ALLY = "mmBanditCaptain0";
const MODULE_ID = "dnd5e-combat";

// A token put on a square without a movement check (as the engine drags a grappled creature), then the auras recalculated.
const PLACE = (tokenId, x, y) => `const t = canvas.scene.tokens.get(${JSON.stringify(tokenId)});
  if (!t) return false;
  await t.move([{ x: ${Number(x)}, y: ${Number(y)}, action: "displace", snapped: true }], { ${JSON.stringify(MODULE_ID)}: { cleared: true } });
  Hooks.callAll(${JSON.stringify(`${MODULE_ID}.refreshAuras`)});
  return true;`;

// covers: an ally of the tree put inside the tree's own squares gets the trait's Half Cover, the tree itself does not, and
// the cover leaves the ally once it stands on a square next to the tree. Without the rule nobody gets the cover.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const cast = await h.cast({ tree: CREATURE }, { near: "Lanceur", disposition: -1 });
  const tree = cast?.tree;
  const others = tree ? await h.cast({ ally: ALLY }, { near: "Cible", disposition: -1 }) : null;
  const ally = others?.ally;
  if (!tree || !ally) { h.expect(false, "the creatures could not be placed"); return; }
  await h.pause(1000);
  // A combat, so that a world that keeps auras for combat only still holds this one.
  await h.combat(tree, ally);
  await h.pause(800);

  const at = await ctx.position(tree);
  // A free square touching the tree's footprint, on any side, with no wall between their centres.
  const beside = await h.script(`const g = canvas.scene.grid.size; const r = canvas.scene.dimensions.sceneRect;
    const me = canvas.scene.tokens.get(${JSON.stringify(tree.id)}); const mw = me.width ?? 1; const mh = me.height ?? 1;
    const from = { x: ${Number(at.x)}, y: ${Number(at.y)} };
    const rest = canvas.scene.tokens.contents.filter((o) => o.id !== ${JSON.stringify(ally.id)});
    const centre = { x: from.x + mw * g / 2, y: from.y + mh * g / 2 };
    for (let dx = -1; dx <= mw; dx++) for (let dy = -1; dy <= mh; dy++) {
      if (dx > -1 && dx < mw && dy > -1 && dy < mh) continue;
      const c = { x: from.x + dx * g, y: from.y + dy * g };
      if (c.x < r.x || c.y < r.y || c.x + g > r.x + r.width || c.y + g > r.y + r.height) continue;
      if (rest.some((o) => o._source.x < c.x + g && c.x < o._source.x + (o.width ?? 1) * g
        && o._source.y < c.y + g && c.y < o._source.y + (o.height ?? 1) * g)) continue;
      if (["move", "sight"].some((type) => CONFIG.Canvas.polygonBackends[type]
        .testCollision(centre, { x: c.x + g / 2, y: c.y + g / 2 }, { type, mode: "any" }))) continue;
      return c;
    }
    return null;`);
  if (!beside) { h.expect(false, "no free square beside the tree"); return; }

  // 1. The ally stands inside the tree's space: the item's Half Cover is on it.
  await h.script(PLACE(ally.id, at.x, at.y));
  const covered = await h.until(() => h.hasStatus(ally, "coverHalf"), 16);
  h.log(`ally inside the tree's space: half cover ${covered}`);
  h.expect(covered, "check 1: an ally in the tree's space has Half Cover");

  // 2. The tree does not cover itself.
  h.expect(!(await h.hasStatus(tree, "coverHalf")), "check 2: the tree itself gets no Half Cover");

  // 3. The ally steps out onto a square next to the tree: the cover is gone.
  await h.script(PLACE(ally.id, beside.x, beside.y));
  const gone = await h.until(async () => !(await h.hasStatus(ally, "coverHalf")), 16);
  h.log(`ally beside the tree: half cover gone ${gone}`);
  h.expect(gone, "check 3: once outside the tree's space the ally loses the Half Cover");
});
