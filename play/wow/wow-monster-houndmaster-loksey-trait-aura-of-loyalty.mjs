// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./wow-monster-houndmaster-loksey-trait-aura-of-loyalty.json", { with: { type: "json" } })).default;
// The houndmaster placed from his compendium actor; the aura is his own embedded item (the id at the end of the item uuid
// Compendium.dnd-world-warcraft.actors.Actor.wowHoundmasterAY.Item.MTTxsYBLAuLYQZpH).
const CREATURE = "Compendium.dnd-world-warcraft.actors.Actor.wowHoundmasterAY";
const ITEM = "MTTxsYBLAuLYQZpH";
const BEAST = "mmWolf0000000000";
const FOE = "mmBanditCaptain0";
const MODULE_ID = "dnd5e-combat";

// A free square for `mover` whose Chebyshev distance to `center` is between `min` and `max` squares, inside the scene, with no
// other token on it and (for an adjacent square) no wall between them; null when there is none.
const SPOT = (center, mover, min, max) => `const g = canvas.scene.grid.size;
  const me = canvas.scene.tokens.get(${JSON.stringify(center)}); const t = canvas.scene.tokens.get(${JSON.stringify(mover)});
  if (!me || !t) return null;
  const w = Math.max(1, Math.ceil(t.width ?? 1)); const mw = Math.max(1, Math.ceil(me.width ?? 1));
  const from = { x: me._source.x, y: me._source.y };
  const rest = canvas.scene.tokens.contents.filter((o) => o.id !== t.id);
  const mid = (p, n) => ({ x: p.x + n * g / 2, y: p.y + n * g / 2 });
  for (let r = ${Number(min)}; r <= ${Number(max)}; r++) {
    for (let dx = -r - w + 1; dx <= r + mw - 1; dx++) for (let dy = -r - w + 1; dy <= r + mw - 1; dy++) {
      const ring = Math.max(dx < 0 ? -dx - w + 1 : dx - mw + 1, dy < 0 ? -dy - w + 1 : dy - mw + 1);
      if (ring !== r) continue;
      const c = { x: from.x + dx * g, y: from.y + dy * g };
      if (c.x < 0 || c.y < 0 || c.x + w * g > canvas.dimensions.width || c.y + w * g > canvas.dimensions.height) continue;
      if (rest.some((o) => o._source.x < c.x + w * g && c.x < o._source.x + (o.width ?? 1) * g
        && o._source.y < c.y + w * g && c.y < o._source.y + (o.height ?? 1) * g)) continue;
      if (r === 1 && ["move", "sight"].some((type) => CONFIG.Canvas.polygonBackends[type]
        .testCollision(mid(from, mw), mid(c, w), { type, mode: "any" }))) continue;
      return c;
    }
  }
  return null;`;

