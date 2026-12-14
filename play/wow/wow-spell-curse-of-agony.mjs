// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./wow-spell-curse-of-agony.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.dnd-world-warcraft.spells.Item.wowsplCurseAgony";
const CAST = "HrDkvCcJFCVOCfIq";
const EFFECT = "pmIT8UTOgSb3kLf7";
const FOE = "mmBanditCaptain0";
// covers: a foe that fails the cast save carries the curse; at the end of its turn it saves again (forced to fail) and keeps
// it, then at the end of its next turn a forced success ends it. The foe's Constitution saves are forced (a large malus, then
// a large bonus), so nothing rests on the dice. The item's own data repeats nothing: without the rule no save comes.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const caster = await h.caster();
  const foe = await h.target(FOE);
  if (!caster || !foe) { h.expect(false, "the creatures could not be placed"); return; }
  const itemId = await h.give(caster, ITEM, { spell: true });
  await h.setHp(foe, 100);
  const actor = h.actorOf(foe);
  await h.pause(800);

  // The name of the item's own effect, read from the lent item: the copy the cast places carries it.
  const name = await h.script(`return ${h.actorOf(caster)}.items.get(${JSON.stringify(itemId)})?.effects.get(${JSON.stringify(EFFECT)})?.name ?? null;`);
  const CURSES = `return (${actor}?.effects?.contents ?? []).filter((e) => !e.disabled && e.name === ${JSON.stringify(name)}).map((e) => e.id);`;
  const curses = async () => (await h.script(CURSES)) ?? [];

  // The foe's Constitution saves are forced: every one fails first, every one passes later. Put back after the run.
  const was = await h.script(`return ${actor}?.system?.abilities?.con?.bonuses?.save ?? "";`);
  ctx.restore(() => h.script(`await ${actor}.update({ "system.abilities.con.bonuses.save": ${JSON.stringify(String(was ?? ""))} });
    return true;`).catch(() => null));
  const forceSave = (bonus) => h.script(`await ${actor}.update({ "system.abilities.con.bonuses.save": ${JSON.stringify(bonus)} });
    return true;`);
  await forceSave("-40");
  await h.pause(1000);

  if (!(await h.combat(caster, foe))) return;

  // 1. The cast, on the caster's turn: the foe fails and carries the curse.
  const cast = await h.useUntil("failedSave", { caster, itemId, activityId: CAST, targets: [foe] }, foe);
  if (!cast) return;
  const since = cast.used.usageMessageId;
  await h.until(async () => (await curses()).length > 0, 12);
  h.log(`effect name: ${name}, cast: ${cast.outcome(foe)}, curses on the foe: ${JSON.stringify(await curses())}`);
  h.expect(!!name && (await curses()).length === 1, "check 1: a failed save at the cast leaves the curse on the foe");
  if (!(await curses()).length) return;

  // A repeated save of the spell for the foe (message ids already seen are skipped), and its outcome.
  const seen = new Set();
  const resaveOf = (m) => m?.flags?.["dnd5e-combat"]?.resave ?? null;
  const nextResave = async () => {
    for (let k = 0; k < 16; k++) {
      await h.pause(500);
      const found = (await ctx.messagesSince(since)).find((m) => m.type === "usage" && !seen.has(m.id)
        && String(resaveOf(m)?.token ?? "").endsWith(`.Token.${foe.id}`));
      if (found) { seen.add(found.id); return found; }
    }
    return null;
  };
  const saveOf = async (message) => {
    const r = await ctx.settle(message.id);
    return (r?.targets ?? []).find((x) => String(x?.token ?? "").endsWith(`.Token.${foe.id}`))?.save ?? null;
  };

  // 2. The foe's turn ends: it saves again (forced to fail) and the curse stays.
  await h.nextTurn();
  await h.nextTurn();
  const first = await nextResave();
  const firstSave = first ? await saveOf(first) : null;
  await h.pause(1000);
  const still = (await curses()).length;
  h.log(`first turn end: resave ${first?.id ?? "none"}, save ${firstSave?.total ?? "none"} (${firstSave?.success}), curses ${still}`);
  h.expect(!!first && firstSave?.success === false && still === 1,
    "check 2: at the end of its turn the cursed foe repeats the save, fails, and stays cursed");
  if (!first) return;

  // 3. Its next turn ends with the save forced to pass: the curse ends.
  await forceSave("+40");
  await h.pause(1000);
  await h.nextTurn();
  await h.nextTurn();
  const second = await nextResave();
  const secondSave = second ? await saveOf(second) : null;
  await h.until(async () => (await curses()).length === 0, 10);
  const left = (await curses()).length;
  h.log(`second turn end: resave ${second?.id ?? "none"}, save ${secondSave?.total ?? "none"} (${secondSave?.success}), curses ${left}`);
  h.expect(!!second && secondSave?.success === true && left === 0, "check 3: a passed repeated save ends the curse");
});
