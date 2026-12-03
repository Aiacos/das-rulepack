// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./xge-spell-whirlwind.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.world.ddb-base-world-ddb-spells.Item.ddbWhirlwind14II";
const CAST = "saveWhirlwindIII";
const ONGOING = "ddbWhirlwZoneSa1";
const FOE = "mmBanditCaptain0";
const HP = 100;
// A Huge creature, larger than the hold allows.
const BIG = "mmGiantApe000000";

// covers: a Medium foe that fails is held and a Huge one is not; the cast lays a zone the engine can move; the zone moved
// onto the foe, then the foe walking back in on a later turn, each replay the ongoing save.
// The cast's zone is laid on nobody: the engine writes no resolution for it (runtime/engine.mjs, openingFor: "area placed on
// nobody"), so the play never waits for one; it waits for the zone to be held as a lasting zone instead.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const caster = await h.caster();
  const foe = await h.target(FOE);
  if (!caster || !foe) { h.expect(false, "the creatures could not be placed"); return; }
  const itemId = await h.give(caster, ITEM, { spell: true });
  await h.setHp(foe, HP);
  await h.pause(1000);

  // A Medium creature that fails the ongoing save is held by the item's effect.
  const held = await h.useUntil("failedSave", { caster, itemId, activityId: ONGOING, targets: [foe], consume: false }, foe);
  if (!held) return;
  const restrained = await h.until(() => h.hasStatus(foe, "restrained"), 8);
  h.expect(restrained, "check 1: a Medium creature that fails the save is Restrained");

  // The cast's zone is laid three squares away from the foe, one square wide: the foe is outside it, nobody is inside.
  const grid = await ctx.gridSize();
  const home = await ctx.position(foe);
  const box = await ctx.box(foe);
  const cx = box.x + box.width / 2;
  const cy = box.y + box.height / 2;
  const used = await ctx.use({ tokenId: caster.id, itemId, activityId: CAST, targetTokenIds: [], consume: false,
    usageConfig: { create: { measuredTemplate: false } },
    area: { shape: "circle", x: cx, y: cy - 3 * grid, radius: grid } });
  if (used?.used === false || !used?.usageMessageId) {
    throw new Error(`the use of activity ${CAST} was refused (${used?.reason ?? used?.error ?? "no usage message"})`);
  }
  const regionId = used.regionId ?? null;
  let regionGone = false;
  if (regionId) {
    ctx.restore(() => (regionGone ? null
      : ctx.call("delete-scene-object", { type: "Region", objectId: regionId }).catch(() => {})));
  }
  const since = used.usageMessageId;
  h.log(`cast: region ${regionId ?? "none"}`);
  h.expect(!!regionId, "check 2: the cast lays the whirlwind's zone");
  if (!regionId) return;

  // No resolution to settle: the zone is movable once the engine has written its lasting state on the region. The engine
  // publishes this query under its interface API (dnd5e-combat.mjs: `api.ui = uiApi`; ui/api.mjs `movableZone`), not at the
  // root of the module's api.
  const MOVABLE = `const a = ${h.actorOf(caster)}?.items.get(${JSON.stringify(itemId)})
    ?.system.activities.get(${JSON.stringify(CAST)});
    const ask = game.modules.get("dnd5e-combat")?.api?.ui?.movableZone;
    return (a && typeof ask === "function") ? ask(a) : null;`;
  let movable = null;
  await h.until(async () => (movable = await h.script(MOVABLE)) === true, 16);
  h.log(`movable zone: ${movable}`);
  h.expect(movable === true, "check 3: once laid, using the spell again moves the zone");

  const seen = new Set();
  const tickOf = (m) => m.flags?.["dnd5e-combat"]?.areaTick ?? m.flags?.areaTick ?? null;
  const replayFor = async (event) => {
    for (let k = 0; k < 16; k++) {
      await h.pause(500);
      const found = (await ctx.messagesSince(since)).find((m) => m.type === "usage" && !seen.has(m.id)
        && tickOf(m)?.event === event && String(tickOf(m)?.token ?? "").endsWith(`.Token.${foe.id}`));
      if (found) { seen.add(found.id); return found; }
    }
    return null;
  };
  const activityOf = (id) => h.script(`return game.messages.get(${JSON.stringify(id)})?.getAssociatedActivity?.()?.id ?? null;`);
  // A replay's own resolution is waited for when one comes, so that the next step does not overlap it; a failure to settle is
  // not this rule's concern (the replay itself is what is checked).
  const settleQuietly = async (id) => { try { return await ctx.settle(id); } catch { return null; } };

  // The zone is slid three squares, onto the foe (the foe is healed first: two replays could fell it, and a fallen creature
  // is not affected by a zone).
  if (!(await h.combat(caster, foe))) return;
  await h.setHp(foe, HP);
  await h.script(`const r = canvas.scene.regions.get(${JSON.stringify(regionId)});
    if (!r) return false;
    const dy = ${Number(3 * grid)};
    const shapes = r.toObject().shapes.map((s) => {
      const o = { ...s };
      if (Number.isFinite(o.y)) o.y += dy;
      if (Array.isArray(o.points)) o.points = o.points.map((v, i) => (i % 2 ? v + dy : v));
      return o;
    });
    await r.update({ shapes });
    return true;`);
  const swept = await replayFor("enter");
  const sweptActivity = swept ? await activityOf(swept.id) : null;
  if (swept) await settleQuietly(swept.id);
  h.log(`zone moved onto the foe: ${swept ? `replay ${swept.id}, activity ${sweptActivity}` : "no replay"}`);
  h.expect(!!swept && sweptActivity === ONGOING, "check 4: the zone coming onto the foe replays the ongoing save");

  // The next turn: the foe is moved two squares out, then back into the zone.
  await h.nextTurn();
  await h.setHp(foe, HP);
  await ctx.call("move-token", { tokenId: foe.id, x: home.x + 2 * grid, y: home.y, elevation: 0 });
  await h.pause(1200);
  await replayFor("enter");
  await ctx.call("move-token", { tokenId: foe.id, x: home.x, y: home.y, elevation: 0 });
  const back = await replayFor("enter");
  const backActivity = back ? await activityOf(back.id) : null;
  if (back) await settleQuietly(back.id);
  h.log(`walked back in: ${back ? `replay ${back.id}, activity ${backActivity}` : "no replay"}`);
  h.expect(!!back && backActivity === ONGOING, "check 5: walking into the zone on a new turn replays the ongoing save");

  // The zone is taken away before a Huge creature comes in.
  await ctx.call("delete-scene-object", { type: "Region", objectId: regionId }).catch(() => {});
  regionGone = true;
  await h.pause(1000);
  const big = (await h.cast({ big: BIG }, { near: "Cible", disposition: -1 }))?.big ?? null;
  if (!big) { h.expect(false, "the Huge creature could not be placed"); return; }
  await h.pause(1000);
  const failed = await h.useUntil("failedSave", { caster, itemId, activityId: ONGOING, targets: [big], consume: false }, big);
  if (!failed) return;
  await h.pause(2500);
  const bigHeld = await h.hasStatus(big, "restrained");
  const bigEffects = await h.effectsFrom(big, itemId);
  const bigHp = await h.hp(big);
  h.log(`Huge creature after a failed save: restrained ${bigHeld}, effects ${bigEffects.length}, hit points ${bigHp}`);
  h.expect(!bigHeld && bigEffects.length === 0 && bigHp < HP,
    "check 6: a Huge creature that fails the save takes the damage but is not Restrained");
});
