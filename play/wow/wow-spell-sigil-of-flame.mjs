// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./wow-spell-sigil-of-flame.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.dnd-world-warcraft.spells.Item.wowsplSigilFlame";
const CAST = "dlLE2IuIuilItXzo";
const MARKER = "iWJiRAhKJhfLVKwX";
const FOE = "mmBanditCaptain0";
const ROUNDS = 5;

// covers: the marked foe, its Constitution lowered for the run, saves again when its next turn starts and loses hit points
// when that save fails.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const caster = await h.caster();
  const foe = await h.target(FOE);
  if (!caster || !foe) { h.expect(false, "the creatures could not be placed"); return; }
  const itemId = await h.give(caster, ITEM, { spell: true });
  await h.pause(1000);
  const actor = h.actorOf(caster);
  const foeActor = h.actorOf(foe);
  // The marker's name, read on the lent item: the copy the cast places carries it (its origin is the cast copy).
  const markerName = await h.script(`return ${actor}.items.get(${JSON.stringify(itemId)})?.effects.get(${JSON.stringify(MARKER)})?.name ?? null;`);
  const onSave = await h.script(`const a = ${actor}.items.get(${JSON.stringify(itemId)})?.system.activities.get(${JSON.stringify(CAST)});
    return (a?.effects ?? []).map((e) => ({ id: e._id ?? e.id, onSave: e.onSave === true }));`);
  h.log(`marker name: ${markerName}; cast effects: ${JSON.stringify(onSave)}`);
  // The foe's Constitution lowered to 1 for the run, so that its saves fail most of the time (put back at the end).
  const con = await h.script(`return ${foeActor}?.system?.abilities?.con?.value ?? null;`);
  ctx.restore(() => h.script(`await ${foeActor}?.update({ "system.abilities.con.value": ${Number(con) || 10} }); return true;`).catch(() => null));
  await h.script(`await ${foeActor}?.update({ "system.abilities.con.value": 1 }); return true;`);
  if (!(await h.combat(caster, foe))) return;

  const resaveOf = (m) => m?.flags?.["dnd5e-combat"]?.resave ?? m?.flags?.resave ?? null;
  let marked = false;
  let card = null;
  let failed = null;
  for (let round = 1; round <= ROUNDS && !failed; round++) {
    if (round > 1 && !(await h.casterTurn(caster))) break;
    await h.setHp(foe, 100);
    const placed = await h.fresh(foe);
    const cast = await h.use({ caster, itemId, activityId: CAST, targets: [foe] });
    const since = cast.used.usageMessageId;
    await h.pause(1500);
    const marker = (await placed()).filter((e) => e.name === markerName);
    h.log(`round ${round}: first save ${cast.outcome(foe) ?? "none"}, marker ${marker.length}`);
    if (!marker.length) continue;
    marked = true;
    await h.setHp(foe, 100);
    if (!(await h.nextTurn())) break;
    let found = null;
    for (let k = 0; k < 16 && !found; k++) {
      await h.pause(500);
      found = (await ctx.messagesSince(since)).find((m) => m.type === "usage" && resaveOf(m)?.moment === "startOfTurn"
        && String(resaveOf(m)?.token ?? "").endsWith(`.Token.${foe.id}`)) ?? null;
    }
    if (!found) { h.log(`round ${round}: no repeated save at the start of the foe's turn`); break; }
    card = found;
    const r = await ctx.settle(found.id);
    const mine = (r?.targets ?? []).find((x) => typeof x?.token === "string" && x.token.endsWith(`.Token.${foe.id}`)) ?? null;
    await h.pause(2000);
    const hp = await h.hp(foe);
    h.log(`round ${round}: repeated save ${mine?.save?.total ?? "none"} (${mine?.save?.success === false ? "failed" : "saved"}), hp ${hp}`);
    if (mine?.save?.success === false) failed = { hp };
  }
  h.expect(marked, "check 1: the cast leaves the sigil's marker on the foe");
  h.expect(!!card, "check 2: the marked foe makes the Constitution save again when its next turn starts");
  h.expect(!!failed && failed.hp < 100, "check 3: failing that save, the marked foe takes the burst's fire damage");
});
