// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./frhof-feature-ranger-winter-walker-15-frozen-haunt.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.dnd-heroes-faerun.options.Item.hofWiwFrozenHaun";
const ADOPT = "DSD6panmxvWFqSRp";
const FOE = "mmBanditCaptain0";
// A page script: a free square beside a token, clear of other tokens, walls and sight blockers, or null.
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
// A page script: the engine's emanation cards spoken from a token since `t0` (the page's clock), with their moment.
const PULSES = (tokenId, t0) => `const src = canvas.scene.tokens.get(${JSON.stringify(tokenId)})?.uuid;
  return game.messages.contents.filter((m) => m.timestamp >= ${Number(t0) || 0}
    && m.flags?.["dnd5e-combat"]?.areaTick?.event === "emanation" && m.flags["dnd5e-combat"].areaTick.source === src)
    .map((m) => ({ id: m.id, moment: m.flags["dnd5e-combat"].areaTick.moment }));`;

// covers: held but not adopted, the form sends no cold pulse at the ranger's turn start; adopting it sends one at once
// that costs the foe beside the ranger hit points, and the ranger's next turn start sends another.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const ranger = await h.caster();
  const foe = await h.target(FOE);
  if (!ranger || !foe) { h.expect(false, "the creatures could not be placed"); return; }
  const itemId = await h.give(ranger, ITEM);
  await h.pause(1000);
  const spot = await h.script(BESIDE(ranger.id, foe.id));
  if (!spot) { h.expect(false, "no free square beside the ranger"); return; }
  await ctx.call("move-token", { tokenId: foe.id, x: spot.x, y: spot.y, elevation: 0 });
  await h.pause(1000);
  await h.setHp(foe, 60);
  const now = () => h.script("return Date.now();");
  const pulses = async (t0, moment) => ((await h.script(PULSES(ranger.id, t0))) ?? []).filter((p) => p.moment === moment);
  // Waits for a pulse card of that moment since t0, settles it, and returns the hit points the foe lost to it (null: no card).
  const pulseCost = async (t0, moment) => {
    let card = null;
    await h.until(async () => { card = (await pulses(t0, moment))[0] ?? null; return !!card; }, 24);
    if (!card) return null;
    const before = await h.hp(foe);
    await ctx.settle(card.id).catch(() => null);
    await h.until(async () => (await h.hp(foe)) < before, 16);
    return before - (await h.hp(foe));
  };

  if (!(await h.combat(ranger, foe))) return;
  await h.pause(800);

  // Check 1: the feature held, the form not adopted: the ranger's turn comes back with no pulse.
  const t0 = await now();
  await h.casterTurn(ranger);
  await h.pause(4000);
  const idle = await pulses(t0, "ownTurnStart");
  h.log(`pulses at the ranger's turn start before the form: ${idle.length}`);
  h.expect(idle.length === 0, "check 1: without the form, the ranger's turn start sends no cold pulse");

  // Check 2: adopting the form (the item's enchantment on itself) sends the pulse at once, on the foe beside the ranger.
  const t1 = await now();
  const used = await ctx.use({ tokenId: ranger.id, itemId, activityId: ADOPT, targetTokenIds: [], consume: false });
  if (used?.usageMessageId) await ctx.settle(used.usageMessageId).catch(() => null);
  const first = await pulseCost(t1, "atStart");
  h.log(`pulse on adopting the form: foe lost ${first}`);
  h.expect(first !== null && first >= 2 && first <= 8, "check 2: adopting the form deals 2d4 cold to the foe within 15 feet");

  // Check 3: with the form on, the ranger's next turn start sends the pulse again.
  await h.setHp(foe, 60);
  const t2 = await now();
  await h.casterTurn(ranger);
  const next = await pulseCost(t2, "ownTurnStart");
  h.log(`pulse at the ranger's next turn start: foe lost ${next}`);
  h.expect(next !== null && next >= 2 && next <= 8, "check 3: in the form, the ranger's turn start deals 2d4 cold to the foe again");
});
