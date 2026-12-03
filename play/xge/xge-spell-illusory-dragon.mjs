// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./xge-spell-illusory-dragon.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.world.ddb-base-world-ddb-spells.Item.ddbIllusoDrago14";
const SUMMON = "summonIllusDrago";
const FOE = "mmBanditCaptain0";
const CELLS = 12;   // 60 feet in 5-foot squares (the scene's own unit, whatever it is, gives the same count)

// covers: the summoned dragon, piloted by its caster, may move 12 squares on the caster's turn, none on the foe's turn, and
// 12 again when the caster's turn comes back.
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
  const summoned = [];
  const live = async () => (await ctx.call("list-scene-objects", { type: "Token" })).objects.Token.map((t) => t.id);
  // The summon imports its creature into the world. Afterwards: the tokens this run summoned go first, then the creatures
  // it imported (a restore of its own would run before the tokens are gone).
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

  // A combat with fixed initiatives (the caster at 20, the foe at 10), on the caster's turn.
  if (!(await h.combat(caster, foe))) return;
  await h.pause(800);
  const current = async () => {
    const s = typeof ctx.combat === "function" ? await ctx.combat() : null;
    const c = s?.combat ?? s?.combats?.[0] ?? s ?? null;
    return (c?.combatants ?? []).find((x) => x.id === c.currentCombatantId)?.tokenId ?? null;
  };
  if ((await current()) !== caster.id && !(await h.casterTurn(caster))) {
    h.expect(false, "the caster's turn never came");
    return;
  }

  // The dragon is placed two squares below the caster (the row to the east holds the arena's own tokens).
  const s = await ctx.engine("summonAt", { tokenId: caster.id, itemId, activityId: SUMMON, x: p.x, y: p.y + 2 * grid });
  const dragon = s?.tokens?.[0];
  if (!dragon) { h.expect(false, "the dragon could not be summoned"); return; }
  summoned.push(dragon.id);
  await h.pause(2500);
  const turns = await h.script("return (game.combat?.turns ?? []).map((c) => c.tokenId);");
  h.log(`dragon ${dragon.name} (${dragon.id}); in the turn order: ${(turns ?? []).includes(dragon.id)}`);

  // How far the engine lets the dragon go now, in squares (null: no limit, as for a token the engine does not pilot).
  const capCells = async () => {
    const m = await ctx.engine("movement", { tokenId: dragon.id }).catch(() => null);
    return Number.isFinite(m?.cap) ? m.cap / cell : null;
  };

  const onCaster = await capCells();
  h.log(`caster's turn: dragon may move ${onCaster ?? "without limit"} square(s)`);
  h.expect(onCaster !== null && Math.abs(onCaster - CELLS) < 0.05,
    "check 1: on the caster's turn the dragon may move 60 feet, no more");

  await h.nextTurn();
  const who = await current();
  const onFoe = await capCells();
  h.log(`next turn (${who === foe.id ? "the foe's" : `token ${who}`}): dragon may move ${onFoe ?? "without limit"} square(s)`);
  h.expect(who === foe.id && onFoe !== null && onFoe < 1, "check 2: on the foe's turn the dragon cannot be moved");

  const back = await h.casterTurn(caster);
  const again = await capCells();
  h.log(`caster's turn again (${back}): dragon may move ${again ?? "without limit"} square(s)`);
  h.expect(back && again !== null && Math.abs(again - CELLS) < 0.05,
    "check 3: when the caster's turn comes back the dragon may move 60 feet again");
});
