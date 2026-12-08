// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import(
  "./wow-monster-akumai-action-caustic-bile.json", { with: { type: "json" } })).default;
// The monster is placed from its compendium actor (a full uuid: a bare 16-character id would be looked up in the Monster
// Manual); the action is its own embedded item (...Actor.wowAkumaipHWGdqQ.Item.2dulkXPMVStHMn44), used on the placed actor.
const CREATURE = "Compendium.dnd-world-warcraft.actors.Actor.wowAkumaipHWGdqQ";
const ITEM = "2dulkXPMVStHMn44";
const SAVE = "is5PVusr83d90p9l";
const OTHER = "mmBanditCaptain0";
const MARK = "wow-akumai-caustic-bile";
// Under the target's maximum: hit points set above it are cut at the next damage, and the cut reads as damage.
const HP = 30;

// covers: a forced success leaves no bile mark; a forced failure marks the target, the mark and its hit points hold through the
// start of its turn, and at the end of that turn the item's 1d8 acid activity hurts it and the mark is gone.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const cast = await h.cast({ akumai: CREATURE }, { near: "Lanceur", disposition: 1 });
  const akumai = cast?.akumai ?? null;
  const foes = akumai ? await h.cast({ dry: OTHER, wet: OTHER }, { near: "Cible", disposition: -1 }) : null;
  const { dry, wet } = foes ?? {};
  if (!akumai || !dry || !wet) { h.expect(false, "the creatures could not be placed"); return; }
  for (const t of [dry, wet]) await h.setHp(t, HP);
  await h.pause(1000);

  const marks = async (t) => (await h.effects(t))
    .filter((e) => !e.disabled && (e.flags?.["dnd5e-combat"]?.mark ?? e.flags?.mark) === MARK);
  // The sphere is an area: it is laid over one foe's own squares (the runner places the zone the engine would ask for), its
  // d20 forced, nothing consumed.
  const bile = async (foe, face) => {
    await ctx.engine("rigD20", { face, count: 1 });
    const done = await h.use({ caster: akumai, itemId: ITEM, activityId: SAVE, targets: [foe], consume: false,
      area: { shape: "rectangle", ...(await ctx.box(foe)) } });
    await h.pause(2500);
    return done.outcome(foe);
  };

  // A success: half the first damage only, no lingering acid.
  const saved = await bile(dry, 20);
  await h.pause(1500);
  h.log(`forced 20: ${saved}, marks ${(await marks(dry)).length}`);
  h.expect(saved === "savedSave" && (await marks(dry)).length === 0, "check 1: a successful save leaves no bile mark");

  // A combat with Aku'mai first, then the foe that will fail.
  if (!(await h.combat(akumai, wet))) return;
  await h.pause(800);
  const failed = await bile(wet, 1);
  const marked = await h.until(async () => (await marks(wet)).length === 1, 12);
  h.log(`forced 1: ${failed}, marked ${marked}`);
  h.expect(failed === "failedSave" && marked, "check 2: a failed save leaves the bile mark on the target");

  // The first damage done, its hit points set again; the start of its own turn changes nothing.
  await h.setHp(wet, HP);
  if (!(await h.nextTurn())) return;
  await h.pause(1500);
  const held = await h.hp(wet);
  h.expect((await marks(wet)).length === 1 && held === HP,
    `check 3: at the start of the target's turn the mark is still there and no acid has hit yet (${held})`);

  // The end of its turn: the item's own 1d8 acid activity hurts it, and the mark is gone.
  if (!(await h.nextTurn())) return;
  await h.until(async () => (await h.hp(wet)) < HP, 16);
  const hp = await h.hp(wet);
  h.log(`end of the target's turn: ${HP} -> ${hp}`);
  h.expect(hp < HP && HP - hp <= 8, `check 4: at the end of the target's turn the lingering acid deals 1d8 (${HP} -> ${hp})`);
  h.expect(await h.until(async () => (await marks(wet)).length === 0, 10), "check 5: once the acid has hit, the mark is gone");
});
