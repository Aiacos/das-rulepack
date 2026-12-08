// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import(
  "./fraif-monster-valindra-shadowmantle-legendary-disrupt-life.json", { with: { type: "json" } })).default;
// The monster is placed from its compendium actor; the feature is its own embedded item
// (Compendium.dnd-adventures-faerun.actors.Actor.aifValindraShado.Item.cfbTvFtHXkGWfIOb), used on the placed actor.
const CREATURE = ["Compendium.dnd-adventures-faerun.actors.Actor.aifValindraShado", "aifValindraShado"];
const ITEM = "cfbTvFtHXkGWfIOb";
const ACTIVITY = "ItJIzm5lUgH3Wm1i";
// An Undead the rule spares, and a humanoid it leaves exposed.
const UNDEAD = "mmZombie00000000";
const HUMANOID = "mmBanditCaptain0";

// covers: the emanation laid over a zombie leaves it unaffected (no save, no damage); laid over a bandit captain, the captain
// rolls its save and loses hit points. Without the rule the zombie would save and take the necrotic damage too.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const cast = await h.cast({ creature: CREATURE }, { near: "Lanceur", disposition: 1 });
  const lich = cast?.creature ?? null;
  const foes = lich ? await h.cast({ undead: UNDEAD, humanoid: HUMANOID }, { near: "Cible", disposition: -1 }) : null;
  const { undead, humanoid } = foes ?? {};
  if (!lich || !undead || !humanoid) { h.expect(false, "the creatures could not be placed"); return; }
  for (const t of [undead, humanoid]) await h.setHp(t, 100);
  await h.pause(1000);

  // The emanation is an area: it is laid over one foe's own squares at a time (the runner places the zone the engine would ask
  // for), nothing consumed.
  const useOn = async (foe) => h.use({ caster: lich, itemId: ITEM, activityId: ACTIVITY, targets: [foe], consume: false,
    area: { shape: "rectangle", ...(await ctx.box(foe)) } });

  const one = await useOn(undead);
  await h.pause(2500);
  const r1 = one.of(undead);
  const hp1 = await h.hp(undead);
  h.log(`undead: unaffected ${JSON.stringify(r1?.unaffected ?? null)}, save ${JSON.stringify(r1?.save?.total ?? null)}, hp ${hp1}`);
  h.expect(!!r1 && !!r1.unaffected && (r1?.save?.total ?? null) === null && hp1 === 100,
    "check 1: the Undead is left out of the emanation (no save, no damage)");

  const two = await useOn(humanoid);
  const r2 = two.of(humanoid);
  await h.until(async () => (await h.hp(humanoid)) < 100, 10);
  const hp2 = await h.hp(humanoid);
  h.log(`humanoid: outcome ${two.outcome(humanoid) ?? "none"}, hp ${hp2}`);
  h.expect(!!r2 && !r2.unaffected && !!two.outcome(humanoid) && hp2 < 100,
    "check 2: the humanoid rolls its save against the emanation and is hurt");
});