// covers: a wolf near the houndmaster carries one copy of his aura while a humanoid foe as near carries none; the wolf's bite
// adds a d10 of its own type from the aura; the wolf starting its turn in the aura gains 2d12 temporary hit points; the
// houndmaster incapacitated, the copy leaves the wolf. Without the rule no copy, no bonus die and no temporary hit points come.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const cast = await h.cast({ loksey: CREATURE }, { near: "Lanceur", disposition: 1 });
  const loksey = cast?.loksey ?? null;
  const wolf = loksey ? (await h.cast({ wolf: BEAST }, { near: "Cible", disposition: 1 }))?.wolf ?? null : null;
  const foe = wolf ? await h.target(FOE) : null;
  if (!loksey || !wolf || !foe) { h.expect(false, "the creatures could not be placed"); return; }
  const at = await ctx.position(loksey);

  // The wolf two or three squares from the houndmaster (well inside 30 feet), the foe touching the wolf (inside 30 feet too).
  const wSpot = await h.script(SPOT(loksey.id, wolf.id, 2, 3));
  if (!wSpot) { h.expect(false, "no free square near the houndmaster"); return; }
  await ctx.call("move-token", { tokenId: wolf.id, x: wSpot.x, y: wSpot.y, elevation: at.elevation ?? 0 });
  await h.pause(800);
  const fSpot = await h.script(SPOT(wolf.id, foe.id, 1, 1));
  if (!fSpot) { h.expect(false, "no free square beside the wolf"); return; }
  await ctx.call("move-token", { tokenId: foe.id, x: fSpot.x, y: fSpot.y, elevation: at.elevation ?? 0 });
  await h.setHp(foe, 100);
  // The foe's AC at 1 for the run, so that the bite hits and rolls damage.
  const ac = await h.script(`const a = ${h.actorOf(foe)}; if (!a) return null;
    const before = { calc: a.system.attributes.ac.calc, flat: a.system.attributes.ac.flat ?? null };
    await a.update({ "system.attributes.ac.calc": "flat", "system.attributes.ac.flat": 1 }); return before;`);
  if (ac) {
    ctx.restore(() => h.script(`const a = ${h.actorOf(foe)}; if (a) await a.update({ "system.attributes.ac.calc": ${JSON.stringify(ac.calc)},
      "system.attributes.ac.flat": ${JSON.stringify(ac.flat)} }); return true;`));
  }
  // The wolf's temporary hit points at 0, put back at the end.
  const temp = () => h.script(`return Number(${h.actorOf(wolf)}?.system.attributes.hp.temp ?? 0);`);
  const setTemp = (n) => h.script(`await ${h.actorOf(wolf)}?.update({ "system.attributes.hp.temp": ${Number(n)} }); return true;`);
  await setTemp(0);
  ctx.restore(() => setTemp(0));
  await h.pause(1000);

  // A combat with the houndmaster first, then the wolf: auras are held whatever the world's "in combat only" setting.
  if (!(await h.combat(loksey, wolf))) return;
  const copies = async (t) => (await h.effectsFrom(t, ITEM)).filter((e) => !e.disabled).length;
  const marked = await h.until(async () => (await copies(wolf)) === 1, 16);
  h.log(`aura copies: wolf ${await copies(wolf)}, foe ${await copies(foe)}`);
  h.expect(marked, "check 1: the wolf near the houndmaster carries one copy of his aura");
  h.expect((await copies(foe)) === 0, "check 2: the humanoid foe, as near, carries no copy (Beasts only)");

  // The wolf bites the foe (at most four bites, until one rolls damage): the damage roll carries the aura's d10.
  const wolfActor = await ctx.call("get-actor", { actorId: wolf.actorId });
  const bite = (wolfActor?.items ?? []).find((i) => (i.type === "weapon")
    && Object.values(i.system?.activities ?? {}).some((a) => a.type === "attack"));
  if (!bite) { h.expect(false, "the wolf has no weapon attack"); return; }
  let damage = null;
  for (let i = 0; i < 4 && !damage; i++) {
    await h.setHp(foe, 100);
    const since = await ctx.lastMessageId();
    const used = await ctx.use({ tokenId: wolf.id, itemId: bite._id, activityType: "attack", targetTokenIds: [foe.id], consume: false });
    if (used?.usageMessageId) await ctx.settle(used.usageMessageId, { timeoutMs: 45000 }).catch(() => null);
    await h.pause(2500);
    damage = (await ctx.messagesSince(since)).find((m) => m.type === "damage") ?? null;
    h.log(`bite ${i + 1}: ${damage ? (damage.rolls ?? []).map((r) => r.formula).join(" + ") : "no damage roll"}`);
  }
  const ours = damage ? ((damage.flags?.[MODULE_ID] ?? damage.flags)?.bonuses ?? []).filter((b) => /Aura of Loyalty/i.test(b.name ?? "")) : [];
  const part = ours[0] ?? null;
  h.log(`the bonus part: ${JSON.stringify(part ? { formula: part.formula, damageType: part.damageType } : null)}`);
  h.expect(!!part && /^1d10$/.test(String(part.formula).replace(/\s/g, "")) && typeof part.damageType === "string" && !!part.damageType,
    "check 3: the wolf's bite inside the aura rolls an extra 1d10 of a damage type");

  // The wolf's own turn starts inside the aura: it gains the item's 2d12 temporary hit points.
  await setTemp(0);
  if (!(await h.nextTurn())) return;
  await h.until(async () => (await temp()) > 0, 16);
  const gained = await temp();
  h.log(`wolf's temporary hit points at the start of its turn: ${gained}`);
  h.expect(gained >= 2 && gained <= 24, `check 4: starting its turn in the aura, the wolf gains 2d12 temporary hit points (${gained})`);

  // The houndmaster incapacitated: the aura is off, the copy leaves the wolf.
  await h.status(loksey, "incapacitated");
  const gone = await h.until(async () => (await copies(wolf)) === 0, 16);
  h.log(`aura copies on the wolf with the houndmaster incapacitated: ${await copies(wolf)}`);
  h.expect(gone, "check 5: with the houndmaster incapacitated the wolf no longer carries the aura");
});
