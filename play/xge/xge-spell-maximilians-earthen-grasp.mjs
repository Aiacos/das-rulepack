// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./xge-spell-maximilians-earthen-grasp.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.world.ddb-base-world-ddb-spells.Item.ddbMaximEarGra14";
const GRASP = "saveMaxiEartGras";
const FOE = "mmBanditCaptain0";
const MODULE = "dnd5e-combat";

// covers: the first use grabs a foe and starts concentration; using the spell again while it holds is the engine's recast
// (marked on its card) and keeps that same concentration; once its square is laid, the recast makes the foe save against
// the squeeze, and the concentration is still the cast's one after that save.
//
// The activity has a 5-foot square template, so the engine opens a card's resolution only when a region of that activity is
// laid (runtime/engine-messages.mjs, "waiting for the template"). The connector lays the square only for a use it carried
// through; the recast is a relaunch the engine makes after stopping the connector's use (`used: false`, template creation
// off), so nobody lays it. The scenario lays it for the recast card, as a player's click would.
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
  const box = await ctx.box(foe);
  const area = { shape: "rectangle", ...box };
  const cast = await h.use({ caster, itemId, activityId: GRASP, targets: [foe], area });
  const firstRegion = cast.used?.regionId ?? null;
  if (firstRegion) regions.push(firstRegion);
  const since = cast.used.usageMessageId;
  let conc = [];
  await h.until(async () => (conc = (await h.script(CONC)) ?? []).length > 0, 12);
  h.log(`cast: region ${firstRegion ?? "none"}, foe ${cast.outcome(foe) ?? "no outcome"}, concentration ${JSON.stringify(conc)}`);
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

  // 3. The recast card waits for its square: lay it on the foe's cell. If dnd5e opened its own placement (template creation
  // left on), it is confirmed there through the engine's test hook; otherwise a region of the activity is created, with the
  // dnd5e flags and shape of the cast's own region (the foe has not moved), which the engine binds to the unresolved recast card.
  const LAY = `const s = canvas.scene; const a = ${h.actorOf(caster)};
    const act = a?.items.get(${JSON.stringify(itemId)})?.system?.activities?.get(${JSON.stringify(GRASP)});
    if (!s || !act) return { error: "activity not found" };
    if (canvas.regions?._placementContext) return { pending: true };
    const first = s.regions.get(${JSON.stringify(firstRegion)}) ?? s.regions.find((r) => r.getFlag("dnd5e", "activity") === act.uuid) ?? null;
    const dnd5e = foundry.utils.deepClone(first?.flags?.dnd5e ?? {});
    dnd5e.activity = act.uuid;
    dnd5e.item ??= act.item.uuid;
    dnd5e.origin ??= s.tokens.get(${JSON.stringify(caster.id)})?.uuid ?? null;
    const shapes = first?.shapes?.length
      ? first.shapes.map((sh) => (typeof sh.toObject === "function" ? sh.toObject() : foundry.utils.deepClone(sh)))
      : [{ type: "rectangle", x: ${box.x}, y: ${box.y}, width: ${box.width}, height: ${box.height}, rotation: 0, hole: false }];
    const [r] = await s.createEmbeddedDocuments("Region", [{ name: act.item.name, shapes, flags: { dnd5e } }]);
    return { regionId: r?.id ?? null };`;
  let laid = (await h.script(LAY)) ?? {};
  if (laid.pending) {
    const placed = await ctx.engine("placeRegionAt", { x: box.x + box.width / 2, y: box.y + box.height / 2 }).catch(() => null);
    laid = { regionId: placed?.regionId ?? null, placed: placed?.placed === true };
  }
  if (laid.regionId) regions.push(laid.regionId);
  h.log(`recast square: ${JSON.stringify(laid)}`);

  const r = await ctx.settle(recast.id);
  const squeezed = (r?.targets ?? []).find((t) => String(t?.token ?? "").endsWith(`.Token.${foe.id}`)) ?? null;
  h.log(`squeeze: step ${r?.step}, save ${squeezed?.save?.total ?? "none"} (${squeezed?.save?.success}),`
    + ` damage ${squeezed?.damage?.applied ?? "none"}`);
  h.expect(!!squeezed && Number.isFinite(squeezed.save?.total), "check 4: the squeeze makes the foe roll its Strength save");

  // 4. Whatever the save gave, the squeeze ends nothing: the cast's concentration is still the one running.
  await h.pause(1500);
  const still = (await h.script(CONC)) ?? [];
  h.log(`concentration after the squeeze: ${JSON.stringify(still)} (held ${held})`);
  h.expect(still.length === 1 && still[0] === held, "check 5: the spell's concentration outlasts the squeeze and its save");
});
