// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./tce-feat-gunner.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.dnd-tashas-cauldron.tcoe-character-options.Item.tcoeFeatGunner00";
const FOE = "mmBandit00000000";
const CLOSE = "situation.closeCombat";

// A page script: the first weapon of the token's actor whose attack is a ranged one (the Bandit's light crossbow), or null.
const RANGED = (tokenId) => `const actor = canvas.scene.tokens.get(${JSON.stringify(tokenId)})?.actor;
  const w = (actor?.items ?? []).find((i) => (i.type === "weapon")
    && i.system.activities.some((a) => (a.type === "attack") && (a.attack?.type?.value === "ranged")));
  return w ? { id: w.id, name: w.name } : null;`;
// A page script: a copy of that weapon on the caster's actor, for the caster's own shot.
const LEND = (fromId, toId, itemId) => `const from = canvas.scene.tokens.get(${JSON.stringify(fromId)})?.actor;
  const to = canvas.scene.tokens.get(${JSON.stringify(toId)})?.actor;
  const src = from?.items.get(${JSON.stringify(itemId)});
  if (!src || !to) return null;
  const data = src.toObject(); delete data._id;
  const [made] = await to.createEmbeddedDocuments("Item", [data]);
  return made?.id ?? null;`;
const DROP = (toId, itemId) => `const to = canvas.scene.tokens.get(${JSON.stringify(toId)})?.actor;
  await to?.items.get(${JSON.stringify(itemId)})?.delete(); return true;`;

// covers: with a foe next to the caster, the caster's crossbow shot has the close-combat Disadvantage before the feat is
// lent and loses it once the feat is held; the foe's own shot at the caster keeps it.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const caster = await h.caster();
  const foe = await h.target(FOE);
  if (!caster || !foe) { h.expect(false, "the creatures could not be placed"); return; }
  const grid = await ctx.gridSize();
  const home = await ctx.position(foe);
  const spot = await ctx.position(caster);
  ctx.restore(async () => {
    await ctx.call("move-token", { tokenId: foe.id, x: home.x, y: home.y, elevation: home.elevation ?? 0 }).catch(() => {});
  });

  const bow = await h.script(RANGED(foe.id));
  if (!bow) { h.expect(false, `the ${FOE} carries no ranged weapon: nothing could be checked`); return; }
  const lent = await h.script(LEND(foe.id, caster.id, bow.id));
  if (!lent) { h.expect(false, "the ranged weapon could not be handed to the caster"); return; }
  ctx.restore(() => h.script(DROP(caster.id, lent)).catch(() => null));

  // The foe is moved one square from the caster, along the first of the four directions it really reaches.
  const placeFoe = async (squares) => {
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const to = { x: spot.x + dx * squares * grid, y: spot.y + dy * squares * grid };
      await ctx.call("move-token", { tokenId: foe.id, ...to, elevation: spot.elevation ?? 0 }).catch(() => null);
      await h.pause(1200);
      const at = await ctx.position(foe);
      if (at.x === to.x && at.y === to.y) return true;
    }
    return false;
  };
  if (!(await placeFoe(1))) { h.expect(false, "the foe could not be placed next to the caster"); return; }

  const reasons = (attackerId, targetId, weapon) => ctx.engine("attackReasons", { attackerId, targetId, itemId: weapon });
  const close = (r) => (r?.disadvantage ?? []).includes(CLOSE);

  // Without the feat: the adjacent foe imposes the close-combat Disadvantage on the caster's shot.
  const before = await reasons(caster.id, foe.id, lent);
  h.log(`without the feat: ${JSON.stringify(before?.disadvantage ?? null)}, adjacent ${JSON.stringify(before?.adjacentHostiles ?? null)}`);
  h.expect(close(before), "check 1: without the feat, the caster's crossbow shot at an adjacent foe has the close-combat Disadvantage");

  // The feat is lent: the same shot, from the same square, no longer has it.
  await h.give(caster, ITEM);
  await h.pause(800);
  const after = await reasons(caster.id, foe.id, lent);
  h.log(`with the feat: ${JSON.stringify(after?.disadvantage ?? null)}, adjacent ${JSON.stringify(after?.adjacentHostiles ?? null)}`);
  h.expect(!!after && (after.adjacentHostiles ?? []).length > 0 && !close(after),
    "check 2: holding the feat, the same shot with the foe still adjacent has no close-combat Disadvantage");

  // The relief is the holder's alone: the foe's own crossbow shot at the caster keeps it.
  const theirs = await reasons(foe.id, caster.id, bow.id);
  h.log(`the foe's shot: ${JSON.stringify(theirs?.disadvantage ?? null)}`);
  h.expect(close(theirs), "check 3: the adjacent foe's own crossbow shot at the caster still has the close-combat Disadvantage");
});
