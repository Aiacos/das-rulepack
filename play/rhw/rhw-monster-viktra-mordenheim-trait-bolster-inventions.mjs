// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./rhw-monster-viktra-mordenheim-trait-bolster-inventions.json", { with: { type: "json" } })).default;
// The monster itself, placed from its compendium uuid; the feature is its own embedded item (the id at the end of the item uuid
// Compendium.dnd-ravenloft-horrors-within.actors.Actor.rhwViktraMordenh.Item.7yX4JhsnwQj8nz3s).
const CREATURE = ["Compendium.dnd-ravenloft-horrors-within.actors.Actor.rhwViktraMordenh", "rhwViktraMordenh"];
const ITEM = "7yX4JhsnwQj8nz3s";
const HEAL = "mDsy1WKnpta30Zzg";
// A Construct (animated armor) and a humanoid (bandit captain) of the Monster Manual.
const CONSTRUCT = "mmAnimatedArmor0";
const HUMANOID = "mmBanditCaptain0";

// A free square sharing a side with a token's footprint (any size), with no wall in between; `me` is the token to be moved.
const BESIDE = (id, me) => `const g = canvas.scene.grid.size; const t = canvas.scene.tokens.get(${JSON.stringify(id)});
  const at = { x: t._source.x, y: t._source.y }; const w = t.width ?? 1; const hh = t.height ?? 1;
  const rest = canvas.scene.tokens.contents.filter((o) => o.id !== ${JSON.stringify(me)} && o.id !== t.id);
  const centre = (p) => ({ x: p.x + g / 2, y: p.y + g / 2 });
  const ring = [];
  for (let i = 0; i < w; i++) { ring.push([i, -1]); ring.push([i, hh]); }
  for (let j = 0; j < hh; j++) { ring.push([-1, j]); ring.push([w, j]); }
  ring.push([-1, -1], [w, -1], [-1, hh], [w, hh]);   // the corners are within 5 feet too
  for (const [dx, dy] of ring) {
    const c = { x: at.x + dx * g, y: at.y + dy * g };
    if (c.x < 0 || c.y < 0 || c.x + g > canvas.dimensions.sceneWidth + canvas.dimensions.sceneX
      || c.y + g > canvas.dimensions.sceneHeight + canvas.dimensions.sceneY) continue;
    if (rest.some((o) => o._source.x < c.x + g && c.x < o._source.x + (o.width ?? 1) * g
      && o._source.y < c.y + g && c.y < o._source.y + (o.height ?? 1) * g)) continue;
    const from = { x: at.x + Math.min(Math.max(dx, 0), w - 1) * g, y: at.y + Math.min(Math.max(dy, 0), hh - 1) * g };
    if (["move", "sight"].some((type) => CONFIG.Canvas.polygonBackends[type]
      .testCollision(centre(from), centre(c), { type, mode: "any" }))) continue;
    return c;
  }
  return null;`;

