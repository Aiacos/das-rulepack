// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./efa-monster-vadalis-heir-action-lunar-wisp.json", { with: { type: "json" } })).default;
// The monster placed from its compendium actor; the wisp is its own embedded item
// (Compendium.dnd-forge-artificer.actors.Actor.efaVadalisHeir00.Item.1UWcQihgGEWHVBuV).
const CREATURE = ["Compendium.dnd-forge-artificer.actors.Actor.efaVadalisHeir00", "efaVadalisHeir00"];
const ITEM = "1UWcQihgGEWHVBuV";
const ATTACK = "INVecL9L6Hqu8wuP";
const MARK = "efa-vadalis-heir-lunar-wisp";
const FOE = "mmBanditCaptain0";

// covers: a hit leaves a glowing mark on the foe; invisibility the foe then gains stays suspended; the mark outlasts the end of the
// heir's turn of the hit and the foe's turn, and is gone (invisibility active again) once the heir's next turn is over.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const cast = await h.cast({ heir: CREATURE }, { near: "Lanceur", disposition: 1 });
  const heir = cast?.heir ?? null;
  const foe = heir ? await h.target(FOE) : null;
  if (!heir || !foe) { h.expect(false, "the creatures could not be placed"); return; }
  await h.pause(1000);
  if (!(await h.combat(heir, foe))) return;

  // The attack, again until it hits (a miss leaves nothing). Its data carries a template: none is laid.
  let hit = false;
  for (let n = 0; n < 20 && !hit; n++) {
    await h.setHp(foe, 100);
    const used = await ctx.use({ tokenId: heir.id, itemId: ITEM, activityId: ATTACK, targetTokenIds: [foe.id], consume: false,
      usageConfig: { create: { measuredTemplate: false } } });
    if (used?.used === false || !used?.usageMessageId) {
      throw new Error(`the use of activity ${ATTACK} was refused (${used?.reason ?? used?.error ?? "no usage message"})`);
    }
    const r = await ctx.settle(used.usageMessageId);
    hit = (r?.targets ?? []).some((x) => String(x?.token ?? "").endsWith(`.Token.${foe.id}`) && x.hit === true);
  }
  if (!hit) { h.expect(false, "the attack never hit in 20 tries"); return; }

  // The mark on the foe, the light its changes give, and the scene's units.
  const MARKED = `const a = ${h.actorOf(foe)};
    const own = (a?.effects?.contents ?? []).filter((e) => e.getFlag("dnd5e-combat", "mark") === ${JSON.stringify(MARK)});
    const dims = own.flatMap((e) => (e.system?.changes ?? e.changes ?? []))
      .filter((c) => c.key === "token.light.dim").map((c) => Number(c.value));
    return { marks: own.length, dims, units: canvas.scene.grid.units,
      invisible: (a?.effects?.contents ?? []).filter((e) => e.statuses?.has?.("invisible")).map((e) => !e.disabled) };`;
  let seen = null;
  await h.until(async () => ((seen = await h.script(MARKED))?.marks ?? 0) > 0 && (seen.dims ?? []).some((d) => d > 0), 12);
  h.log(`after the hit: ${JSON.stringify(seen)}`);
  const tenFeet = (d) => (seen?.units === "ft" ? d === 10 : d > 0);
  h.expect(seen?.marks === 1 && (seen.dims ?? []).some(tenFeet), "check 1: the foe struck carries the mark, which sheds dim light for 10 feet");

  // The foe turns invisible while marked: the invisibility is held suspended.
  await h.status(foe, "invisible");
  let veiled = null;
  await h.until(async () => { veiled = await h.script(MARKED); return (veiled?.invisible ?? []).length > 0 && !veiled.invisible.includes(true); }, 10);
  h.log(`invisible while marked: ${JSON.stringify(veiled)}`);
  h.expect((veiled?.invisible ?? []).length > 0 && !veiled.invisible.includes(true), "check 2: the marked foe gets no benefit from being invisible");

  // The heir's turn ends, then the foe's: the mark is still there.
  await h.nextTurn();
  await h.nextTurn();
  await h.pause(1500);
  const kept = await h.script(MARKED);
  h.log(`at the heir's next turn: ${JSON.stringify(kept)}`);
  h.expect(kept?.marks === 1, "check 3: the mark outlasts the end of the turn of the hit and the foe's turn");

  // The heir's next turn ends: the mark is gone and the invisibility works again.
  await h.nextTurn();
  let gone = null;
  await h.until(async () => { gone = await h.script(MARKED); return gone?.marks === 0 && (gone.invisible ?? []).includes(true); }, 12);
  h.log(`after the heir's next turn: ${JSON.stringify(gone)}`);
  h.expect(gone?.marks === 0 && (gone.invisible ?? []).includes(true), "check 4: once the heir's next turn ends the mark is gone and invisibility applies again");
});
