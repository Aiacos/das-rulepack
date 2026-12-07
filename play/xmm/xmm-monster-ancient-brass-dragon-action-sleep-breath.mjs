// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import(
  "./xmm-monster-ancient-brass-dragon-action-sleep-breath.json", { with: { type: "json" } })).default;
// The monster is placed from its compendium actor (Compendium.dnd-monster-manual.actors.Actor.mmAncientBrassDr); the breath is
// its own embedded item (Compendium.dnd-monster-manual.actors.Actor.mmAncientBrassDr.Item.mmSleepBreath000).
const CREATURE = "mmAncientBrassDr";
const ITEM = "mmSleepBreath000";
// The item's second save, whose effect puts the target to sleep.
const SECOND = "EZma0lCmQeTuVuAL";
const OTHER = "mmBanditCaptain0";
// Ten minutes, in seconds: what the rule gives the sleep (the item's data says one minute).
const SLEEP_SECONDS = 600;

// covers: a second save failed by exactly 1 leaves the target awake; one failed by 2 or more puts it to sleep for ten
// minutes; a creature beside it then wakes it with its action.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const cast = await h.cast({ creature: CREATURE }, { near: "Cible lointaine", disposition: -1 });
  const dragon = cast?.creature;
  const others = dragon ? await h.cast({ sleeper: OTHER, waker: OTHER }, { near: "Lanceur", disposition: 1 }) : null;
  const { sleeper, waker } = others ?? {};
  if (!dragon || !sleeper || !waker) { h.expect(false, "the creatures could not be placed"); return; }
  await h.pause(1000);
  await h.setHp(sleeper, 100);

  // The save's DC, read on the dragon's own item, and the sleeper's Constitution saving throw modifier.
  const dc = Number(await h.script(`const a = ${h.actorOf(dragon)}?.items.get(${JSON.stringify(ITEM)})
    ?.system.activities.get(${JSON.stringify(SECOND)}); return a?.save?.dc?.value ?? null;`));
  const bonus = Number(await h.script(`const s = ${h.actorOf(sleeper)}?.system.abilities.con.save;
    return typeof s === "number" ? s : (s?.value ?? null);`));
  h.log(`second save: DC ${dc}, sleeper's Constitution save modifier ${bonus}`);
  const asleep = () => h.hasStatus(sleeper, "unconscious");
  // One use of the second save on the sleeper, its d20 forced to `face`; the margin by which it failed, read on the resolution.
  const breathe = async (face) => {
    await ctx.engine("rigD20", { face, count: 1 });
    const done = await h.use({ caster: dragon, itemId: ITEM, activityId: SECOND, targets: [sleeper], consume: false });
    await h.pause(2500);
    const total = done.of(sleeper)?.save?.total;
    return { outcome: done.outcome(sleeper), margin: Number.isFinite(total) ? dc - total : null };
  };

  // A failure by exactly 1: the sleeper stays awake.
  const near = dc - 1 - bonus;
  const narrow = (near >= 2 && near <= 19) ? await breathe(near) : { outcome: null, margin: null };
  const awake = !(await asleep());
  h.log(`forced d20 ${near}: ${narrow.outcome}, failed by ${narrow.margin}, awake ${awake}`);
  h.expect(narrow.outcome === "failedSave" && narrow.margin === 1 && awake,
    "check 1: a second save failed by exactly 1 does not put the target to sleep");

  // A natural 1, a failure by 2 or more: the sleeper is Unconscious.
  const wide = await breathe(1);
  const slept = await asleep();
  h.log(`forced d20 1: ${wide.outcome}, failed by ${wide.margin}, Unconscious ${slept}`);
  h.expect(wide.outcome === "failedSave" && wide.margin >= 2 && slept,
    "check 2: a second save failed by 2 or more puts the target to sleep");
  if (!slept) return;

  // The sleep's duration, read on the live effect that carries the Unconscious status: ten minutes, not the data's one.
  const seconds = await h.script(`const e = ${h.actorOf(sleeper)}?.effects
      .find((x) => x.statuses?.has?.("unconscious") && !x.disabled);
    if (!e) return null;
    const d = e._source?.duration ?? {};
    const per = { seconds: 1, second: 1, minutes: 60, minute: 60, hours: 3600, hour: 3600 }[d.units];
    if (per && Number.isFinite(Number(d.value))) return Number(d.value) * per;
    return Number.isFinite(e.duration?.seconds) ? e.duration.seconds : null;`);
  h.log(`sleep duration: ${seconds} s`);
  h.expect(seconds === SLEEP_SECONDS, "check 3: the sleep lasts ten minutes");

  // Another creature may end the sleep with its action; doing so (it steps beside the sleeper) wakes it.
  const endings = await ctx.engine("endings", { tokenId: sleeper.id });
  const offered = (endings?.byOther ?? []).filter((e) => e.by === "other");
  h.log(`endings another creature can bring on the sleeper: ${offered.map((e) => `${e.name} (${e.item})`).join(", ") || "none"}`);
  h.expect(offered.length >= 1, "check 4: the sleep is listed as ended by another creature's action");
  const woken = await ctx.engine("actionEnd", { tokenId: waker.id, targetId: sleeper.id });
  const up = await h.until(async () => !(await asleep()), 10);
  h.log(`wake: done ${woken?.done}, awake ${up}`);
  h.expect(woken?.done === true && up, "check 5: a creature that takes its action to wake the sleeper ends the Unconscious effect");
});
