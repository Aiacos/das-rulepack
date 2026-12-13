// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";
import { isTarget, outcomeOf } from "../lib/steps.mjs";

const json = (await import("./efa-species-khoravar-lethargy-resilience.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.dnd-forge-artificer.options.Item.efaLethargyResil";
// A save whose effect makes its target Unconscious: the Young Brass Dragon's sleep breath, its second save (as in the pack's
// played scenario of that breath). The monster is placed from its compendium actor and uses its own embedded item.
const CREATURE = "mmYoungBrassDrag";
const BREATH = "mmSleepBreath000";
const SECOND = "EZma0lCmQeTuVuAL";
// The trait's bearer: a creature the engine rolls saves for (no player is asked to roll).
const SLEEPER = "mmBanditCaptain0";

// covers: the bearer fails a save against an Unconscious effect (natural 1); it is asked, accepts, the trait's use is spent,
// the save counts as a success and the bearer stays awake; with the use spent, the next failure asks nothing and it sleeps.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const cast = await h.cast({ creature: CREATURE }, { near: "Cible lointaine", disposition: -1 });
  const dragon = cast?.creature;
  const others = dragon ? await h.cast({ sleeper: SLEEPER }, { near: "Lanceur", disposition: 1 }) : null;
  const sleeper = others?.sleeper;
  if (!dragon || !sleeper) { h.expect(false, "the creatures could not be placed"); return; }
  const actor = h.actorOf(sleeper);
  const itemId = await h.give(sleeper, ITEM);
  await h.setHp(sleeper, 100);
  await h.pause(1000);

  // The statuses the second save's effects carry, read on the dragon's own item: the engine matches the trait on them.
  const statuses = await h.script(`const item = ${h.actorOf(dragon)}?.items.get(${JSON.stringify(BREATH)});
    const act = item?.system.activities.get(${JSON.stringify(SECOND)});
    return (act?.effects ?? []).flatMap((r) => [...(item.effects.get(r._id ?? r.effect?.id)?.statuses ?? [])]);`);
  h.log(`statuses of the second save's effects: ${JSON.stringify(statuses)}`);
  h.expect(Array.isArray(statuses) && statuses.includes("unconscious"), "check 1: the breath's second save carries Unconscious");
  if (!statuses?.includes?.("unconscious")) return;

  const spent = () => h.script(`return ${actor}?.items.get(${JSON.stringify(itemId)})?.system.uses.spent ?? null;`);
  // One use of the second save on the sleeper, its d20 forced to a 1; not settled before the question is answered.
  const breathe = async () => {
    await ctx.engine("rigD20", { face: 1, count: 1 });
    const used = await ctx.use({ tokenId: dragon.id, itemId: BREATH, activityId: SECOND, targetTokenIds: [sleeper.id], consume: false });
    if (used?.used === false || !used?.usageMessageId) {
      h.expect(false, `the breath could not be used (${used?.reason ?? used?.error ?? "no usage message"})`);
      return null;
    }
    return used;
  };
  const outcome = async (used) => {
    const resolution = await ctx.settle(used.usageMessageId).catch(() => null);
    return outcomeOf(resolution, (resolution?.targets ?? []).find((x) => isTarget(x, sleeper)));
  };

  // First failure, the use available: options of the question are 0 "No", 1 succeed.
  const before = await spent();
  const first = await breathe();
  if (!first) return;
  const asked = await h.answer(1, 30);
  h.log(`uses spent before ${before}, question answered: ${asked}`);
  h.expect(asked, "check 2: the failed save against Unconscious opens the trait's question");
  const saved = await outcome(first);
  await h.pause(2000);
  const awake = !(await h.hasStatus(sleeper, "unconscious"));
  const after = await spent();
  h.log(`outcome ${saved}, awake ${awake}, uses spent after ${after}`);
  h.expect(saved === "savedSave" && awake, "check 3: the save counts as a success and the bearer stays awake");
  h.expect(before === 0 && after === 1, "check 4: the trait's one use is spent");

  // The use spent: the next failure brings no question and the bearer falls asleep.
  const second = await breathe();
  if (!second) return;
  const askedAgain = await h.answer(1, 10);
  const failed = await outcome(second);
  const slept = await h.until(() => h.hasStatus(sleeper, "unconscious"), 10);
  h.log(`with the use spent: question ${askedAgain}, outcome ${failed}, Unconscious ${slept}`);
  h.expect(!askedAgain, "check 5: with the use spent, the failed save asks nothing");
  h.expect(failed === "failedSave" && slept, "check 6: that failure stands and the bearer is Unconscious");
});
