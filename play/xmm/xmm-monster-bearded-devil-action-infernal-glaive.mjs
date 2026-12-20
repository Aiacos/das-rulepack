// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./xmm-monster-bearded-devil-action-infernal-glaive.json", { with: { type: "json" } })).default;
const CREATURE = "Compendium.dnd-monster-manual.actors.Actor.mmBeardedDevil00";
const ITEM = "mmInfernalGlaive";
const ATTACK = "QV1oMxksn8BT14zw";
const FOE = "mmBanditCaptain0";
const MARK = "xmm-bearded-devil-infernal-wound";
// covers: the glaive hits and the foe fails the chained Constitution save (repeated until it does): the rule's wound mark is on
// the foe; when the foe's own turn starts it loses hit points from the item's wound damage activity; a second failed save while
// the wound is open leaves the same single mark (not a fresh one). Without the rule the item places nothing after the save (it
// has no effect of its own), so no mark is found and the foe's hit points stay put at its turn start.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const cast = await h.cast({ creature: CREATURE }, { near: "Lanceur", disposition: -1 });
  const creature = cast?.creature;
  const others = creature ? await h.cast({ foe: FOE }, { near: "Cible", disposition: 1 }) : null;
  const foe = others?.foe;
  if (!creature || !foe) { h.expect(false, "the creatures could not be placed"); return; }
  await h.pause(1000);
  // The foe stands within the glaive's reach: a free square touching the devil, with no wall in between.
  const at = await ctx.position(creature);
  const spot = await h.script(`const g = canvas.scene.grid.size;
    const me = canvas.scene.tokens.get(${JSON.stringify(creature.id)});
    const from = { x: ${Number(at.x)}, y: ${Number(at.y)} }; const mw = me.width ?? 1;
    const t = canvas.scene.tokens.get(${JSON.stringify(foe.id)}); const w = t.width ?? 1;
    const rest = canvas.scene.tokens.contents.filter((o) => o.id !== t.id);
    const mid = (p, n) => ({ x: p.x + n * g / 2, y: p.y + n * g / 2 });
    const spots = [];
    for (let dx = -w; dx <= mw; dx++) for (let dy = -w; dy <= mw; dy++) {
      if (dx > -w && dx < mw && dy > -w && dy < mw) continue;
      spots.push({ x: from.x + dx * g, y: from.y + dy * g });
    }
    for (const c of spots) {
      if (rest.some((o) => o._source.x < c.x + w * g && c.x < o._source.x + (o.width ?? 1) * g
        && o._source.y < c.y + w * g && c.y < o._source.y + (o.height ?? 1) * g)) continue;
      if (["move", "sight"].some((type) => CONFIG.Canvas.polygonBackends[type]
        .testCollision(mid(from, mw), mid(c, w), { type, mode: "any" }))) continue;
      return c;
    }
    return null;`);
  if (!spot) { h.expect(false, "no free square beside the devil"); return; }
  await ctx.call("move-token", { tokenId: foe.id, x: spot.x, y: spot.y, elevation: at.elevation ?? 0 });
  await h.pause(800);

  if (!(await h.combat(creature, foe))) return;

  // The rule's mark (flags["dnd5e-combat"].mark), read on the live actor of the foe's token.
  const MARKS = `const a = ${h.actorOf(foe)};
    return (a?.effects?.contents ?? []).filter((e) => !e.disabled && e.getFlag("dnd5e-combat", "mark") === ${JSON.stringify(MARK)})
      .map((e) => ({ id: e.id, name: e.name }));`;
  const marks = async () => (await h.script(MARKS)) ?? [];
  const hpOf = async () => { const v = await h.hp(foe); return typeof v === "number" ? v : Number(v?.value); };
  const use = { caster: creature, itemId: ITEM, activityId: ATTACK, targets: [foe], consume: false };

  // 1. On the devil's turn the glaive hits and the foe fails the save: the wound mark is on it.
  if (!(await h.useUntil("failedSave", use, foe))) return;
  await h.until(async () => (await marks()).length > 0, 12);
  const first = await marks();
  h.log(`failed save: marks ${JSON.stringify(first)}, hit points ${await hpOf()}`);
  h.expect(first.length === 1, "check 1: a failed save leaves one wound mark on the foe");

  // 2. The foe's own turn starts: the open wound costs it hit points (1 to 10).
  // 40 hit points, under the foe's maximum: hit points written above it are cut back to it by the next damage.
  await h.setHp(foe, 40);
  await h.pause(1000);
  await h.nextTurn();
  await h.until(async () => (await hpOf()) < 40, 16);
  const left = await hpOf();
  h.log(`foe's turn start: hit points ${left}, marks ${(await marks()).length}`);
  h.expect(left >= 30 && left < 40, "check 2: at the start of the foe's turn the wound costs it 1 to 10 hit points");

  // 3. Back on the devil's turn, another failed save while the wound is open: the same single mark stays (no new one).
  await h.casterTurn(creature);
  await h.pause(1000);
  if (!(await h.useUntil("failedSave", use, foe))) return;
  await h.pause(2500);
  const second = await marks();
  h.log(`second failed save: marks ${JSON.stringify(second)}`);
  h.expect(second.length === 1 && second[0]?.id === first[0]?.id, "check 3: a second failed save while wounded adds no second wound");
});
