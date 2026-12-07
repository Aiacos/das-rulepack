// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import(
  "./xmm-monster-animal-lord-action-animal-spirit.json", { with: { type: "json" } })).default;
// The monster is placed from Compendium.dnd-monster-manual.actors.Actor.mmAnimalLord0000 and uses its own item
// (Compendium.dnd-monster-manual.actors.Actor.mmAnimalLord0000.Item.mmAnimalSpirit00).
const CREATURE = "mmAnimalLord0000";
const ITEM = "mmAnimalSpirit00";
const ACTIVITY = "cx21u9ZYjSdu2m3U";
const MARK = "ERS5n6nHszCnoySl";    // the Hunter's rider: the lord has Advantage against the creature that carries it
const SWARM = "EaYfvxJPLJ2Ko434";   // the Sage's rider: Disadvantage on the bearer's attack rolls and ability checks
const TARGET = "mmBanditCaptain0";

export default handWritten(json, async (h) => {
  const cast = await h.cast({ creature: CREATURE }, { near: "Lanceur", disposition: -1 });
  const creature = cast?.creature;
  const target = await h.target(TARGET);
  if (!creature || !target) { h.expect(false, "the creature and its target could not be placed"); return; }
  await h.pause(1000);
  // The target is moved to a free square touching the lord's footprint (whatever its size), with no wall between the two,
  // inside the scene and clear of every other token.
  const spot = await h.script(`const g = canvas.scene.grid.size;
    const me = canvas.scene.tokens.get(${JSON.stringify(creature.id)}); const t = ${JSON.stringify(target.id)};
    const w = Math.max(1, Math.round(me.width)); const hh = Math.max(1, Math.round(me.height));
    const at = { x: me._source.x, y: me._source.y };
    const rest = canvas.scene.tokens.contents.filter((o) => o.id !== me.id && o.id !== t);
    const centre = (p) => ({ x: p.x + g / 2, y: p.y + g / 2 });
    const mid = { x: at.x + (w * g) / 2, y: at.y + (hh * g) / 2 };
    const cells = [];
    for (let k = 0; k < hh; k++) { cells.push({ x: at.x + w * g, y: at.y + k * g }); cells.push({ x: at.x - g, y: at.y + k * g }); }
    for (let k = 0; k < w; k++) { cells.push({ x: at.x + k * g, y: at.y + hh * g }); cells.push({ x: at.x + k * g, y: at.y - g }); }
    const d = canvas.dimensions;
    for (const c of cells) {
      if (c.x < d.sceneX || c.y < d.sceneY || c.x + g > d.sceneX + d.sceneWidth || c.y + g > d.sceneY + d.sceneHeight) continue;
      if (rest.some((o) => c.x < o._source.x + o.width * g && o._source.x < c.x + g
        && c.y < o._source.y + o.height * g && o._source.y < c.y + g)) continue;
      if (["move", "sight"].some((type) => CONFIG.Canvas.polygonBackends[type]
        .testCollision(mid, centre(c), { type, mode: "any" }))) continue;
      return c;
    }
    return null;`);
  if (!spot) { h.expect(false, "no free square beside the creature"); return; }
  await h.ctx.call("move-token", { tokenId: target.id, x: spot.x, y: spot.y, elevation: 0 });
  await h.pause(1000);
  // A combat with the lord first, then its target.
  await h.combat(creature, target);
  await h.pause(800);

  // The names of the two riders, read on the lord's own item, and one melee attack of the lord (any of its items).
  const info = await h.script(`const a = ${h.actorOf(creature)}; const item = a?.items.get(${JSON.stringify(ITEM)});
    let blow = null;
    for (const i of a?.items ?? []) for (const act of i.system.activities ?? []) {
      if (!blow && act.type === "attack" && act.attack?.type?.value === "melee") blow = { item: i.id, activity: act.id };
    }
    return { mark: item?.effects.get(${JSON.stringify(MARK)})?.name ?? null,
      swarm: item?.effects.get(${JSON.stringify(SWARM)})?.name ?? null, blow };`);
  if (!info?.mark || !info?.swarm || !info?.blow) { h.expect(false, "the riders or a melee attack of the lord were not found"); return; }
  const placed = await h.fresh(target);
  const riders = async () => (await placed()).filter((e) => e.name === info.mark || e.name === info.swarm);
  const count = async (name) => (await riders()).filter((e) => e.name === name).length;

  // One blow of the lord, and how its attack roll was rolled (the last attack roll in the chat log).
  const blow = async () => {
    await h.setHp(target, 100);
    await h.use({ caster: creature, itemId: info.blow.item, activityId: info.blow.activity, targets: [target], consume: false });
    await h.pause(1500);
    return h.script(`const m = game.messages.contents.filter((x) => x.type === "attack").at(-1);
      return { mode: m?.rolls?.[0]?.options?.advantageMode ?? null };`);
  };
  const plain = await blow();
  h.log(`the blow before any rider: ${JSON.stringify(plain)}`);
  h.expect(plain.mode === 0, "check 1: before the spirit strikes, the lord's blow is rolled normally");

  // The engine asks which rider goes on; the question is answered with `pick` while the use is tried until the save fails
  // (a failed save is forced so that the rider is placed whatever the item's data says of a success).
  let pick = 0;
  let asking = true;
  const answering = (async () => { while (asking) await h.answer(pick, 2); })();
  const spirit = { caster: creature, itemId: ITEM, activityId: ACTIVITY, targets: [target], consume: false };
  const first = await h.useUntil("failedSave", spirit, target);
  const one = !!first && (await h.until(async () => (await riders()).length > 0, 16));
  await h.pause(1500);
  const afterFirst = (await riders()).map((e) => e.name);
  h.log(`after the first use: ${afterFirst.length} rider(s) placed`);
  h.expect(one && afterFirst.length === 1, "check 2: one use places one rider only, the one chosen");
  if (!one) { asking = false; await answering; return; }

  pick = 1;
  const second = await h.useUntil("failedSave", spirit, target);
  const both = !!second && (await h.until(async () => (await riders()).length > 1, 16));
  asking = false;
  await answering;
  await h.pause(1000);
  const each = (await count(info.mark)) === 1 && (await count(info.swarm)) === 1;
  h.expect(both && each, "check 3: the other answer places the other rider, once");
  if (!both) return;

  // The Sage's rider carries the Disadvantage the item's data leaves out (read on the copy placed on the target).
  const changes = await h.script(`const e = ${h.actorOf(target)}?.effects.find((x) => x.name === ${JSON.stringify(info.swarm)}
    && !x.disabled); return (e?.system?.changes ?? e?.changes ?? []).map((c) => ({ key: c.key, value: String(c.value) }));`);
  const hampered = ["str.attack", "dex.attack", "wis.check", "cha.check"]
    .every((k) => (changes ?? []).some((c) => c.key === `system.abilities.${k}.roll.mode` && c.value === "-1"));
  h.expect(hampered, "check 4: the swarm's effect gives its bearer Disadvantage on attack rolls and ability checks");

  // The Hunter's rider: the lord's next blow against its prey is rolled with Advantage.
  const marked = await blow();
  h.log(`the blow against the marked target: ${JSON.stringify(marked)}`);
  h.expect(marked.mode === 1, "check 5: against its marked prey the lord's blow is rolled with Advantage");

  // The target's own turn starts: by the item's data alone both riders would be over now; both still hold.
  await h.nextTurn();
  await h.pause(1500);
  const held = (await count(info.mark)) === 1 && (await count(info.swarm)) === 1;
  h.expect(held, "check 6: at the start of the target's turn both riders are still there");

  // The target's turn ends (the swarm is over) and the lord's next turn starts (the mark is over).
  await h.nextTurn();
  const gone = await h.until(async () => (await riders()).length === 0, 12);
  h.expect(gone, "check 7: once the target's turn has ended and the lord's has begun, both riders are gone");
});
