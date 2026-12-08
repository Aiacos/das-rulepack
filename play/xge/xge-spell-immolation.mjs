// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./xge-spell-immolation.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.world.ddb-base-world-ddb-spells.Item.ddbImmolation14I";
const CAST = "saveImmolationII";
const FOE = "mmBanditCaptain0";
const HP = 300;
const MARK = "immolation-burning";
// covers: a foe that fails the cast save is left burning (the rule's mark, which sheds light); at the end of its turn
// it saves again, takes 4d6 fire on a failure and keeps burning, and the burning ends on a success. The foe's Dexterity
// saves are forced (a large malus, then a large bonus), so nothing rests on the dice. The item's own data has no effect:
// without the rule nothing stays on the foe and nothing happens at its turn's end.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const caster = await h.caster();
  const foe = await h.target(FOE);
  if (!caster || !foe) { h.expect(false, "the creatures could not be placed"); return; }
  const itemId = await h.give(caster, ITEM, { spell: true });
  // The foe must outlive the cast (the importer item rolls up to 72) and one burn: its maximum is raised for the run,
  // since hit points set above a creature's maximum are cut back by the next damage.
  const maxWas = await h.script(`return ${h.actorOf(foe)}?._source?.system?.attributes?.hp?.max ?? null;`);
  ctx.restore(() => h.script(`await ${h.actorOf(foe)}?.update({ "system.attributes.hp.max": ${JSON.stringify(maxWas)} });
    return true;`).catch(() => null));
  await h.script(`await ${h.actorOf(foe)}.update({ "system.attributes.hp.max": 300, "system.attributes.hp.value": 300 });
    return true;`);
  await h.pause(500);

  // The foe's Dexterity saves are forced: every one fails first, every one passes later. Put back after the run.
  const actor = h.actorOf(foe);
  const was = await h.script(`return ${actor}?.system?.abilities?.dex?.bonuses?.save ?? "";`);
  ctx.restore(() => h.script(`await ${actor}.update({ "system.abilities.dex.bonuses.save": ${JSON.stringify(String(was ?? ""))} });
    return true;`).catch(() => null));
  const forceSave = (bonus) => h.script(`await ${actor}.update({ "system.abilities.dex.bonuses.save": ${JSON.stringify(bonus)} });
    return true;`);
  await forceSave("-40");
  await h.pause(1000);

  if (!(await h.combat(caster, foe))) return;

  // 1. The cast, on the caster's turn: the foe fails its save and is left burning.
  const cast = await h.useUntil("failedSave", { caster, itemId, activityId: CAST, targets: [foe] }, foe);
  if (!cast) return;
  const since = cast.used.usageMessageId;
  // The burning is the engine's mark (flags["dnd5e-combat"].mark, set by applyMarkToToken), read on the live actor. The
  // top-level `origin` of an effect placed on a target does not name the caster's item on dnd5e 6.1, so `h.effectsFrom`
  // (which filters on it) finds nothing even when the mark is there: that is why the first play counted zero.
  const MARKS = `const a = ${actor};
    return (a?.effects?.contents ?? []).filter((e) => !e.disabled && e.getFlag("dnd5e-combat", "mark") === ${JSON.stringify(MARK)})
      .map((e) => ({ id: e.id, name: e.name, origin: e.origin ?? null, activity: e.system?.origin?.activity ?? null }));`;
  const burning = async () => (await h.script(MARKS)) ?? [];
  await h.until(async () => (await burning()).length > 0, 12);
  const placed = await burning();
  h.log(`cast: ${cast.outcome(foe)}, hit points ${await h.hp(foe)}, burning marks on the foe: ${JSON.stringify(placed)}`);
  h.expect(placed.length === 1, "check 1: a failed save at the cast leaves one burning effect of the spell on the foe");
  if (!placed.length) return;

  // 2. The burning effect makes the foe shed light (bright, and dim twice as far).
  const LIT = `const a = ${actor};
    const own = (a?.effects?.contents ?? []).filter((e) => e.getFlag("dnd5e-combat", "mark") === ${JSON.stringify(MARK)});
    const changes = own.flatMap((e) => (e.system?.changes ?? e.changes ?? []));
    const of = (k) => changes.filter((c) => c.key === k).map((c) => Number(c.value));
    return { effects: own.length, bright: of("token.light.bright"), dim: of("token.light.dim") };`;
  let lit = null;
  await h.until(async () => ((lit = await h.script(LIT))?.dim ?? []).some((d) => d > 0), 10);
  h.log(`light: ${JSON.stringify(lit)}`);
  const bright = lit?.bright?.[0] ?? 0;
  const dim = lit?.dim?.[0] ?? 0;
  h.expect(bright > 0 && Math.abs(dim - 2 * bright) < 0.01, "check 2: the burning foe sheds bright light, and dim light twice as far");

  // A repeated save of the spell for the foe, after the cast (message ids already seen are skipped).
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
  const hpOf = async () => { const v = await h.hp(foe); return typeof v === "number" ? v : Number(v?.value); };
  const saveOf = async (message) => {
    const r = await ctx.settle(message.id);
    return (r?.targets ?? []).find((x) => String(x?.token ?? "").endsWith(`.Token.${foe.id}`))?.save ?? null;
  };

  // 3. The foe's turn ends: it saves again (forced to fail), takes the 4d6 fire, and keeps burning.
  const hpBefore = await hpOf();
  await h.nextTurn();
  await h.nextTurn();
  const first = await nextResave();
  const firstSave = first ? await saveOf(first) : null;
  let hpAfter = hpBefore;
  await h.until(async () => (hpAfter = await hpOf()) < hpBefore, 10);
  const lost = hpBefore - hpAfter;
  const still = (await burning()).length;
  h.log(`first turn end: resave ${first?.id ?? "none"}, save ${firstSave?.total ?? "none"} (${firstSave?.success}),`
    + ` hit points ${hpBefore} -> ${hpAfter}, burning effects ${still}`);
  h.expect(!!first && firstSave?.success === false && lost >= 4 && lost <= 24 && still === 1,
    "check 3: at the end of its turn the burning foe fails the repeated save, takes 4d6 fire and keeps burning");
  if (!first) return;

  // 4. Its next turn ends with the save forced to pass: the burning ends, and no damage is dealt.
  await forceSave("+40");
  await h.pause(1000);
  const hpBeforeSecond = await hpOf();
  await h.nextTurn();
  await h.nextTurn();
  const second = await nextResave();
  const secondSave = second ? await saveOf(second) : null;
  await h.until(async () => (await burning()).length === 0, 10);
  await h.pause(1000);
  const left = (await burning()).length;
  const hpAfterSecond = await hpOf();
  h.log(`second turn end: resave ${second?.id ?? "none"}, save ${secondSave?.total ?? "none"} (${secondSave?.success}),`
    + ` hit points ${hpBeforeSecond} -> ${hpAfterSecond}, burning effects ${left}`);
  h.expect(!!second && secondSave?.success === true && left === 0 && hpAfterSecond === hpBeforeSecond,
    "check 4: a passed repeated save ends the burning, with no damage");
});
