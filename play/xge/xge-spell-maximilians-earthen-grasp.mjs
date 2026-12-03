// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./xge-spell-maximilians-earthen-grasp.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.world.ddb-base-world-ddb-spells.Item.ddbMaximEarGra14";
const GRASP = "saveMaxiEartGras";
const FOE = "mmBanditCaptain0";
const MODULE = "dnd5e-combat";

// covers: the first use grabs a foe and starts concentration; using the spell again while it holds is the engine's recast
// (marked on its card), keeps that same concentration, and makes the foe save against the squeeze.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const caster = await h.caster();
  const foe = await h.target(FOE);
  if (!caster || !foe) { h.expect(false, "the creatures could not be placed"); return; }
  const itemId = await h.give(caster, ITEM, { spell: true });
  await h.setHp(foe, 100);
  if (!(await h.combat(caster, foe))) return;

  // The caster's concentration effects on the lent item (dnd5e's flag, read as the engine's concentrationOn reads it).
  const CONC = `const a = ${h.actorOf(caster)};
    return (a?.effects?.contents ?? []).filter((e) => e.statuses?.has?.("concentrating")).filter((e) => {
      const d = e.getFlag("dnd5e", "item") ?? {}; return (d.id === ${JSON.stringify(itemId)}) || (d.data?._id === ${JSON.stringify(itemId)});
    }).map((e) => e.id);`;
  const regions = [];
  ctx.restore(async () => {
    for (const id of regions) await ctx.call("delete-scene-object", { type: "Region", objectId: id }).catch(() => {});
  });

  // 1. The cast: the hand reaches for the foe on its own square.
  const area = { shape: "rectangle", ...(await ctx.box(foe)) };
  const cast = await h.use({ caster, itemId, activityId: GRASP, targets: [foe], area });
  if (cast.used?.regionId) regions.push(cast.used.regionId);
  const since = cast.used.usageMessageId;
  let conc = [];
  await h.until(async () => (conc = (await h.script(CONC)) ?? []).length > 0, 12);
  h.log(`cast: foe ${cast.outcome(foe) ?? "no outcome"}, concentration ${JSON.stringify(conc)}`);
  h.expect(!!cast.of(foe) && conc.length === 1, "check 1: the cast resolves on the foe and the caster concentrates on the spell");
  if (conc.length !== 1) return;
  const held = conc[0];

  // 2. The same activity used again while concentration holds: the engine cancels the plain use and relaunches it as a recast.
  // Its answer is `used: false` (the plain use was stopped), so it is not passed through h.use, which would throw on that.
  const again = await ctx.use({ tokenId: caster.id, itemId, activityId: GRASP, targetTokenIds: [foe.id], area })
    .catch((e) => ({ used: false, error: String(e?.message ?? e) }));
  if (again?.regionId) regions.push(again.regionId);
  let recast = null;
  await h.until(async () => {
    recast = (await ctx.messagesSince(since)).find((m) => m.type === "usage" && m.id !== since
      && m.flags?.[MODULE]?.recast === true) ?? null;
    return !!recast;
  }, 20);
  h.log(`second use: used ${again?.used}, recast card ${recast?.id ?? "none"}`);
  h.expect(!!recast, "check 2: the second use is a recast under the running concentration (no slot, no new concentration)");
  if (!recast) return;

  await h.pause(1500);
  const after = (await h.script(CONC)) ?? [];
  h.log(`concentration after the recast: ${JSON.stringify(after)} (held ${held})`);
  h.expect(after.length === 1 && after[0] === held, "check 3: the recast keeps the very concentration the cast began");

  const r = await ctx.settle(recast.id);
  const squeezed = (r?.targets ?? []).find((t) => String(t?.token ?? "").endsWith(`.Token.${foe.id}`)) ?? null;
  h.log(`squeeze: step ${r?.step}, save ${squeezed?.save?.total ?? "none"}, damage ${squeezed?.damage?.applied ?? "none"}`);
  h.expect(!!squeezed && Number.isFinite(squeezed.save?.total), "check 4: the squeeze makes the foe roll its Strength save");
});
