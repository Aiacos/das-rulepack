// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./rhw-monster-dullahan-action-headless-wail.json", { with: { type: "json" } })).default;
// The monster is placed from its compendium actor; the wail is its own embedded item
// (Compendium.dnd-ravenloft-horrors-within.actors.Actor.rhwDullahan00000.Item.eLOSKOLzVSfZQiB1).
const CREATURE = "Compendium.dnd-ravenloft-horrors-within.actors.Actor.rhwDullahan00000";
const ITEM = "eLOSKOLzVSfZQiB1";
const ACTIVITY = "PsQsGDnXr9NS8kmx";
// One creature of each type the rule spares, and a humanoid it leaves exposed.
const UNDEAD = "mmZombie00000000";
const CONSTRUCT = "mmAnimatedArmor0";
const HUMANOID = "mmBanditCaptain0";

// covers: one wail aimed at a zombie, an animated armor and a bandit captain: the first two make no save and lose no hit
// points; the captain rolls its save and is hurt. Without the rule the zombie and the armor would roll a save too.
export default handWritten(json, async (h) => {
  const cast = await h.cast({ creature: CREATURE }, { near: "Lanceur", disposition: 1 });
  const dullahan = cast?.creature;
  const others = dullahan ? await h.cast({ undead: UNDEAD, construct: CONSTRUCT, humanoid: HUMANOID },
    { near: "Cible", disposition: -1 }) : null;
  const { undead, construct, humanoid } = others ?? {};
  if (!dullahan || !undead || !construct || !humanoid) { h.expect(false, "the creatures could not be placed"); return; }
  for (const t of [undead, construct, humanoid]) await h.setHp(t, 100);
  await h.pause(1000);

  // One use of the wail on all three at once (the activity takes up to three creatures), nothing consumed.
  const done = await h.use({ caster: dullahan, itemId: ITEM, activityId: ACTIVITY, targets: [undead, construct, humanoid],
    consume: false });
  await h.pause(2500);

  for (const [token, type, n] of [[undead, "undead", 1], [construct, "construct", 2]]) {
    const r = done.of(token);
    const hp = await h.hp(token);
    h.log(`${type}: unaffected ${JSON.stringify(r?.unaffected ?? null)}, save ${JSON.stringify(r?.save?.total ?? null)}, hp ${hp}`);
    h.expect(!!r && !!r.unaffected && (r?.save?.total ?? null) === null && hp === 100,
      `check ${n}: the ${type} is left out of the wail (no save, no damage)`);
  }

  // The humanoid: a save rolled, and psychic damage whatever its outcome (at least 1 on a success).
  const r = done.of(humanoid);
  await h.until(async () => (await h.hp(humanoid)) < 100, 10);
  const hp = await h.hp(humanoid);
  h.log(`humanoid: outcome ${done.outcome(humanoid) ?? "none"}, hp ${hp}`);
  h.expect(!!r && !r.unaffected && !!done.outcome(humanoid) && hp < 100,
    "check 3: the humanoid rolls its save against the wail and is hurt");
});
