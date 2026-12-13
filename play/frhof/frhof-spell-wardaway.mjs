// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./frhof-spell-wardaway.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.dnd-heroes-faerun.options.Item.hofWardaway00000";
const CAST = "BqbqQHgxcTsuNXJ0";
const UNDEAD = "mmZombie00000000";
const FOE = "mmBanditCaptain0";

// covers: a zombie targeted passes the save by its type without a roll; a bandit captain that fails is held by the engine to
// an action or a Bonus Action, still so on its own next turn. Without the rule the zombie rolls its save, and the engine
// reports no such limit on the captain (the official effect only halves its speed).
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const caster = await h.caster();
  const cast = await h.cast({ undead: UNDEAD, foe: FOE }, { near: "Cible", disposition: -1 });
  const { undead, foe } = cast ?? {};
  if (!caster || !undead || !foe) { h.expect(false, "the creatures could not be placed"); return; }
  const itemId = await h.give(caster, ITEM, { spell: true });
  for (const t of [undead, foe]) await h.setHp(t, 100);
  await h.pause(1000);
  if (!(await h.combat(caster, foe))) return;

  // The engine's own verdict on the action limit, from its prepared statistics.
  const limited = async (token) => (await ctx.engine("stats", { tokenId: token.id }).catch(() => null))?.actionOrBonus;

  // 1. The zombie: its save succeeds by its creature type, with no roll.
  const onUndead = await h.use({ caster, itemId, activityId: CAST, targets: [undead] });
  const r = onUndead.of(undead);
  h.log(`zombie: save ${JSON.stringify(r?.save ?? null)}, outcome ${onUndead.outcome(undead) ?? "none"}`);
  h.expect(r?.save?.success === true && r?.save?.auto === "type:undead" && (r?.save?.total ?? null) === null,
    "check 1: the undead target succeeds on the save by its type, without rolling");

  // 2. The captain fails its save (repeated until it does): the engine now limits it to an action or a Bonus Action.
  const before = await limited(foe);
  const placed = await h.fresh(foe);
  const failed = await h.useUntil("failedSave", { caster, itemId, activityId: CAST, targets: [foe] }, foe);
  if (!failed) return;
  await h.until(async () => (await limited(foe)) === true, 12);
  const after = await limited(foe);
  h.log(`captain: limit ${before} before, ${after} after; new effects ${JSON.stringify((await placed()).map((e) => e.name))}`);
  h.expect(before === false && after === true, "check 2: after a failed save the engine limits the captain to an action or a Bonus Action");

  // 3. The captain's own next turn: the limit still holds.
  await h.nextTurn();
  await h.pause(1500);
  const own = await limited(foe);
  h.log(`captain's turn: limit ${own}`);
  h.expect(own === true, "check 3: on its own next turn the captain is still held to one of the two");
});
