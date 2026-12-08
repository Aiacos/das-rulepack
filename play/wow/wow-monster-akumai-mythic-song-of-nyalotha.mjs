// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import(
  "./wow-monster-akumai-mythic-song-of-nyalotha.json", { with: { type: "json" } })).default;
// The monster is placed from its compendium actor (a full uuid: a bare 16-character id would be looked up in the Monster
// Manual); the mythic action is its own embedded item (...Actor.wowAkumaipHWGdqQ.Item.tBtAu03gAu5llFxa), used on the placed actor.
const CREATURE = "Compendium.dnd-world-warcraft.actors.Actor.wowAkumaipHWGdqQ";
const ITEM = "tBtAu03gAu5llFxa";
const SAVE = "gFgIrYZTwW4pX0Tr";
const OTHER = "mmBanditCaptain0";

// covers: a forced failure knocks a foe out and 2 damage wakes it; a second sleeper is listed as ended by another creature's
// action, and the creature beside it takes that action and wakes it.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const cast = await h.cast({ akumai: CREATURE }, { near: "Lanceur", disposition: 1 });
  const akumai = cast?.akumai ?? null;
  const foes = akumai ? await h.cast({ hurtOne: OTHER, sleeper: OTHER }, { near: "Cible", disposition: -1 }) : null;
  const { hurtOne, sleeper } = foes ?? {};
  // The waker beside the second sleeper (the wake is an action of a creature within 5 feet).
  const wakers = sleeper ? await h.cast({ waker: OTHER }, { near: "sleeper", disposition: -1 }) : null;
  const waker = wakers?.waker;
  if (!akumai || !hurtOne || !sleeper || !waker) { h.expect(false, "the creatures could not be placed"); return; }
  for (const t of [hurtOne, sleeper]) await h.setHp(t, 40);
  await h.pause(1000);

  const asleep = (t) => h.hasStatus(t, "unconscious");
  // One use of the song on `t`, its Wisdom save forced to a natural 1, the mythic use not spent.
  const sing = async (t) => {
    await ctx.engine("rigD20", { face: 1, count: 1 });
    const done = await h.use({ caster: akumai, itemId: ITEM, activityId: SAVE, targets: [t], consume: false });
    await h.pause(2500);
    return done.outcome(t);
  };

  // A failed save: the target is knocked out (the item's own data places the condition).
  const first = await sing(hurtOne);
  const out = await h.until(() => asleep(hurtOne), 10);
  h.log(`forced 1: ${first}, Unconscious ${out}`);
  h.expect(first === "failedSave" && out, "check 1: a failed save leaves the target Unconscious");

  // Damage wakes it.
  await ctx.engine("hurt", { tokenId: hurtOne.id, amount: 2, type: "bludgeoning" });
  const woke = await h.until(async () => !(await asleep(hurtOne)), 12);
  h.log(`after 2 damage: awake ${woke}`);
  h.expect(out && woke, "check 2: taking damage ends the Unconscious condition early");

  // A second sleeper: listed as one another creature can wake with its action.
  const second = await sing(sleeper);
  const slept = await h.until(() => asleep(sleeper), 10);
  const endings = await ctx.engine("endings", { tokenId: sleeper.id });
  const offered = (endings?.byOther ?? []).filter((e) => e.by === "other");
  h.log(`forced 1: ${second}, Unconscious ${slept}; endings by another: ${offered.map((e) => `${e.name} (${e.item})`).join(", ") || "none"}`);
  h.expect(slept && offered.length >= 1, "check 3: the song's sleep is listed as ended by another creature's action");

  // The creature beside it takes that action: the sleeper wakes.
  const woken = slept ? await ctx.engine("actionEnd", { tokenId: waker.id, targetId: sleeper.id }) : null;
  const up = await h.until(async () => !(await asleep(sleeper)), 10);
  h.log(`wake: done ${woken?.done}, awake ${up}`);
  h.expect(woken?.done === true && up, "check 4: a creature that takes its action to wake the sleeper ends the Unconscious condition");
});
