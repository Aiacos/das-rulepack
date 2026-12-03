// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./xge-spell-shadow-of-moil.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.world.ddb-base-world-ddb-spells.Item.ddbShadoOfMoi14I";
const CAST = "damageShadOfMoiI";
const FOE = "mmBanditCaptain0";
const SCIMITAR = { itemId: "w3cX0piuU875Hc2M", activityId: "YOx3cikY6oPu6Ojh" };

// covers: the cast leaves a trace on the caster; a foe hitting from 20 feet takes nothing back, a foe hitting from the next
// square takes the necrotic lash, and once concentration ends the trace is gone and a hit from the next square costs nothing.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const caster = await h.caster();
  const foe = await h.target(FOE);
  if (!caster || !foe) { h.expect(false, "the creatures could not be placed"); return; }
  const itemId = await h.give(caster, ITEM, { spell: true });
  await h.setHp(foe, 100);
  const grid = await ctx.gridSize();
  const cPos = await ctx.position(caster);
  const fPos = await ctx.position(foe);
  ctx.restore(async () => {
    await ctx.call("move-token", { tokenId: foe.id, x: fPos.x, y: fPos.y, elevation: fPos.elevation }).catch(() => {});
  });

  // The engine's trace of this item on the caster (flag `trace` = the lent item's uuid), its id or null.
  const TRACE = `const actor = ${h.actorOf(caster)};
    const item = actor?.items.get(${JSON.stringify(itemId)});
    const e = actor?.effects.find((x) => x.getFlag("dnd5e-combat", "trace") === item?.uuid && !x.disabled);
    return e ? e.id : null;`;
  const traceId = () => h.script(TRACE);
  ctx.restore(async () => {
    await h.script(`const actor = ${h.actorOf(caster)};
      const ids = actor?.effects.filter((x) => !!x.getFlag("dnd5e-combat", "trace")).map((x) => x.id) ?? [];
      if (ids.length) await actor.deleteEmbeddedDocuments("ActiveEffect", ids); return true;`).catch(() => null);
  });

  // The foe's first ranged weapon attack (the captain's firearm), read on the page: { itemId, activityId } or null.
  const RANGED = `const actor = ${h.actorOf(foe)};
    for (const i of actor?.items ?? []) {
      if (i.type !== "weapon") continue;
      for (const a of i.system.activities ?? []) {
        if (a.type === "attack" && a.attack?.type?.value === "ranged") return { itemId: i.id, activityId: a.id };
      }
    }
    return null;`;

  // Moves the foe to the first of these squares (offsets from the caster) it really reaches.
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

  // One cast of the spell on the caster (self, no target), then the wait for its trace.
  const cast = async () => {
    const used = await ctx.use({ tokenId: caster.id, itemId, activityId: CAST, targetTokenIds: [], consume: false });
    if (used?.used === false || !used?.usageMessageId) {
      throw new Error(`the use of activity ${CAST} was refused (${used?.reason ?? used?.error ?? "no usage message"})`);
    }
    await h.until(async () => !!(await traceId()), 12);
    return used.usageMessageId;
  };
  // The newest chat message id, read on the page: the bound of the next count of lashes.
  const lastMessage = () => h.script("return game.messages.contents.at(-1)?.id ?? null;");
  const lashesSince = async (since) => (await ctx.messagesSince(since)).filter((m) => {
    const r = m.flags?.["dnd5e-combat"]?.retaliation ?? null;
    return !!r && String(r.attacker ?? "").endsWith(`.Token.${foe.id}`);
  });

  if (!(await h.combat(caster, foe))) return;

  const since = await cast();
  await h.pause(1500);
  const first = await traceId();
  const hpAtCast = await h.hp(foe);
  h.log(`cast: trace ${first ?? "none"}, foe hp ${hpAtCast}`);
  h.expect(!!first && hpAtCast === 100, "check 1: the cast leaves the trace on the caster and harms no one");
  if (!first) return;

  // A hit from 20 feet away: nothing lashes back.
  const far = await moveTo([[4, 0], [-4, 0], [0, 4], [0, -4]]);
  const ranged = far ? await h.script(RANGED) : null;
  h.log(`far square ${far ? `${far.dx},${far.dy}` : "not reached"}, ranged attack ${JSON.stringify(ranged)}`);
  if (!far || !ranged) { h.expect(false, "check 2: the foe could not attack from 20 feet"); return; }
  const farSince = (await lastMessage()) ?? since;
  if (!(await h.useUntil("hit", { caster: foe, ...ranged, targets: [caster], consume: false }, caster))) return;
  await h.pause(2500);
  const hpFar = await h.hp(foe);
  const lashFar = await lashesSince(farSince);
  h.log(`hit from 20 feet: foe hp ${hpFar}, ${lashFar.length} lash(es)`);
  h.expect(hpFar === 100 && lashFar.length === 0, "check 2: a hit from beyond 10 feet draws no lash");

  // The shot's damage may have broken concentration: cast again when the trace is gone.
  if (!(await traceId())) await cast();

  // A hit from the next square: the lash strikes the foe.
  const near = await moveTo([[1, 0], [-1, 0], [0, 1], [0, -1]]);
  if (!near) { h.expect(false, "check 3: no free square beside the caster for the foe"); return; }
  const nearSince = (await lastMessage()) ?? since;
  if (!(await h.useUntil("hit", { caster: foe, ...SCIMITAR, targets: [caster], consume: false }, caster))) return;
  await h.until(async () => (await h.hp(foe)) < 100, 12);
  const hpNear = await h.hp(foe);
  const lashNear = await lashesSince(nearSince);
  h.log(`hit from the next square: foe hp ${hpNear}, ${lashNear.length} lash(es)`);
  h.expect(hpNear < 100 && lashNear.length === 1, "check 3: a hit from within 10 feet takes the necrotic lash");

  // Concentration ends: the trace goes with it.
  if (!(await traceId())) await cast();
  await h.script(`const actor = ${h.actorOf(caster)}; await actor?.endConcentration?.(); return true;`);
  const gone = await h.until(async () => !(await traceId()), 12);
  h.log(`concentration ended: trace ${gone ? "removed" : "still there"}`);
  h.expect(gone, "check 4: the trace leaves when concentration ends");

  // A hit from the next square once the spell is over: nothing lashes back.
  await h.setHp(foe, 100);
  const endSince = (await lastMessage()) ?? since;
  if (!(await h.useUntil("hit", { caster: foe, ...SCIMITAR, targets: [caster], consume: false }, caster))) return;
  await h.pause(2500);
  const hpEnd = await h.hp(foe);
  const lashEnd = await lashesSince(endSince);
  h.log(`hit after the end: foe hp ${hpEnd}, ${lashEnd.length} lash(es)`);
  h.expect(hpEnd === 100 && lashEnd.length === 0, "check 5: after the spell ends a hit from the next square draws no lash");
});
