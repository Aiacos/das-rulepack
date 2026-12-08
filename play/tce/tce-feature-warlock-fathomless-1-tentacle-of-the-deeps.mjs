// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./tce-feature-warlock-fathomless-1-tentacle-of-the-deeps.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.dnd-tashas-cauldron.tcoe-character-options.Item.tcoefatTenacleOf";
const SUMMON = "YXMSoR1loPql9AOC";
const ATTACK = "vogig2zFkNBwRk72";
const EFFECT = "exyeWOvVhTafsDDJ";

// covers: the tentacle's attack that hits leaves the item's speed penalty on the foe, which is still there on the foe's turn
// and gone when the warlock's next turn starts; a tentacle summoned during the combat takes no place in the turn order, and a
// second one removes the first. Without the rule the hit places nothing (the item's effect is linked to no activity), the
// tentacle joins the turn order and two tentacles stay on the scene. Hits are repeated until they land (useUntil).
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const warlock = await h.caster();
  const foe = await h.target("mmBanditCaptain0");
  if (!warlock || !foe) { h.expect(false, "the creatures could not be placed"); return; }
  const itemId = await h.give(warlock, ITEM);
  await h.pause(800);
  const actor = h.actorOf(warlock);
  // The name of the item's own effect, read from the lent item: the copy the hit places carries it.
  const name = await h.script(`return ${actor}.items.get(${JSON.stringify(itemId)})?.effects.get(${JSON.stringify(EFFECT)})?.name ?? null;`);

  // Free squares around the warlock, nearest first: inside the scene, under no token, with no wall from the warlock's centre.
  // The first one takes the foe (the attack reaches 10 feet), the next ones the tentacles.
  const freeSquares = async (count) => h.script(`const g = canvas.scene.grid.size;
    const me = canvas.scene.tokens.get(${JSON.stringify(warlock.id)}); const mw = me.width ?? 1;
    const from = { x: me._source.x, y: me._source.y };
    const rest = canvas.scene.tokens.contents.filter((o) => o.id !== me.id);
    const d = canvas.dimensions;
    const inside = (p) => p.x >= d.sceneX && p.y >= d.sceneY && p.x + g <= d.sceneX + d.sceneWidth && p.y + g <= d.sceneY + d.sceneHeight;
    const mid = (p, n) => ({ x: p.x + n * g / 2, y: p.y + n * g / 2 });
    const out = [];
    for (let ring = 1; ring <= 3 && out.length < ${Number(count)}; ring++) {
      for (let dx = -ring; dx < mw + ring; dx++) for (let dy = -ring; dy < mw + ring; dy++) {
        if (out.length >= ${Number(count)}) break;
        if (dx > -ring && dx < mw + ring - 1 && dy > -ring && dy < mw + ring - 1) continue;
        const c = { x: from.x + dx * g, y: from.y + dy * g };
        if (!inside(c)) continue;
        if (rest.some((o) => o._source.x < c.x + g && c.x < o._source.x + (o.width ?? 1) * g
          && o._source.y < c.y + g && c.y < o._source.y + (o.height ?? 1) * g)) continue;
        if (out.some((o) => o.x === c.x && o.y === c.y)) continue;
        if (["move", "sight"].some((type) => CONFIG.Canvas.polygonBackends[type]
          .testCollision(mid(from, mw), mid(c, 1), { type, mode: "any" }))) continue;
        out.push(c);
      }
    }
    return out;`);
  const spots = await freeSquares(3);
  if (!Array.isArray(spots) || spots.length < 3) { h.expect(false, "no free squares around the warlock"); return; }
  const at0 = await ctx.position(foe);
  ctx.restore(() => ctx.call("move-token", { tokenId: foe.id, x: at0.x, y: at0.y, elevation: 0 }).catch(() => {}));
  await ctx.call("move-token", { tokenId: foe.id, x: spots[0].x, y: spots[0].y, elevation: 0 });
  await h.pause(800);

  // Summoned tokens go first afterwards, then the creatures the summoning imported into the world.
  const summoned = [];
  const live = async () => (await ctx.call("list-scene-objects", { type: "Token" })).objects.Token.map((t) => t.id);
  const actorsBefore = await h.script("return game.actors.map((a) => a.id);");
  ctx.restore(async () => {
    const now = await live();
    for (const id of summoned) {
      if (now.includes(id)) await ctx.call("delete-scene-object", { type: "Token", objectId: id }).catch(() => {});
    }
    await h.script(`const before = new Set(${JSON.stringify(actorsBefore)});
      for (const a of game.actors.filter((x) => !before.has(x.id) && !x.getActiveTokens().length)) await a.delete();
      return true;`);
  });

  if (!(await h.combat(warlock, foe))) return;
  await h.pause(800);

  // 1. The attack, repeated until it hits: the slowing effect lands on the foe.
  const placed = await h.fresh(foe);
  const slowed = async () => (await placed()).some((e) => e.name === name);
  const hit = await h.useUntil("hit", { caster: warlock, itemId, activityId: ATTACK, targets: [foe], consume: false }, foe);
  if (!hit) return;
  const on = await h.until(slowed, 12);
  h.log(`effect name: ${name}, on the foe after the hit: ${on}`);
  h.expect(!!name && on, "check 1: the tentacle's hit leaves its speed penalty on the foe");

  // 2. Still there on the foe's turn, gone once the warlock's next turn starts.
  await h.nextTurn();
  const during = await slowed();
  await h.nextTurn();
  const gone = await h.until(async () => !(await slowed()), 12);
  h.log(`on the foe's turn: ${during}, gone at the warlock's next turn: ${gone}`);
  h.expect(during && gone, "check 2: the penalty lasts through the foe's turn and ends as the warlock's next turn starts");

  // 3. A tentacle summoned during the combat: on the scene, outside the turn order.
  const at = (spot) => ({ tokenId: warlock.id, itemId, activityId: SUMMON, x: spot.x, y: spot.y });
  const first = (await ctx.engine("summonAt", at(spots[1]))).tokens?.[0];
  if (!first) { h.expect(false, "the tentacle could not be summoned"); return; }
  summoned.push(first.id);
  await h.pause(2500);
  const turns = await h.script("return (game.combat?.turns ?? []).map((c) => c.tokenId);");
  h.expect((await live()).includes(first.id) && !turns.includes(first.id),
    "check 3: the tentacle is on the scene and takes no place in the turn order");

  // 4. A second tentacle removes the first.
  const second = (await ctx.engine("summonAt", at(spots[2]))).tokens?.[0];
  if (second) summoned.push(second.id);
  await h.pause(2500);
  const now = await live();
  h.expect(!!second && now.includes(second.id) && !now.includes(first.id),
    "check 4: creating a second tentacle removes the first");
});
