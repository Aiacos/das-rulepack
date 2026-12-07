// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import(
  "./rhw-monster-ivan-dilisnya-action-deadly-contraption.json", { with: { type: "json" } })).default;
// The monster is placed from its actor (Compendium.dnd-ravenloft-horrors-within.actors.Actor.rhwIvanDilisnya0); the action is
// its own embedded item (Compendium.dnd-ravenloft-horrors-within.actors.Actor.rhwIvanDilisnya0.Item.oC7Q0PtHVXIN50wI).
const CREATURE = "Compendium.dnd-ravenloft-horrors-within.actors.Actor.rhwIvanDilisnya0";
const ITEM = "oC7Q0PtHVXIN50wI";
const SAVE = "clp8l1sY1eCsU9FA";
const OTHER = "mmBanditCaptain0";
const MARK = "deadly-contraption";
// Under the target's maximum: hit points set above it are cut at the next damage, and the cut reads as damage.
const HP = 30;

// A free square next to a token, farther from another one, with no token on it and no wall in between: one walked step there
// is a willing move of one square (5 ft) that does not bring the walker closer to `away`.
const STEP = (id, awayId) => `const g = canvas.scene.grid.size; const t = canvas.scene.tokens.get(${JSON.stringify(id)});
  const o = canvas.scene.tokens.get(${JSON.stringify(awayId)});
  const at = { x: t._source.x, y: t._source.y }; const away = { x: o._source.x, y: o._source.y };
  const centre = (p) => ({ x: p.x + g / 2, y: p.y + g / 2 }); const R = canvas.dimensions.sceneRect;
  const d0 = Math.hypot(at.x - away.x, at.y - away.y);
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
    const c = { x: at.x + dx * g, y: at.y + dy * g };
    if (c.x < R.x || c.y < R.y || c.x + g > R.x + R.width || c.y + g > R.y + R.height) continue;
    if (Math.hypot(c.x - away.x, c.y - away.y) < d0) continue;
    if (canvas.scene.tokens.contents.some((k) => k.id !== t.id && k._source.x < c.x + g && c.x < k._source.x + (k.width ?? 1) * g
      && k._source.y < c.y + g && c.y < k._source.y + (k.height ?? 1) * g)) continue;
    if (["move", "sight"].some((type) => CONFIG.Canvas.polygonBackends[type]
      .testCollision(centre(at), centre(c), { type, mode: "any" }))) continue;
    return c;
  }
  return null;`;
// The step walked (a "walk" movement action, not a displacement), as a creature moves of its own accord.
const WALK = (id, c) => `const t = canvas.scene.tokens.get(${JSON.stringify(id)});
  await t.move([{ x: ${Number(c.x)}, y: ${Number(c.y)}, elevation: t._source.elevation ?? 0, action: "walk" }]);
  return { x: t._source.x, y: t._source.y };`;

// covers: the save marks the target with the device; one willing step deals the item's slashing damage and the device is gone; a
// second device left alone is still there on the target's turn and gone when Ivan's next turn starts.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const cast = await h.cast({ creature: CREATURE }, { near: "Lanceur", disposition: -1 });
  const ivan = cast?.creature;
  const target = ivan ? await h.target(OTHER) : null;
  if (!ivan || !target) { h.expect(false, "the creatures could not be placed"); return; }
  await h.pause(1000);
  const home = await ctx.position(target);
  ctx.restore(() => ctx.call("move-token", { tokenId: target.id, x: home.x, y: home.y, elevation: 0 }).catch(() => {}));
  // A combat with Ivan first, then the target.
  if (!(await h.combat(ivan, target))) return;
  await h.pause(800);
  const marks = async () => (await h.effects(target))
    .filter((e) => !e.disabled && (e.flags?.["dnd5e-combat"]?.mark ?? e.flags?.mark) === MARK);
  const use = { caster: ivan, itemId: ITEM, activityId: SAVE, targets: [target], consume: false };

  // The save, failed or not: the device is on the target.
  await h.setHp(target, HP);
  const first = await h.use(use);
  await h.until(async () => (await marks()).length === 1, 12);
  h.log(`first use: ${first.outcome(target) ?? "no roll"}, marks ${(await marks()).length}`);
  h.expect((await marks()).length === 1, "check 1: after the save the target carries the device's mark");

  // One willing step of 5 ft: the item's damage activity hurts it, and the device is gone.
  await h.setHp(target, HP);
  const spot = await h.script(STEP(target.id, ivan.id));
  if (!spot) { h.expect(false, "check 2: no free square for the target's step"); return; }
  const walked = await h.script(WALK(target.id, spot));
  h.log(`step: ${JSON.stringify(spot)} -> ${JSON.stringify(walked)}`);
  await h.until(async () => (await h.hp(target)) < HP, 16);
  const hp = await h.hp(target);
  h.expect(hp < HP && HP - hp <= 8, `check 2: the willing step deals the device's damage (${HP} -> ${hp})`);
  h.expect(await h.until(async () => (await marks()).length === 0, 10), "check 3: after the damage the device is gone");

  // A second device, left alone: it lasts through the target's turn and ends when Ivan's next turn starts.
  await h.use(use);
  await h.until(async () => (await marks()).length === 1, 12);
  if (!(await h.nextTurn())) return;
  await h.pause(1500);
  h.expect((await marks()).length === 1, "check 4: at the start of the target's turn the second device is still there");
  if (!(await h.nextTurn())) return;
  h.expect(await h.until(async () => (await marks()).length === 0, 12), "check 5: when Ivan's next turn starts the device is gone");
});
