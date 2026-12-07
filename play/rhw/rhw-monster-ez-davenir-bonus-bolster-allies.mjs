// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./rhw-monster-ez-davenir-bonus-bolster-allies.json", { with: { type: "json" } })).default;
// The monster is placed from its compendium actor; the feature is its own embedded item (the id at the end of the item uuid
// Compendium.dnd-ravenloft-horrors-within.actors.Actor.rhwEzdAvenir0000.Item.X2TcdltZnddvrAvV).
const CREATURE = ["Compendium.dnd-ravenloft-horrors-within.actors.Actor.rhwEzdAvenir0000", "rhwEzdAvenir0000"];
const ITEM = "X2TcdltZnddvrAvV";
const ACTIVITY = "QxPMPhodLHuq0eWf";
const ALLY = "mmBanditCaptain0";
const FOE = "mmKnight00000000";
const SCIMITAR = { itemId: "w3cX0piuU875Hc2M", activityId: "YOx3cikY6oPu6Ojh" };
// The engine's question (which of the two effects) lists them in the activity's order: the advantage one, then resistances.
const ADVANTAGE = 0;
const RESISTANCE = 1;
// A free square beside a token, with no wall in between.
const BESIDE = (id, me) => `const g = canvas.scene.grid.size; const t = canvas.scene.tokens.get(${JSON.stringify(id)});
  const at = { x: t._source.x, y: t._source.y };
  const rest = canvas.scene.tokens.contents.filter((o) => o.id !== ${JSON.stringify(me)} && o.id !== t.id);
  const centre = (p) => ({ x: p.x + g / 2, y: p.y + g / 2 });
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const c = { x: at.x + dx * g, y: at.y + dy * g };
    if (rest.some((o) => o._source.x < c.x + g && c.x < o._source.x + (o.width ?? 1) * g
      && o._source.y < c.y + g && c.y < o._source.y + (o.height ?? 1) * g)) continue;
    if (["move", "sight"].some((type) => CONFIG.Canvas.polygonBackends[type]
      .testCollision(centre(at), centre(c), { type, mode: "any" }))) continue;
    return c;
  }
  return null;`;

// covers: the advantage option gives the ally's next attack Advantage and is spent by it; the resistance option stays through
// the ally's turn and is removed when that turn ends.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const cast = await h.cast({ ez: CREATURE, ally: ALLY }, { near: "Lanceur", disposition: -1 });
  const ez = cast?.ez;
  const ally = cast?.ally;
  const others = ez && ally ? await h.cast({ foe: FOE }, { near: "Cible", disposition: 1 }) : null;
  const foe = others?.foe;
  if (!ez || !ally || !foe) { h.expect(false, "the creatures could not be placed"); return; }
  await h.pause(1000);
  const spot = await h.script(BESIDE(ally.id, foe.id));
  if (!spot) { h.expect(false, "no free square beside the ally"); return; }
  await ctx.call("move-token", { tokenId: foe.id, x: spot.x, y: spot.y, elevation: 0 });
  await h.pause(1000);
  await h.combat(ez, ally);
  await h.pause(800);

  const isResistance = (e) => JSON.stringify(e?.changes ?? e?.system?.changes ?? []).includes("traits.dr");
  const idOf = (e) => e?._id ?? e?.id;
  // One use of the feature on the ally, the engine's question answered with `pick`; the effects it placed, read back.
  const bolster = async (pick) => {
    const placed = await h.fresh(ally);
    let asking = true;
    const answering = (async () => { while (asking) await h.answer(pick, 2); })();
    const used = await ctx.use({ tokenId: ez.id, itemId: ITEM, activityId: ACTIVITY, targetTokenIds: [ally.id], consume: false });
    if (used?.used === false || !used?.usageMessageId) {
      asking = false;
      await answering;
      throw new Error(`the use of activity ${ACTIVITY} was refused (${used?.reason ?? used?.error ?? "no usage message"})`);
    }
    await h.until(async () => (await placed()).length > 0, 30);
    asking = false;
    await answering;
    await h.pause(800);
    return placed();
  };
  // The advantage mode of the last attack roll a token made (1: Advantage, 0: normal, -1: Disadvantage).
  const lastMode = (token) => h.script(`const m = game.messages.contents
    .filter((x) => x.type === "attack" && x.speaker?.token === ${JSON.stringify(token.id)}).at(-1);
    return m?.rolls?.[0]?.options?.advantageMode ?? null;`);
  const strike = async () => {
    await h.setHp(foe, 200);
    await h.use({ caster: ally, ...SCIMITAR, targets: [foe], consume: false });
    await h.pause(1500);
    return lastMode(ally);
  };

  // The advantage option: one effect without resistances lands on the ally.
  const first = await bolster(ADVANTAGE);
  const mark = first.length === 1 && !isResistance(first[0]) ? idOf(first[0]) : null;
  h.log(`advantage option: ${first.length} new effect(s), resistance ${first.some(isResistance)}`);
  h.expect(!!mark, "check 1: the advantage option places its effect on the ally");
  if (!mark) return;

  // The ally's next attack roll has Advantage and spends the effect; the one after is normal.
  const modeOne = await strike();
  const spent = await h.until(async () => !(await h.effects(ally)).some((e) => idOf(e) === mark), 10);
  const modeTwo = await strike();
  h.log(`attack modes: ${modeOne}, then ${modeTwo}; effect spent ${spent}`);
  h.expect(modeOne === 1 && spent, "check 2: the ally's next attack roll has Advantage and spends the effect");
  h.expect(modeTwo === 0, "check 3: the ally's following attack roll is normal");

  // The resistance option, still during Ez's turn: it stays through the ally's turn and is removed when that turn ends.
  const second = await bolster(RESISTANCE);
  const shield = second.find(isResistance);
  const shieldId = shield ? idOf(shield) : null;
  const present = async () => (await h.effects(ally)).some((e) => idOf(e) === shieldId && !e.disabled);
  await h.nextTurn();
  await h.pause(1500);
  const duringTurn = !!shieldId && (await present());
  h.log(`resistance option: placed ${!!shieldId}, still there during the ally's turn ${duringTurn}`);
  h.expect(duringTurn, "check 4: the resistance option is on the ally and lasts through the ally's turn");
  await h.nextTurn();
  const removed = await h.until(async () => !(await h.effects(ally)).some((e) => idOf(e) === shieldId), 12);
  h.log(`resistance effect removed once the ally's turn ended: ${removed}`);
  h.expect(!!shieldId && removed, "check 5: the resistance effect is removed when the ally's turn ends");
});
