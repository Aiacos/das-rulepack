// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./frhof-spell-doomtide.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.dnd-heroes-faerun.options.Item.hofDoomtide00000";
const CAST = "1IG4whzRRbDvWzxo";
const FOE = "mmBanditCaptain0";
const J = (x) => JSON.stringify(x);

// covers: the fog laid on a foe stays as a lasting zone carrying magical darkness; the foe ending its turn in it saves again;
// at the start of the caster's next turn the fog drifts 10 feet farther from the caster.
//
// The zone is laid by the connector (as the engine's placement would), one square of radius around the foe, so that the caster
// stays out of it; the dnd5e template is off and everything laid is removed afterwards.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const caster = await h.caster();
  const foe = await h.target(FOE);
  if (!caster || !foe) { h.expect(false, "the creatures could not be placed"); return; }
  const itemId = await h.give(caster, ITEM, { spell: true });
  await h.setHp(foe, 100);
  await h.pause(1000);
  const grid = await h.script("return { size: canvas.scene.grid.size, distance: canvas.scene.grid.distance };");

  // The scene's lights before the cast: the ones laid by the run are removed at the end.
  const LIGHTS = `return canvas.scene.lights.contents.map((l) => ({ id: l.id, negative: l.config.negative === true,
    region: l.getFlag("dnd5e-combat", "region") ?? null }));`;
  const lightsBefore = ((await h.script(LIGHTS)) ?? []).map((l) => l.id);
  const freshLights = async () => ((await h.script(LIGHTS)) ?? []).filter((l) => !lightsBefore.includes(l.id));
  ctx.restore(async () => {
    const left = (await freshLights().catch(() => [])).map((l) => l.id);
    if (left.length) await h.script(`await canvas.scene.deleteEmbeddedDocuments("AmbientLight", ${J(left)}); return true;`).catch(() => null);
  });

  if (!(await h.combat(caster, foe))) return;

  // The fog is laid around the foe; no creature is targeted by hand.
  const box = await ctx.box(foe);
  const used = await ctx.use({ tokenId: caster.id, itemId, activityId: CAST, targetTokenIds: [], consume: false,
    usageConfig: { create: { measuredTemplate: false } },
    area: { shape: "circle", x: box.x + box.width / 2, y: box.y + box.height / 2, radius: grid.size } });
  if (used?.used === false || !used?.usageMessageId) {
    throw new Error(`the use of activity ${CAST} was refused (${used?.reason ?? used?.error ?? "no usage message"})`);
  }
  const regionId = used.regionId ?? null;
  if (regionId) ctx.restore(() => ctx.call("delete-scene-object", { type: "Region", objectId: regionId }).catch(() => {}));
  const since = used.usageMessageId;
  await ctx.settle(since).catch(() => null);
  const ZONE = `const r = canvas.scene.regions.get(${J(regionId)}); const s = r?.shapes?.[0];
    const t = canvas.scene.tokens.get(${J(caster.id)}); const g = canvas.scene.grid.size;
    const c = t ? { x: t._source.x + (t.width ?? 1) * g / 2, y: t._source.y + (t.height ?? 1) * g / 2 } : null;
    const at = s ? (Number.isFinite(s.origin?.x) ? { x: s.origin.x, y: s.origin.y } : { x: s.x, y: s.y }) : null;
    return r ? { lasting: !!r.getFlag("dnd5e-combat", "area")?.usage, at, caster: c,
      from: (at && c) ? Math.hypot(at.x - c.x, at.y - c.y) / g * canvas.scene.grid.distance : null } : null;`;

  // 1. The zone stays: the engine holds it as a lasting zone of the item.
  let zone = null;
  if (regionId) await h.until(async () => (zone = await h.script(ZONE))?.lasting === true, 16);
  h.log(`cast: region ${regionId ?? "none"}, ${J(zone)}`);
  h.expect(!!regionId && zone?.lasting === true, "check 1: the cast leaves the fog as a lasting zone");
  if (!zone?.lasting) return;

  // 2. The zone is magical darkness: a darkness source tied to this region.
  await h.until(async () => (await freshLights()).some((l) => l.region === regionId), 10);
  const laid = await freshLights();
  h.log(`lights laid: ${J(laid)}`);
  h.expect(laid.some((l) => l.region === regionId && l.negative), "check 2: the fog carries a source of magical darkness");

  // 3. The foe ends its turn in the fog: the save again. The same turn change starts the caster's turn.
  const tickOf = (m) => m?.flags?.["dnd5e-combat"]?.areaTick ?? m?.flags?.areaTick ?? null;
  const before = zone;
  let atEnd = null;
  for (let i = 0; i < 4 && !atEnd; i++) {
    if (!(await h.nextTurn())) break;
    await h.pause(2500);
    atEnd = (await ctx.messagesSince(since)).find((m) => m.type === "usage" && tickOf(m)?.event === "turnEnd"
      && String(tickOf(m)?.token ?? "").endsWith(`.Token.${foe.id}`)) ?? null;
  }
  const endActivity = atEnd ? await h.script(`return game.messages.get(${J(atEnd.id)})?.getAssociatedActivity?.()?.id ?? null;`) : null;
  const endRes = atEnd ? await ctx.settle(atEnd.id).catch(() => null) : null;
  const endFoe = (endRes?.targets ?? []).find((t) => String(t.token ?? "").endsWith(`.Token.${foe.id}`)) ?? null;
  h.log(`turn end: ${atEnd ? `replay ${atEnd.id}, activity ${endActivity}, save ${endFoe?.save?.total ?? "none"}` : "no replay"}`);
  h.expect(!!atEnd && endActivity === CAST && Number.isFinite(endFoe?.save?.total),
    "check 3: the foe ending its turn in the fog makes the Wisdom save again");

  // 4. The caster's turn has started: the fog has moved 10 feet farther from the caster.
  let after = null;
  await h.until(async () => {
    after = await h.script(ZONE);
    return Number.isFinite(after?.from) && Number.isFinite(before?.from) && (after.from - before.from) > 1;
  }, 12);
  const moved = (Number.isFinite(after?.from) && Number.isFinite(before?.from)) ? after.from - before.from : null;
  h.log(`drift: ${before?.from ?? "?"} → ${after?.from ?? "?"} scene units from the caster (moved ${moved}; grid distance ${grid.distance})`);
  h.expect(moved !== null && Math.abs(moved - 10) <= 1,
    "check 4: at the start of the caster's turn the fog drifts 10 feet away from the caster");
});
