// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import(
  "./wow-monster-hadronox-action-leech-poison.json", { with: { type: "json" } })).default;
// The monster is placed from its compendium actor (a full uuid: a bare 16-character id would be looked up in the Monster
// Manual); the action is its own embedded item (...Actor.wowHadronoxS7qle.Item.QbuFJE5X9P7Z5n4Y), used on the placed actor.
const CREATURE = "Compendium.dnd-world-warcraft.actors.Actor.wowHadronoxS7qle";
const ITEM = "QbuFJE5X9P7Z5n4Y";
const SAVE = "6ZUc2fmcEt3uT9EW";
const OTHER = "mmBanditCaptain0";
// Under the target's maximum (hit points set above it are cut at the next damage), and above 24 (the most 4d6 can deal).
const HP = 40;

// covers: a forced failed save leaves the target Poisoned; at the start of its own turn the item's 4d6 poison activity hurts
// it (4 to 24). Without the rule nothing happens at the start of its turn.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const cast = await h.cast({ hadronox: CREATURE }, { near: "Lanceur", disposition: 1 });
  const hadronox = cast?.hadronox ?? null;
  const victim = hadronox ? (await h.cast({ victim: OTHER }, { near: "Cible", disposition: -1 }))?.victim : null;
  if (!hadronox || !victim) { h.expect(false, "the creatures could not be placed"); return; }
  await h.setHp(victim, HP);
  await h.pause(1000);

  // A combat with Hadronox first, then the victim.
  if (!(await h.combat(hadronox, victim))) return;
  await h.pause(800);

  // The emanation is an area: it is laid over the victim's own squares (the zone the engine would ask for), its d20 forced
  // to 1, nothing consumed (the action recharges).
  await ctx.engine("rigD20", { face: 1, count: 1 });
  const done = await h.use({ caster: hadronox, itemId: ITEM, activityId: SAVE, targets: [victim], consume: false,
    area: { shape: "rectangle", ...(await ctx.box(victim)) } });
  const poisoned = await h.until(async () => h.hasStatus(victim, "poisoned"), 12);
  h.log(`forced 1: ${done.outcome(victim)}, poisoned ${poisoned}`);
  h.expect(done.outcome(victim) === "failedSave" && poisoned, "check 1: a failed save leaves the victim Poisoned");

  // The victim's hit points set again; the start of its own turn brings the item's 4d6 poison damage.
  await h.setHp(victim, HP);
  if (!(await h.nextTurn())) return;
  await h.until(async () => (await h.hp(victim)) < HP, 16);
  const hp = await h.hp(victim);
  h.log(`start of the victim's turn: ${HP} -> ${hp}`);
  h.expect(HP - hp >= 4 && HP - hp <= 24,
    `check 2: at the start of the Poisoned victim's turn the leech poison deals 4d6 (${HP} -> ${hp})`);
});
