// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./xge-spell-mass-polymorph.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.world.ddb-base-world-ddb-spells.Item.ddbMassPolymo14I";
const CAST = "saveMassPolymoII";
const FOE = "mmBanditCaptain0";
const MODULE = "dnd5e-combat";
const SETTING = "endUnaffected";
const TRIES_EACH = 40;

// covers: a foe that fails the save leaves the caster concentrating; a foe that passes it ends that concentration at once,
// with the engine's line saying nobody was affected. A friendly creature the caster declares willing fails with no roll.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const caster = await h.caster();
  const foe = await h.target(FOE);
  if (!caster || !foe) { h.expect(false, "the creatures could not be placed"); return; }
  const itemId = await h.give(caster, ITEM, { spell: true });
  await h.setHp(foe, 100);

  // The engine's world setting this ending obeys is on for the run, then put back as it was.
  const was = await h.script(`return game.settings.get(${JSON.stringify(MODULE)}, ${JSON.stringify(SETTING)});`);
  if (was !== true) {
    await h.script(`await game.settings.set(${JSON.stringify(MODULE)}, ${JSON.stringify(SETTING)}, true); return true;`);
    ctx.restore(() => h.script(`await game.settings.set(${JSON.stringify(MODULE)}, ${JSON.stringify(SETTING)}, ${was === false});`
      + " return true;"));
  }

  // The caster's concentration effects on the lent item (dnd5e's flag, read as the engine's concentrationOn reads it).
  const CONC = `const a = ${h.actorOf(caster)};
    return (a?.effects?.contents ?? []).filter((e) => e.statuses?.has?.("concentrating")).filter((e) => {
      const d = e.getFlag("dnd5e", "item") ?? {}; return (d.id === ${JSON.stringify(itemId)}) || (d.data?._id === ${JSON.stringify(itemId)});
    }).map((e) => e.id);`;
  const DROP = `const a = ${h.actorOf(caster)};
    for (const e of (a?.effects?.contents ?? []).filter((x) => x.statuses?.has?.("concentrating")).filter((x) => {
      const d = x.getFlag("dnd5e", "item") ?? {}; return (d.id === ${JSON.stringify(itemId)}) || (d.data?._id === ${JSON.stringify(itemId)});
    })) await e.delete();
    return true;`;
  const endedOf = (m) => m?.flags?.[MODULE]?.ended ?? m?.flags?.ended ?? null;

  let failSeen = false;
  let passSeen = false;
  for (let i = 1; i <= TRIES_EACH && !(failSeen && passSeen); i++) {
    // Each try starts with no concentration, so the cast begins a fresh one and nothing asks which to end.
    await h.script(DROP);
    await h.pause(500);
    await h.setHp(foe, 100);
    const cast = await h.use({ caster, itemId, activityId: CAST, targets: [foe] });
    const outcome = cast.outcome(foe);
    if (outcome === "failedSave" && !failSeen) {
      failSeen = true;
      let conc = [];
      await h.until(async () => (conc = (await h.script(CONC)) ?? []).length > 0, 8);
      await h.pause(2500);
      conc = (await h.script(CONC)) ?? [];
      h.log(`try ${i}: failed save, concentration ${JSON.stringify(conc)}`);
      h.expect(conc.length === 1, "check 1: a foe that fails the save leaves the caster concentrating on the spell");
    } else if (outcome === "savedSave" && !passSeen) {
      passSeen = true;
      const since = cast.used.usageMessageId;
      let conc = null;
      const gone = await h.until(async () => (conc = (await h.script(CONC)) ?? []).length === 0, 16);
      h.log(`try ${i}: saved, concentration ${JSON.stringify(conc)}`);
      h.expect(gone, "check 2: when the only foe passes the save, the caster's concentration on the spell ends");
      let line = null;
      await h.until(async () => {
        line = (await ctx.messagesSince(since)).find((m) => endedOf(m)?.reason === "unaffected"
          && String(endedOf(m)?.item ?? "").endsWith(`Item.${itemId}`)) ?? null;
        return !!line;
      }, 12);
      h.log(`ending line: ${line ? line.id : "none"}`);
      h.expect(!!line, "check 3: the engine posts its line that the spell affected nobody and ends");
    } else {
      h.log(`try ${i}: ${outcome ?? "no outcome"}, already seen`);
    }
  }
  if (!failSeen) h.expect(false, `check 1: no failed save in ${TRIES_EACH} tries`);
  if (!passSeen) {
    h.expect(false, `check 2: no saved save in ${TRIES_EACH} tries`);
    h.expect(false, "check 3: not reached");
  }

  // 4. A friendly creature the caster declares willing: the engine asks, no save is rolled, and the spell holds.
  await h.script(DROP);
  await h.pause(500);
  const friend = (await h.cast({ friend: FOE }, { near: "Lanceur", disposition: 1 }))?.friend ?? null;
  if (!friend) { h.expect(false, "check 4: the friendly creature could not be placed"); return; }
  // The cast is not awaited to its end: the caster's question comes first. Options: 0 unwilling, 1 willing.
  const pending = h.use({ caster, itemId, activityId: CAST, targets: [friend] });
  const asked = await h.answer(1, 40);
  const willing = await pending;
  let held = [];
  await h.until(async () => (held = (await h.script(CONC)) ?? []).length > 0, 8);
  await h.pause(2500);
  held = (await h.script(CONC)) ?? [];
  const entry = willing.of(friend) ?? null;
  h.log(`willing friend: asked ${asked}, outcome ${willing.outcome(friend)}, save ${JSON.stringify(entry?.save ?? null)},`
    + ` autoFail ${entry?.autoFail ?? null}, concentration ${JSON.stringify(held)}`);
  h.expect(asked && willing.outcome(friend) === "failedSave" && entry?.autoFail === "willing" && held.length === 1,
    "check 4: a friendly creature declared willing fails without a roll, and the caster keeps concentrating");
});
