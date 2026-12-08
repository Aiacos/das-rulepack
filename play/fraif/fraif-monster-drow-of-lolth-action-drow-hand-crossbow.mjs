// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import(
  "./fraif-monster-drow-of-lolth-action-drow-hand-crossbow.json", { with: { type: "json" } })).default;
// The monster is placed from its compendium actor (a full uuid: a bare 16-character id would be looked up in the Monster
// Manual); the crossbow is its own embedded item (...Actor.aifDrowofLolth00.Item.8wryFjdk7jqjeNX1).
const CREATURE = "Compendium.dnd-adventures-faerun.actors.Actor.aifDrowofLolth00";
const ITEM = "8wryFjdk7jqjeNX1";
const ATTACK = "IyLLNEPMRyj8hr0m";
const SAVE = "XPUznl9nCszD1Pno";
const OTHER = "mmBanditCaptain0";

// covers: a save missed by 4 poisons without sleep; missed by 5 or more also knocks out; damage wakes the sleeper, poison
// kept; a creature beside another sleeper wakes it with its action; a hit asks the save.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const cast = await h.cast({ drow: CREATURE }, { near: "Lanceur", disposition: -1 });
  const drow = cast?.drow;
  // Every target in a square beside the drow (the save reaches 5 feet); the waker beside the third target.
  const marks = drow ? await h.cast({ narrow: OTHER, hurtOne: OTHER, sleeper: OTHER, shot: OTHER }, { near: "drow", disposition: 1 }) : null;
  const { narrow, hurtOne, sleeper, shot } = marks ?? {};
  const wakers = sleeper ? await h.cast({ waker: OTHER }, { near: "sleeper", disposition: 1 }) : null;
  const waker = wakers?.waker;
  if (!drow || !narrow || !hurtOne || !sleeper || !shot || !waker) { h.expect(false, "the creatures could not be placed"); return; }
  await h.pause(1000);
  for (const t of [narrow, hurtOne, sleeper, shot]) await h.setHp(t, 100);

  // The save's DC, read on the drow's own item, and a target's Constitution saving throw modifier (all are the same creature).
  const dc = Number(await h.script(`const a = ${h.actorOf(drow)}?.items.get(${JSON.stringify(ITEM)})
    ?.system.activities.get(${JSON.stringify(SAVE)}); return a?.save?.dc?.value ?? null;`));
  const bonus = Number(await h.script(`const s = ${h.actorOf(narrow)}?.system.abilities.con.save;
    return typeof s === "number" ? s : (s?.value ?? null);`));
  h.log(`save: DC ${dc}, target's Constitution save modifier ${bonus}`);
  const poisoned = (t) => h.hasStatus(t, "poisoned");
  const asleep = (t) => h.hasStatus(t, "unconscious");
  // One use of the save on `t`, its d20 forced to `face`; the margin by which it failed, read on the resolution.
  const dose = async (t, face) => {
    await ctx.engine("rigD20", { face, count: 1 });
    const done = await h.use({ caster: drow, itemId: ITEM, activityId: SAVE, targets: [t], consume: false });
    await h.pause(2500);
    const total = done.of(t)?.save?.total;
    return { outcome: done.outcome(t), margin: Number.isFinite(total) ? dc - total : null };
  };

  // A failure by exactly 4: Poisoned, still awake.
  const near = dc - 4 - bonus;
  const small = (near >= 2 && near <= 19) ? await dose(narrow, near) : { outcome: null, margin: null };
  const smallPoison = await poisoned(narrow);
  const smallAwake = !(await asleep(narrow));
  h.log(`forced d20 ${near}: ${small.outcome}, failed by ${small.margin}, Poisoned ${smallPoison}, awake ${smallAwake}`);
  h.expect(small.outcome === "failedSave" && small.margin === 4 && smallPoison && smallAwake,
    "check 1: a save failed by exactly 4 poisons the target and leaves it awake");

  // A natural 1, a failure by 5 or more: Poisoned and Unconscious.
  const big = await dose(hurtOne, 1);
  const bigPoison = await poisoned(hurtOne);
  const bigAsleep = await asleep(hurtOne);
  h.log(`forced d20 1: ${big.outcome}, failed by ${big.margin}, Poisoned ${bigPoison}, Unconscious ${bigAsleep}`);
  h.expect(big.outcome === "failedSave" && big.margin >= 5 && bigPoison && bigAsleep,
    "check 2: a save failed by 5 or more poisons the target and knocks it out");

  // Damage wakes the sleeper; the poison stays.
  await ctx.engine("hurt", { tokenId: hurtOne.id, amount: 2, type: "bludgeoning" });
  const woke = await h.until(async () => !(await asleep(hurtOne)), 12);
  const still = await poisoned(hurtOne);
  h.log(`after 2 damage: awake ${woke}, Poisoned ${still}`);
  h.expect(bigAsleep && woke && still, "check 3: damage ends the Unconscious condition and leaves the target Poisoned");

  // Another sleeper: listed as one another creature can wake with its action.
  const third = await dose(sleeper, 1);
  const slept = await asleep(sleeper);
  const endings = await ctx.engine("endings", { tokenId: sleeper.id });
  const offered = (endings?.byOther ?? []).filter((e) => e.by === "other");
  h.log(`forced d20 1: ${third.outcome}, Unconscious ${slept}; endings by another: ${offered.map((e) => `${e.name} (${e.item})`).join(", ") || "none"}`);
  h.expect(slept && offered.length >= 1, "check 4: the sleep is listed as ended by another creature's action");

  // The creature beside it takes that action: the sleeper wakes.
  const woken = slept ? await ctx.engine("actionEnd", { tokenId: waker.id, targetId: sleeper.id }) : null;
  const up = await h.until(async () => !(await asleep(sleeper)), 10);
  h.log(`wake: done ${woken?.done}, awake ${up}`);
  h.expect(woken?.done === true && up, "check 5: a creature that takes its action to wake the sleeper ends the Unconscious condition");

  // The crossbow's attack, its d20 forced to 19 (both dice, should the shot be at Disadvantage): the hit asks the save.
  await ctx.engine("rigD20", { face: 19, count: 2 });
  const shotDone = await h.use({ caster: drow, itemId: ITEM, activityId: ATTACK, targets: [shot], consume: false });
  await h.pause(2500);
  const row = shotDone.of(shot);
  h.log(`attack: hit ${row?.hit}, save asked ${typeof row?.save?.success === "boolean"} (total ${row?.save?.total})`);
  h.expect(row?.hit === true && typeof row?.save?.success === "boolean",
    "check 6: a hit with the crossbow makes the target roll the Constitution save");
});
