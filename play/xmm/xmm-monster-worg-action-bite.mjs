// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./xmm-monster-worg-action-bite.json", { with: { type: "json" } })).default;
// The monster is placed from its compendium actor; the bite is its own embedded item (the id at the end of the item uuid).
const CREATURE = "mmWorg0000000000";
const BITE = { itemId: "mmBite0000000000", activityId: "xWlMeXFjELfSUWX9" };
const FOE = "mmBanditCaptain0";
const MARK = "xmm-worg-bite";

// covers: a hit marks the target; the next attack roll against it has Advantage and spends the mark, the one after is
// normal; unspent, the mark ends when the worg's next turn starts.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const cast = await h.cast({ creature: CREATURE }, { near: "Cible lointaine", disposition: -1 });
  const creature = cast?.creature;
  const others = creature ? await h.cast({ foe: FOE }, { near: "Lanceur", disposition: 1 }) : null;
  const foe = others?.foe;
  if (!creature || !foe) { h.expect(false, "the creatures could not be placed"); return; }
  await h.pause(1000);
  // The foe on a free square beside the worg, with no wall in between (as the played warrior-commander scenario does).
  const beside = await h.script(`const g = canvas.scene.grid.size; const t = canvas.scene.tokens.get(${JSON.stringify(creature.id)});
    const at = { x: t._source.x, y: t._source.y }; const me = ${JSON.stringify(foe.id)};
    const rest = canvas.scene.tokens.contents.filter((o) => o.id !== me && o.id !== t.id);
    const w = t.width ?? 1; const hh = t.height ?? 1;
    const centre = (p) => ({ x: p.x + g / 2, y: p.y + g / 2 });
    for (const [dx, dy] of [[w, 0], [-1, 0], [0, hh], [0, -1]]) {
      const c = { x: at.x + dx * g, y: at.y + dy * g };
      if (rest.some((o) => o._source.x < c.x + g && c.x < o._source.x + (o.width ?? 1) * g
        && o._source.y < c.y + g && c.y < o._source.y + (o.height ?? 1) * g)) continue;
      if (["move", "sight"].some((type) => CONFIG.Canvas.polygonBackends[type]
        .testCollision(centre(at), centre(c), { type, mode: "any" }))) continue;
      return c;
    }
    return null;`);
  if (!beside) { h.expect(false, "no free square beside the worg"); return; }
  await ctx.call("move-token", { tokenId: foe.id, x: beside.x, y: beside.y, elevation: 0 });
  await h.pause(1000);
  await h.combat(creature, foe);
  await h.pause(800);

  // The engine's mark of the rule, read on the foe's own actor; the mode of the worg's last attack roll.
  const marks = async () => Number(await h.script(`return (${h.actorOf(foe)}?.effects ?? [])
    .filter((e) => !e.disabled && e.getFlag("dnd5e-combat", "mark") === ${JSON.stringify(MARK)}).length;`)) || 0;
  const lastMode = () => h.script(`const m = game.messages.contents
    .filter((x) => x.type === "attack" && x.speaker?.token === ${JSON.stringify(creature.id)}).at(-1);
    return m?.rolls?.[0]?.options?.advantageMode ?? null;`);
  // A bite whose d20s are forced to a natural 1: it misses, so it leaves no new mark (two draws: one more if rolled with Advantage).
  const missedBite = async () => {
    await h.setHp(foe, 100);
    await ctx.engine("rigD20", { face: 1, count: 2 });
    const done = await h.use({ caster: creature, ...BITE, targets: [foe], consume: false });
    await h.pause(1500);
    return { outcome: done.outcome(foe), mode: await lastMode() };
  };

  // A bite that lands marks the foe.
  if (!await h.useUntil("hit", { caster: creature, ...BITE, targets: [foe], consume: false }, foe)) return;
  await h.pause(1500);
  const marked = await marks();
  h.expect(marked === 1, "check 1: a hit leaves the bite's mark on the target");

  // The next attack roll against the foe has Advantage and spends the mark; the following one is normal.
  const first = await missedBite();
  const left = await marks();
  const second = await missedBite();
  h.log(`mark on the target ${marked} -> ${left}; attack rolls against it: ${first.outcome} mode ${first.mode}, `
    + `then ${second.outcome} mode ${second.mode}`);
  h.expect(first.outcome === "miss" && first.mode === 1 && left === 0,
    "check 2: the next attack roll against the target has Advantage and spends the mark");
  h.expect(second.outcome === "miss" && second.mode === 0, "check 3: the attack roll after it is normal");

  // Unspent, the mark ends when the worg's next turn starts, not before.
  if (!await h.useUntil("hit", { caster: creature, ...BITE, targets: [foe], consume: false }, foe)) return;
  await h.pause(1500);
  const again = await marks();
  await h.nextTurn();
  await h.pause(1500);
  const duringFoeTurn = await marks();
  await h.nextTurn();
  const gone = await h.until(async () => (await marks()) === 0, 10);
  h.log(`a second mark: ${again} after the hit, ${duringFoeTurn} during the target's turn, gone at the worg's turn: ${gone}`);
  h.expect(again === 1 && duringFoeTurn === 1 && gone, "check 4: unspent, the mark is gone once the worg begins its next turn");
});
