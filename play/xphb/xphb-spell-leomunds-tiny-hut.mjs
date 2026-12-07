// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./xphb-spell-leomunds-tiny-hut.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.dnd-players-handbook.spells.Item.phbsplLeomundsTi";
const CAST = "dnd5eactivity000";
// A cantrip (level 0, under the hut's limit of 3) the foe casts from outside: Sacred Flame of the same book.
const FLAME = "Compendium.dnd-players-handbook.spells.Item.phbsplSacredFlam";
const FOE = "mmBanditCaptain0";

// covers: the cast leaves a mark on the caster; a cantrip cast from 20 feet away leaves the caster unaffected while the mark
// lasts, and once the mark is removed the same cantrip reaches the caster again.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const caster = await h.caster();
  const foe = await h.target(FOE);
  if (!caster || !foe) { h.expect(false, "the creatures could not be placed"); return; }
  const itemId = await h.give(caster, ITEM, { spell: true });
  const flameId = await h.give(foe, FLAME, { spell: true });
  await h.setHp(caster, 100);
  const grid = await ctx.gridSize();
  const cPos = await ctx.position(caster);
  const fPos = await ctx.position(foe);
  ctx.restore(async () => {
    await ctx.call("move-token", { tokenId: foe.id, x: fPos.x, y: fPos.y, elevation: fPos.elevation }).catch(() => {});
  });

  // The engine's trace of the hut on the caster (flag `trace` = the lent item's uuid), its id or null.
  const TRACE = `const actor = ${h.actorOf(caster)};
    const item = actor?.items.get(${JSON.stringify(itemId)});
    const e = actor?.effects.find((x) => x.getFlag("dnd5e-combat", "trace") === item?.uuid && !x.disabled);
    return e ? e.id : null;`;
  const traceId = () => h.script(TRACE);
  // The hut's regions on the scene, removed, and its traces, removed (at the end, and between the two casts of the cantrip).
  const DROP = `const actor = ${h.actorOf(caster)};
    const ids = actor?.effects.filter((x) => !!x.getFlag("dnd5e-combat", "trace")).map((x) => x.id) ?? [];
    if (ids.length) await actor.deleteEmbeddedDocuments("ActiveEffect", ids);
    await new Promise((r) => setTimeout(r, 1000));
    const regions = canvas.scene.regions.filter((r) => String(r.getFlag("dnd5e", "item") ?? "")
      .endsWith(".Item." + ${JSON.stringify(itemId)})).map((r) => r.id);
    if (regions.length) await canvas.scene.deleteEmbeddedDocuments("Region", regions);
    return ids.length;`;
  ctx.restore(() => h.script(DROP).catch(() => null));

  // The cantrip's saving-throw activity on the foe's copy, read on the page.
  const flameActivity = await h.script(`const it = ${h.actorOf(foe)}?.items.get(${JSON.stringify(flameId)});
    return (it?.system.activities ?? []).find((a) => a.type === "save")?.id ?? null;`);
  if (!flameActivity) { h.expect(false, "the cantrip's save activity could not be read"); return; }

  // The foe stands 4 squares (20 feet) from the caster: outside the 10-foot hut, within the cantrip's range.
  let placed = false;
  for (const [dx, dy] of [[4, 0], [-4, 0], [0, 4], [0, -4]]) {
    const to = { x: cPos.x + dx * grid, y: cPos.y + dy * grid };
    await ctx.call("move-token", { tokenId: foe.id, ...to, elevation: cPos.elevation }).catch(() => null);
    await h.pause(1200);
    const at = await ctx.position(foe);
    if (at.x === to.x && at.y === to.y) { placed = true; break; }
  }
  if (!placed) { h.expect(false, "the foe could not stand 20 feet from the caster"); return; }

  // The hut cast on the caster, without the interactive template placement; then the wait for its trace.
  const used = await ctx.use({ tokenId: caster.id, itemId, activityId: CAST, targetTokenIds: [], consume: false,
    usageConfig: { create: { measuredTemplate: false } } });
  if (used?.used === false || !used?.usageMessageId) {
    throw new Error(`the use of activity ${CAST} was refused (${used?.reason ?? used?.error ?? "no usage message"})`);
  }
  if (used.regionId) ctx.restore(() => ctx.call("delete-scene-object", { type: "Region", objectId: used.regionId }).catch(() => {}));
  await ctx.settle(used.usageMessageId).catch(() => null);
  const marked = await h.until(async () => !!(await traceId()), 16);
  h.log(`hut cast: trace ${await traceId()}`);
  h.expect(marked, "check 1: the cast leaves the hut's mark on the caster");
  if (!marked) return;

  // The foe casts the cantrip at the caster from outside the hut.
  const hp0 = await h.hp(caster);
  const spared = await h.use({ caster: foe, itemId: flameId, activityId: flameActivity, targets: [caster], consume: false });
  await h.pause(2000);
  const kept = spared.of(caster);
  h.log(`cantrip under the hut: unaffected ${JSON.stringify(kept?.unaffected ?? null)}, outcome ${spared.outcome(caster)},`
    + ` hit points ${await h.hp(caster)}`);
  h.expect(!!kept?.unaffected && spared.outcome(caster) === null && (await h.hp(caster)) === hp0,
    "check 2: a cantrip cast from outside leaves the caster in the hut unaffected");

  // The mark removed, the same cantrip reaches the caster: it makes the saving throw.
  await h.script(DROP);
  await h.until(async () => !(await traceId()), 10);
  const reached = await h.use({ caster: foe, itemId: flameId, activityId: flameActivity, targets: [caster], consume: false });
  await h.pause(2000);
  const hit = reached.of(caster);
  h.log(`cantrip without the hut: unaffected ${JSON.stringify(hit?.unaffected ?? null)}, outcome ${reached.outcome(caster)}`);
  h.expect(!hit?.unaffected && reached.outcome(caster) !== null,
    "check 3: without the mark the same cantrip reaches the caster, who saves against it");
});
