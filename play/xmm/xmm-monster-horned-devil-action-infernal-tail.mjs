// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./xmm-monster-horned-devil-action-infernal-tail.json", { with: { type: "json" } })).default;
// The monster is placed from its compendium actor (Compendium.dnd-monster-manual.actors.Actor.mmHornedDevil000); the tail is its
// own embedded item (the id at the end of ...Actor.mmHornedDevil000.Item.mmInfernalTail00), used on the placed actor.
const CREATURE = "mmHornedDevil000";
const TAIL = { itemId: "mmInfernalTail00", activityId: "tJYeyUk3iPYJq9xM" };
const FOE = "mmBanditCaptain0";
const MARK = "xmm-horned-devil-infernal-wound";
// Under the target's maximum: hit points set above it are cut at the next damage, and the cut reads as damage.
const HP = 40;

// covers: a forced success leaves no wound; a forced failure wounds the target for one minute, a second failure keeps the same
// wound, and the start of the target's own turn costs it the item's 3d6 hit points with the wound still there.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const cast = await h.cast({ creature: CREATURE }, { near: "Cible lointaine", disposition: -1 });
  const creature = cast?.creature;
  const others = creature ? await h.cast({ foe: FOE }, { near: "Lanceur", disposition: 1 }) : null;
  const foe = others?.foe;
  if (!creature || !foe) { h.expect(false, "the creatures could not be placed"); return; }
  await h.pause(1000);
  // The foe on a free square beside the devil (within the tail's 10 feet), with no wall in between (as the played worg
  // scenario does).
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
  if (!beside) { h.expect(false, "no free square beside the devil"); return; }
  await ctx.call("move-token", { tokenId: foe.id, x: beside.x, y: beside.y, elevation: 0 });
  await h.pause(1000);

  // The engine's wound marks on the foe's own actor: their ids and durations.
  const wounds = async () => (await h.script(`return (${h.actorOf(foe)}?.effects ?? [])
    .filter((e) => !e.disabled && e.getFlag("dnd5e-combat", "mark") === ${JSON.stringify(MARK)})
    .map((e) => ({ id: e.id, seconds: e.duration?.seconds ?? null }));`)) ?? [];
  // One use of the tail with the save's d20 forced, nothing consumed.
  const tail = async (face) => {
    await h.setHp(foe, HP);
    await ctx.engine("rigD20", { face, count: 1 });
    const done = await h.use({ caster: creature, ...TAIL, targets: [foe], consume: false });
    await h.pause(2000);
    return done.outcome(foe);
  };

  // A success: no wound.
  const saved = await tail(20);
  await h.pause(1000);
  const none = await wounds();
  h.log(`forced 20: ${saved}, wounds ${none.length}`);
  h.expect(saved === "savedSave" && none.length === 0, "check 1: a successful save leaves no wound");

  // A combat with the devil first, then a failure: one wound, for one minute.
  if (!(await h.combat(creature, foe))) return;
  await h.pause(800);
  const failed = await tail(1);
  await h.until(async () => (await wounds()).length === 1, 12);
  const first = await wounds();
  h.log(`forced 1: ${failed}, wounds ${JSON.stringify(first)}`);
  h.expect(failed === "failedSave" && first.length === 1 && first[0].seconds === 60,
    "check 2: a failed save leaves one wound lasting one minute");

  // A second failure while wounded: still the same single wound (not a new one).
  const again = await tail(1);
  await h.pause(1000);
  const second = await wounds();
  h.log(`second forced 1: ${again}, wounds ${JSON.stringify(second)}`);
  h.expect(again === "failedSave" && second.length === 1 && second[0].id === first[0]?.id,
    "check 3: a target already wounded keeps its one wound");

  // The start of the foe's own turn: the item's 3d6 hit point loss, and the wound stays.
  await h.setHp(foe, HP);
  if (!(await h.nextTurn())) return;
  await h.until(async () => (await h.hp(foe)) < HP, 16);
  const hp = await h.hp(foe);
  const lost = HP - hp;
  h.log(`start of the target's turn: ${HP} -> ${hp}`);
  h.expect(lost >= 3 && lost <= 18, `check 4: at the start of its turn the wounded target loses 3d6 hit points (${HP} -> ${hp})`);
  h.expect((await wounds()).length === 1, "check 5: the wound is still there after it bleeds");
});