// covers: at the end of Viktra's turn a friendly Construct beside her gains the temporary hit points, a friendly humanoid and
// a hostile Construct beside her gain none, and nothing is gained at the end of a turn she spends incapacitated.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const cast = await h.cast({ viktra: CREATURE }, { near: "Lanceur", disposition: -1 });
  const viktra = cast?.viktra;
  if (!viktra) { h.expect(false, "Viktra could not be placed"); return; }
  const at = await ctx.position(viktra);
  const mates = await h.cast({ golem: CONSTRUCT, aide: HUMANOID }, { near: { x: at.x, y: at.y }, disposition: -1 });
  const foes = await h.cast({ rival: CONSTRUCT }, { near: { x: at.x, y: at.y }, disposition: 1 });
  const golem = mates?.golem;
  const aide = mates?.aide;
  const rival = foes?.rival;
  if (!golem || !aide || !rival) { h.expect(false, "the other creatures could not be placed"); return; }
  await h.pause(1000);
  // Each of the three moved onto a free square sharing a side with Viktra (within the 5-foot radius).
  for (const t of [golem, aide, rival]) {
    const spot = await h.script(BESIDE(viktra.id, t.id));
    if (!spot) { h.expect(false, "no free square beside Viktra"); return; }
    await ctx.call("move-token", { tokenId: t.id, x: spot.x, y: spot.y, elevation: 0 });
    await h.pause(700);
  }
  const held = await h.script(`return !!${h.actorOf(viktra)}?.items.get(${JSON.stringify(ITEM)})?.system.activities.get(${JSON.stringify(HEAL)});`);
  h.log(`Viktra holds the feature's heal activity: ${held}`);

  // Temporary hit points read and written on each token's own actor; all put back to what they were.
  const tempOf = async (t) => Number(await h.script(`return ${h.actorOf(t)}?.system.attributes.hp.temp ?? 0;`)) || 0;
  const setTemp = (t, n) => h.script(`await ${h.actorOf(t)}.update({ "system.attributes.hp.temp": ${Number(n)} }); return true;`);
  for (const t of [golem, aide, rival]) {
    const was = await tempOf(t);
    ctx.restore(() => setTemp(t, was));
    await setTemp(t, 0);
  }

  const tickOf = (m) => m.flags?.["dnd5e-combat"]?.areaTick ?? m.flags?.areaTick ?? null;
  const endTick = async (bound) => {
    for (let k = 0; k < 20; k++) {
      await h.pause(500);
      const found = (await ctx.messagesSince(bound)).find((m) => m.type === "usage"
        && tickOf(m)?.event === "emanation" && tickOf(m)?.moment === "ownTurnEnd"
        && tickOf(m)?.key === "bolster-inventions") ?? null;
      if (found) return found;
    }
    return null;
  };

  // A combat with Viktra first: her turn ends at the next turn change.
  if (!(await h.combat(viktra, golem))) return;
  await h.pause(800);
  let bound = await ctx.lastMessageId();
  if (!(await h.nextTurn())) return;
  const tick = await endTick(bound);
  h.log(`end of Viktra's turn: ${tick ? `emanation card ${tick.id}` : "no emanation card"}`);
  h.expect(!!tick, "check 1: the end of Viktra's turn plays the feature as an emanation");
  if (!tick) return;
  const activity = await h.script(`const a = game.messages.get(${JSON.stringify(tick.id)})?.getAssociatedActivity?.();
    return a ? { id: a.id, item: a.item?.id ?? null } : null;`);
  await ctx.settle(tick.id);
  await h.pause(1500);
  const [g1, a1, r1] = [await tempOf(golem), await tempOf(aide), await tempOf(rival)];
  h.log(`emanation: activity ${activity?.id ?? "none"} of item ${activity?.item ?? "none"}; temporary hit points:`
    + ` friendly construct ${g1}, friendly humanoid ${a1}, hostile construct ${r1}`);
  h.expect(activity?.id === HEAL && activity?.item === ITEM && g1 === 5,
    "check 2: the friendly Construct beside Viktra gains 5 temporary hit points from the feature's heal");
  h.expect(a1 === 0, "check 3: a friendly creature that is not a Construct gains none");
  h.expect(r1 === 0, "check 4: a hostile Construct beside Viktra gains none");

  // Back to Viktra's turn, then Incapacitated: the end of that turn gives nothing.
  if (!(await h.nextTurn())) return;
  await setTemp(golem, 0);
  await h.status(viktra, "incapacitated");
  await h.pause(1000);
  bound = await ctx.lastMessageId();
  if (!(await h.nextTurn())) return;
  const second = await endTick(bound);
  if (second) {
    try { await ctx.settle(second.id, { timeoutMs: 15000 }); } catch (e) { h.log(`second card not settled: ${String(e?.message ?? e).slice(0, 80)}`); }
  }
  await h.pause(2000);
  const g2 = await tempOf(golem);
  h.log(`end of a turn Viktra spends incapacitated: card ${second ? second.id : "none"}, friendly construct ${g2}`);
  h.expect(g2 === 0, "check 5: while Viktra is incapacitated, the friendly Construct gains nothing at her turn's end");
});
