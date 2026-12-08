// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./au-spell-illusory-dragon.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.dnd-arcana-unleashed.spells.Item.aunIllusoryDralw";
const SUMMON = "feMpFNp0RXdbDXrD";
const FOE = "mmBanditCaptain0";
const CELLS = 12;   // 60 feet in 5-foot squares

// covers: on the caster's turn the summoned dragon may move 60 feet; its appearance use on the cast turn costs nothing, its
// walk then spends the caster's Bonus Action; on the foe's turn it cannot move.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const caster = await h.caster();
  const foe = await h.target(FOE);
  if (!caster || !foe) { h.expect(false, "the creatures could not be placed"); return; }
  const itemId = await h.give(caster, ITEM, { spell: true });
  await h.pause(800);
  const grid = await ctx.gridSize();
  const cell = Number(await h.script("return canvas.scene.grid.distance;")) || 5;
  const p = await ctx.position(caster);

  // The summon imports its dragon into the world: the tokens this run summoned go first, then the actors it imported.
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

  // A free strip three squares high and five wide (a Huge dragon, then two squares of walk), above or below the caster's row.
  const strip = await h.script(`const g = canvas.scene.grid.size; const at = { x: ${Number(p.x)}, y: ${Number(p.y)} };
    const dims = canvas.scene.dimensions; const others = canvas.scene.tokens.contents;
    const free = (x, y, w, ht) => x >= dims.sceneX && y >= dims.sceneY && x + w * g <= dims.sceneX + dims.sceneWidth
      && y + ht * g <= dims.sceneY + dims.sceneHeight
      && !others.some((o) => o._source.x < x + w * g && x < o._source.x + (o.width ?? 1) * g
        && o._source.y < y + ht * g && y < o._source.y + (o.height ?? 1) * g);
    for (const dy of [3, -5, 4, -6, 6, -8]) for (const dx of [0, 1, -1, 2, 6, 8]) {
      const x = at.x + dx * g; const y = at.y + dy * g;
      if (!free(x, y, 5, 3)) continue;
      const a = { x: x + 1.5 * g, y: y + 1.5 * g }; const b = { x: x + 3.5 * g, y: y + 1.5 * g };
      if (CONFIG.Canvas.polygonBackends.move.testCollision(a, b, { type: "move", mode: "any" })) continue;
      return { x, y };
    }
    return null;`);
  if (!strip) { h.expect(false, "no free strip for the dragon near the caster"); return; }

  // A combat with the caster first, on the caster's turn.
  if (!(await h.combat(caster, foe))) return;
  await h.pause(800);
  const current = async () => h.script("return game.combat?.combatant?.tokenId ?? null;");
  if ((await current()) !== caster.id && !(await h.casterTurn(caster))) { h.expect(false, "the caster's turn never came"); return; }

  const s = await ctx.engine("summonAt", { tokenId: caster.id, itemId, activityId: SUMMON, x: strip.x, y: strip.y })
    .catch((err) => ({ error: err.message }));
  const dragon = s?.tokens?.[0];
  if (!dragon) { h.log(`summonAt: ${JSON.stringify(s)}`); h.expect(false, "the dragon could not be summoned"); return; }
  summoned.push(dragon.id);
  await h.pause(2500);
  const turns = await h.script("return (game.combat?.turns ?? []).map((c) => c.tokenId);");
  h.log(`dragon ${dragon.name} (${dragon.id}); in the turn order: ${(turns ?? []).includes(dragon.id)}`);

  const capCells = async () => {
    const m = await ctx.engine("movement", { tokenId: dragon.id }).catch(() => null);
    return Number.isFinite(m?.cap) ? m.cap / cell : null;
  };
  const bonus = async () => Number((await ctx.engine("budget", { tokenId: caster.id }).catch(() => null))?.bonus);

  const onCaster = await capCells();
  h.log(`caster's turn: dragon may move ${onCaster ?? "without limit"} square(s)`);
  h.expect(onCaster !== null && Math.abs(onCaster - CELLS) < 0.05, "check 1: on the caster's turn the dragon may move 60 feet, no more");

  // The dragon's appearance (its own save activity, read on the placed actor) used on the foe in the cast turn.
  const appearance = await h.script(`const a = canvas.scene.tokens.get(${JSON.stringify(dragon.id)})?.actor;
    const item = a?.items.find((i) => i.system.identifier === "frightening-appearance")
      ?? a?.items.find((i) => i.name.toLowerCase().includes("frightening"));
    const act = item?.system.activities?.find((x) => x.type === "save");
    return item && act ? { item: item.id, activity: act.id } : null;`);
  const before = await bonus();
  if (!appearance) { h.expect(false, "the dragon carries no appearance save"); return; }
  await h.setHp(foe, 100);
  const used = await ctx.use({ tokenId: dragon.id, itemId: appearance.item, activityId: appearance.activity,
    targetTokenIds: [foe.id], consume: false }).catch((err) => ({ error: err.message }));
  if (used?.usageMessageId) await ctx.settle(used.usageMessageId).catch(() => null);
  await h.pause(2500);
  const afterAppearance = await bonus();
  h.log(`caster's bonus action: ${before} before, ${afterAppearance} after the appearance (${used?.error ?? "used"})`);
  h.expect(!!used?.usageMessageId && before >= 1 && afterAppearance === before,
    "check 2: the appearance used on the cast turn does not spend the caster's Bonus Action");

  // The dragon walks two squares: the move is a command, paid with the caster's Bonus Action.
  const from = await ctx.position(dragon);
  const moved = await ctx.engine("move", { tokenId: dragon.id, point: { x: strip.x + 3.5 * grid, y: strip.y + 1.5 * grid } },
    { timeoutMs: 25000 }).catch((err) => ({ error: err.message }));
  const spent = await h.until(async () => (await bonus()) === afterAppearance - 1, 16);
  const to = await ctx.position(dragon);
  h.log(`dragon walk: ${from.x},${from.y} -> ${to.x},${to.y} (${moved?.error ?? "moved"}); caster's bonus action now ${await bonus()}`);
  h.expect(to.x !== from.x && spent, "check 3: walking the dragon spends the caster's Bonus Action");

  await h.nextTurn();
  const who = await current();
  const onFoe = await capCells();
  h.log(`next turn (${who === foe.id ? "the foe's" : `token ${who}`}): dragon may move ${onFoe ?? "without limit"} square(s)`);
  h.expect(who === foe.id && onFoe !== null && onFoe < 1, "check 4: on the foe's turn the dragon cannot be moved");
});
