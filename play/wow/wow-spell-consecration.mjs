// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./wow-spell-consecration.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.dnd-world-warcraft.spells.Item.wowsplConsecrati";
const CAST = "Ej7hAqis4LkQMmUk";
const DAMAGE = "9lOyuFmsKH1AUpgl";
const FOE = "mmBanditCaptain0";
// The scene's regions, read on the game master's page: the engine's lasting zones carry flags["dnd5e-combat"].area.usage.
const REGIONS = `return canvas.scene.regions.contents.map((r) => ({ id: r.id,
  lasting: !!r.getFlag("dnd5e-combat", "area")?.usage, activity: r.getFlag("dnd5e", "activity") ?? null }));`;
// Fix (wow-fix lot 1, unplayed): the foe's hit points are set under its maximum, not above it.
// covers: the cast lays a 15-foot zone on the caster (the item's data has no template size); a foe standing next to the
// caster starts its turn inside and the zone replays the item's radiant damage activity against it, 1d8 taken.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const caster = await h.caster();
  const foe = await h.target(FOE);
  if (!caster || !foe) { h.expect(false, "the creatures could not be placed"); return; }
  const itemId = await h.give(caster, ITEM, { spell: true });
  // Hit points at or under the foe's maximum: the first play set 100 on a captain whose maximum is lower, and dnd5e cut the value
  // to the maximum at the first damage (100 -> 47 for 5 damage), which read as 53 lost.
  const max = Number(await h.script(`return ${h.actorOf(foe)}?.system.attributes.hp.max ?? null;`)) || 40;
  await h.setHp(foe, Math.min(max, 40));

  // The foe is put on the square right of the caster (the arena's other tokens stand 4 and 5 squares to the right).
  const at = await ctx.position(caster);
  const grid = await ctx.gridSize();
  await ctx.call("move-token", { tokenId: foe.id, x: at.x + grid, y: at.y, elevation: 0 });
  await h.pause(1200);

  const before = ((await h.script(REGIONS)) ?? []).map((r) => r.id);
  const fresh = async () => ((await h.script(REGIONS)) ?? []).filter((r) => !before.includes(r.id));
  ctx.restore(async () => {
    const left = (await fresh().catch(() => [])).map((r) => r.id);
    if (left.length) {
      await h.script(`await canvas.scene.deleteEmbeddedDocuments("Region", ${JSON.stringify(left)}); return true;`).catch(() => null);
    }
  });
  if (!(await h.combat(caster, foe))) return;

  // 1. The cast (a utility activity: nothing to settle) lays a lasting zone around the caster.
  const used = await ctx.use({ tokenId: caster.id, itemId, activityId: CAST, targetTokenIds: [] });
  if (used?.used === false || !used?.usageMessageId) {
    throw new Error(`the use of activity ${CAST} was refused (${used?.reason ?? used?.error ?? "no usage message"})`);
  }
  const since = used.usageMessageId;
  await h.until(async () => (await fresh()).some((r) => r.lasting), 16);
  const zones = await fresh();
  h.log(`regions laid: ${JSON.stringify(zones)}`);
  h.expect(zones.some((r) => r.lasting && String(r.activity ?? "").endsWith(CAST)),
    "check 1: the cast lays a lasting zone of its own activity around the caster");

  // 2. The foe's turn starts inside the zone: the zone replays the item's damage activity against it.
  const tickOf = (m) => m?.flags?.["dnd5e-combat"]?.areaTick ?? m?.flags?.areaTick ?? null;
  const hpOf = async () => { const v = await h.hp(foe); return typeof v === "number" ? v : Number(v?.value); };
  const hpBefore = await hpOf();
  await h.nextTurn();
  let replay = null;
  for (let k = 0; k < 16 && !replay; k++) {
    await h.pause(500);
    replay = (await ctx.messagesSince(since)).find((m) => m.type === "usage" && tickOf(m)?.event === "turnStart"
      && String(tickOf(m)?.token ?? "").endsWith(`.Token.${foe.id}`)) ?? null;
  }
  const activity = replay
    ? await h.script(`return game.messages.get(${JSON.stringify(replay.id)})?.getAssociatedActivity?.()?.id ?? null;`)
    : null;
  h.log(`turn start: ${replay ? `replay ${replay.id}, activity ${activity}` : "no replay"}`);
  h.expect(!!replay && activity === DAMAGE, "check 2: the foe starting its turn in the zone is struck by the item's damage activity");
  if (!replay) return;

  // 3. That replay deals the 1d8 radiant damage to the foe.
  const r = await ctx.settle(replay.id);
  const of = (r?.targets ?? []).find((x) => String(x?.token ?? "").endsWith(`.Token.${foe.id}`)) ?? null;
  let hpAfter = hpBefore;
  await h.until(async () => (hpAfter = await hpOf()) < hpBefore, 10);
  const lost = hpBefore - hpAfter;
  h.log(`replay resolution: step ${r?.step}, damage ${of?.damage?.applied ?? "none"}, hit points ${hpBefore} -> ${hpAfter}`);
  h.expect(lost >= 1 && lost <= 8, "check 3: the foe loses between 1 and 8 hit points to the replay");
});
