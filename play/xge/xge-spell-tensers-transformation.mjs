// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./xge-spell-tensers-transformation.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.world.ddb-base-world-ddb-spells.Item.ddbTenserTrans14";
const CAST = "utilityTenseTran";
// A simple melee weapon of the SRD 2024 (dnd5e equipment24), lent to the caster for the run.
const CLUB = "Compendium.dnd5e.equipment24.Item.phbwepClub000000";
const FOE = "mmBanditCaptain0";
const FLAG = "dnd5e-combat";

// covers: the cast leaves a marker effect on the caster; while it stands, a club attack has advantage and a hit adds force
// damage; once concentration ends, the marker goes and the advantage with it.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const caster = await h.caster();
  const foe = await h.target(FOE);
  if (!caster || !foe) { h.expect(false, "the creatures could not be placed"); return; }
  const itemId = await h.give(caster, ITEM, { spell: true });

  // The marker effects the engine leaves for the lent spell (flag `trace` = the item's uuid), never concentration.
  const traces = async () => (await h.effects(caster)).filter((e) => !e.disabled
    && String(e?.flags?.[FLAG]?.trace ?? "").endsWith(`Item.${itemId}`));
  ctx.restore(async () => {
    const left = (await traces().catch(() => [])).map((e) => e?._id ?? e?.id);
    if (left.length) {
      await h.script(`const a = ${h.actorOf(caster)}; await a?.deleteEmbeddedDocuments("ActiveEffect", `
        + `${JSON.stringify(left)}.filter((id) => a.effects.has(id))); return true;`).catch(() => null);
    }
  });

  // The foe stands next to the caster, within the club's reach.
  const at = await ctx.position(caster);
  const grid = await ctx.gridSize();
  await ctx.call("move-token", { tokenId: foe.id, x: at.x + grid, y: at.y, elevation: at.elevation ?? 0 });
  await h.pause(1000);

  // The spell, cast with no weapon in hand yet. Its activity is a utility that rolls nothing and writes no resolution, so the
  // use is NOT settled (h.use would wait 30 s for a resolution that never comes): the marker is awaited instead.
  const cast = await ctx.use({ tokenId: caster.id, itemId, activityId: CAST, targetTokenIds: [], consume: false });
  if (cast?.used === false || !cast?.usageMessageId) {
    throw new Error(`the use of activity ${CAST} was refused (${cast?.reason ?? cast?.error ?? "no usage message"})`);
  }
  await h.until(async () => (await traces()).length > 0, 12);
  const marks = await traces();
  h.log(`after the cast: ${marks.length} marker effect(s) on the caster`);
  h.expect(marks.length === 1, "check 1: the cast leaves one marker effect of the spell on the caster");
  if (!marks.length) return;

  // A club, equipped, lent for the run; its attack activity read on the game master's page.
  const clubId = await ctx.ensureItem(caster, CLUB, { system: { equipped: true, proficient: 1 }, byUuid: true });
  const attackId = await h.script(`return ${h.actorOf(caster)}?.items.get(${JSON.stringify(clubId)})`
    + `?.system.activities.find((a) => a.type === "attack")?.id ?? null;`);
  if (!attackId) { h.expect(false, "the club has no attack activity"); return; }
  const swing = { caster, itemId: clubId, activityId: attackId, targets: [foe] };
  const reasonsOf = async (usageId) => {
    const m = (await ctx.messagesSince(usageId)).find((x) => x.type === "attack");
    return m?.flags?.[FLAG]?.modifiers ?? m?.flags?.modifiers ?? { advantage: [], disadvantage: [] };
  };
  const fromContent = (mods) => (mods.advantage ?? []).some((r) => r?.who === "content");
  const names = (mods) => (mods.advantage ?? []).map((r) => `${r?.who}.${r?.key}`).join(", ") || "none";

  // Swings until one hits (a critical is not counted: its damage is doubled).
  const hit = await h.useUntil("hit", swing, foe);
  if (!hit) return;
  const usageId = hit.used.usageMessageId;
  const mods = await reasonsOf(usageId);
  h.log(`attack while transformed: advantage reasons ${names(mods)}`);
  h.expect(fromContent(mods), "check 2: the club attack of the transformed caster has advantage from the rule");

  const damage = (await ctx.messagesSince(usageId)).filter((m) => m.type === "damage");
  const formulas = damage.flatMap((m) => (m.rolls ?? []).map((r) => r.formula ?? "")).join(" | ");
  const types = (hit.resolution?.damageRoll?.damages ?? []).map((d) => d?.type);
  h.log(`hit damage: formulas "${formulas}", types ${JSON.stringify(types)}`);
  h.expect(types.includes("force") || /2d12/.test(formulas),
    "check 3: the club's hit carries the extra force dice on top of its own bludgeoning damage");

  // Concentration ends: the marker falls with it, and the next swing has no advantage from the rule.
  await ctx.removeStatusEffects(caster, "concentrating");
  await h.until(async () => (await traces()).length === 0, 16);
  const left = (await traces()).length;
  await h.setHp(foe, 100);
  const after = await h.use(swing);
  const modsAfter = await reasonsOf(after.used.usageMessageId);
  h.log(`after concentration: ${left} marker effect(s), advantage reasons ${names(modsAfter)}`);
  h.expect(left === 0 && !fromContent(modsAfter),
    "check 4: once concentration ends the marker is gone and the club attack has no advantage from the rule");
});
