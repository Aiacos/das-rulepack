// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./xge-spell-investiture-of-flame.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.world.ddb-base-world-ddb-spells.Item.ddbInvesOfFla14I";
const CAST = "utilityInvOfFlaI";
const AURA = "addAuraDamage1II";
const FOE = "mmBanditCaptain0";

// covers: the cast lays the 5-foot ring around the caster without striking the foe already beside it, and lights the caster;
// the foe ending its turn in the ring, then stepping back into it on a later turn, takes the aura's fire damage each time.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const caster = await h.caster();
  const foe = await h.target(FOE);
  if (!caster || !foe) { h.expect(false, "the creatures could not be placed"); return; }
  const itemId = await h.give(caster, ITEM, { spell: true });
  await h.setHp(foe, 100);
  const grid = await ctx.gridSize();
  const cPos = await ctx.position(caster);

  // Moves the foe to the first of these squares it really reaches (a square held by another creature is refused).
  const moveTo = async (cells) => {
    for (const [dx, dy] of cells) {
      const to = { x: cPos.x + dx * grid, y: cPos.y + dy * grid };
      await ctx.call("move-token", { tokenId: foe.id, ...to, elevation: cPos.elevation }).catch(() => null);
      await h.pause(1200);
      const at = await ctx.position(foe);
      if (at.x === to.x && at.y === to.y) return { dx, dy };
    }
    return null;
  };
  // The foe stands on a square touching the caster's when the spell is cast.
  const beside = await moveTo([[1, 0], [-1, 0], [0, 1], [0, -1]]);
  if (!beside) { h.expect(false, "no free square beside the caster for the foe"); return; }

  // The caster's own glow: an effect the engine marks as this item's light.
  const LIGHT = `const actor = ${h.actorOf(caster)};
    const item = actor?.items.get(${JSON.stringify(itemId)});
    const e = actor?.effects.find((x) => x.getFlag("dnd5e-combat", "lightOf") === item?.uuid);
    if (!e) return null;
    const v = (k) => Number((e.system?.changes ?? e.changes ?? []).find((c) => c.key === "token.light." + k)?.value);
    return { id: e.id, bright: v("bright"), dim: v("dim"), units: canvas.scene.grid.units };`;
  ctx.restore(async () => {
    const lit = await h.script(LIGHT).catch(() => null);
    if (lit?.id) await h.script(`await ${h.actorOf(caster)}?.deleteEmbeddedDocuments("ActiveEffect", [${JSON.stringify(lit.id)}]); return true;`).catch(() => null);
  });

  if (!(await h.combat(caster, foe))) return;

  // The ring is laid around the caster: one square beyond the caster's own, a circle of one and a half squares from its centre.
  const box = await ctx.box(caster);
  const used = await ctx.use({ tokenId: caster.id, itemId, activityId: CAST, targetTokenIds: [], consume: false,
    usageConfig: { create: { measuredTemplate: false } },
    area: { shape: "circle", x: box.x + box.width / 2, y: box.y + box.height / 2, radius: 1.5 * grid } });
  if (used?.used === false || !used?.usageMessageId) {
    throw new Error(`the use of activity ${CAST} was refused (${used?.reason ?? used?.error ?? "no usage message"})`);
  }
  const regionId = used.regionId ?? null;
  if (regionId) ctx.restore(() => ctx.call("delete-scene-object", { type: "Region", objectId: regionId }).catch(() => {}));
  const since = used.usageMessageId;

  const seen = new Set();
  const tickOf = (m) => m.flags?.["dnd5e-combat"]?.areaTick ?? m.flags?.areaTick ?? null;
  const ticksFor = async (event) => (await ctx.messagesSince(since)).filter((m) => m.type === "usage" && !seen.has(m.id)
    && tickOf(m)?.event === event && String(tickOf(m)?.token ?? "").endsWith(`.Token.${foe.id}`));
  const replayFor = async (event) => {
    for (let k = 0; k < 16; k++) {
      await h.pause(500);
      const [found] = await ticksFor(event);
      if (found) { seen.add(found.id); return found; }
    }
    return null;
  };
  const activityOf = (id) => h.script(`return game.messages.get(${JSON.stringify(id)})?.getAssociatedActivity?.()?.id ?? null;`);

  // Nothing strikes the foe when the ring appears: no replay, no damage, and the caster's own effect is not put on it.
  await h.pause(3000);
  const atCast = await ticksFor("enter");
  const hpAtCast = await h.hp(foe);
  const onFoe = await h.effectsFrom(foe, itemId);
  h.log(`cast: region ${regionId ?? "none"}, foe beside at ${beside.dx},${beside.dy}, ${atCast.length} enter replay(s), hp ${hpAtCast}, ${onFoe.length} effect(s) of the item`);
  h.expect(!!regionId && atCast.length === 0 && hpAtCast === 100 && onFoe.length === 0,
    "check 1: the ring is laid and does nothing to the foe already inside it at the cast");
  if (!regionId) return;

  let lit = null;
  await h.until(async () => !!(lit = await h.script(LIGHT)), 10);
  h.log(`caster light: ${JSON.stringify(lit)}`);
  h.expect(!!lit && lit.bright > 0 && lit.dim === 2 * lit.bright && (lit.units !== "ft" || lit.bright === 30),
    "check 2: the caster sheds bright light 30 feet out and dim light 30 feet beyond");

  // Turns go on until the foe has ended a turn inside the ring.
  let atEnd = null;
  for (let i = 0; i < 4 && !atEnd; i++) {
    if (!(await h.nextTurn())) break;
    await h.pause(1500);
    atEnd = await replayFor("turnEnd");
  }
  h.log(`turn end: ${atEnd ? `replay ${atEnd.id}` : "no replay"}`);
  h.expect(!!atEnd, "check 3: the foe ending its turn within 5 feet of the caster is struck by the aura");
  if (!atEnd) return;
  const endActivity = await activityOf(atEnd.id);
  await ctx.settle(atEnd.id);
  const hpAfterEnd = await h.hp(foe);
  h.log(`turn end replay: activity ${endActivity}, foe hp ${hpAfterEnd}`);
  h.expect(endActivity === AURA && hpAfterEnd < 100, "check 4: that replay is the item's aura damage activity, and the foe loses hit points");

  // A later turn: the foe steps away from the caster (nothing), then back beside it (the aura strikes again).
  const away = await moveTo([[beside.dx * 4, beside.dy * 4], [beside.dx * 4 + beside.dy, beside.dy * 4 + beside.dx]]);
  const stray = away ? await replayFor("enter") : null;
  const back = away ? await moveTo([[beside.dx, beside.dy]]) : null;
  const again = back ? await replayFor("enter") : null;
  const againActivity = again ? await activityOf(again.id) : null;
  h.log(`away ${away ? "reached" : "not reached"}: ${stray ? "replay" : "nothing"}; back: ${again ? `replay ${again.id}, activity ${againActivity}` : "nothing"}`);
  h.expect(!!away && !stray && !!again && againActivity === AURA,
    "check 5: coming back within 5 feet on a new turn replays the aura damage, stepping away does not");
});
