// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./wow-spell-blistering-scales.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.dnd-world-warcraft.spells.Item.wowsplBlisteScal";
const CAST = "8kBtDVnDnyQmcDX8";
const SCALES = "wlql2Mgtg11yXIUe";
const FOE = "mmBandit00000000";
const J = (x) => JSON.stringify(x);
// A page script: a free square beside a token, clear of other tokens, walls and sight blockers, or null.
const BESIDE = (id, me) => `const g = canvas.scene.grid.size; const t = canvas.scene.tokens.get(${J(id)});
  const at = { x: t._source.x, y: t._source.y };
  const rest = canvas.scene.tokens.contents.filter((o) => o.id !== ${J(me)} && o.id !== t.id);
  const centre = (p) => ({ x: p.x + g / 2, y: p.y + g / 2 });
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) {
    const c = { x: at.x + dx * g, y: at.y + dy * g };
    if (rest.some((o) => o._source.x < c.x + g && c.x < o._source.x + (o.width ?? 1) * g
      && o._source.y < c.y + g && c.y < o._source.y + (o.height ?? 1) * g)) continue;
    if (["move", "sight"].some((type) => CONFIG.Canvas.polygonBackends[type]
      .testCollision(centre(at), centre(c), { type, mode: "any" }))) continue;
    return c;
  }
  return null;`;

// covers: with the scales on the caster, a foe that hits it with a melee weapon attack takes the item's 1d8 fire damage back.
//
// The cast is a self utility: dnd5e may leave its effect to the card's apply button, so when the engine has not put the
// scales on the caster within a few seconds, the play places them as that button does (placeItemEffect).
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const caster = await h.caster();
  const foe = await h.target(FOE);
  if (!caster || !foe) { h.expect(false, "the creatures could not be placed"); return; }
  const itemId = await h.give(caster, ITEM, { spell: true });
  await h.pause(1000);
  const home = await ctx.position(foe);
  ctx.restore(async () => {
    await ctx.call("move-token", { tokenId: foe.id, x: home.x, y: home.y, elevation: home.elevation ?? 0 }).catch(() => {});
  });
  const OWN = `const a = ${h.actorOf(caster)};
    return (a?.effects?.contents ?? []).filter((e) => String(e.origin ?? "").includes(${J(`Item.${itemId}`)})).map((e) => e.id);`;
  ctx.restore(async () => {
    const ids = (await h.script(OWN).catch(() => null)) ?? [];
    if (ids.length) await h.script(`await ${h.actorOf(caster)}?.deleteEmbeddedDocuments("ActiveEffect", ${J(ids)}); return true;`).catch(() => null);
  });
  // The scales on the caster: a copy of the item's effect (its id kept, or its source recorded), enabled.
  const SCALED = `const a = ${h.actorOf(caster)};
    return (a?.effects?.contents ?? []).some((e) => !e.disabled && (e.id === ${J(SCALES)}
      || [e._stats?.duplicateSource, e._stats?.compendiumSource].some((u) => typeof u === "string" && u.endsWith(".ActiveEffect." + ${J(SCALES)}))));`;

  // The foe's melee weapon and its attack activity.
  const blade = await h.script(`const actor = canvas.scene.tokens.get(${J(foe.id)})?.actor;
    for (const i of actor?.items ?? []) {
      if (i.type !== "weapon") continue;
      const a = i.system.activities.find((x) => (x.type === "attack") && (x.attack?.type?.value === "melee"));
      if (a) return { id: i.id, activity: a.id };
    }
    return null;`);
  if (!blade) { h.expect(false, `the ${FOE} has no melee weapon attack: nothing could be checked`); return; }
  const spot = await h.script(BESIDE(caster.id, foe.id));
  if (!spot) { h.expect(false, "no free square beside the caster for the foe"); return; }
  await ctx.call("move-token", { tokenId: foe.id, x: spot.x, y: spot.y, elevation: 0 });
  await h.pause(1200);

  // 1. The cast: the scales on the caster.
  const used = await ctx.use({ tokenId: caster.id, itemId, activityId: CAST, targetTokenIds: [], consume: false });
  if (used?.used === false || !used?.usageMessageId) {
    throw new Error(`the use of activity ${CAST} was refused (${used?.reason ?? used?.error ?? "no usage message"})`);
  }
  await ctx.settle(used.usageMessageId).catch(() => null);
  let by = "engine";
  if (!(await h.until(async () => (await h.script(SCALED)) === true, 12))) {
    by = "apply button (placeItemEffect)";
    const put = await ctx.engine("placeItemEffect", { tokenId: caster.id, casterId: caster.id, itemId, effectId: SCALES })
      .catch((err) => ({ error: String(err?.message ?? err) }));
    h.log(`scales placed by the engine's test call: ${J(put)}`);
    await h.until(async () => (await h.script(SCALED)) === true, 10);
  }
  const scaled = (await h.script(SCALED)) === true;
  h.log(`scales on the caster: ${scaled} (by ${by})`);
  h.expect(scaled, "check 1: the cast puts the scales on the caster");
  if (!scaled) return;

  // 2. The foe, at full hit points, strikes the caster with its melee weapon until it hits.
  const maxOf = (token) => h.script(`return ${h.actorOf(token)}.system.attributes.hp.max;`);
  await h.setHp(foe, await maxOf(foe));
  const before = await h.hp(foe);
  const known = new Set((await h.script("return game.messages.contents.map((m) => m.id);")) ?? []);
  const hit = await h.useUntil("hit", { caster: foe, itemId: blade.id, activityId: blade.activity, targets: [caster] }, caster);
  if (!hit) return;
  await h.pause(2500);
  const ripostes = (await h.script(`const known = new Set(${J([...known])});
    return game.messages.contents.filter((m) => !known.has(m.id)
      && String(m.flags?.["dnd5e-combat"]?.retaliation?.attacker ?? "").endsWith(".Token." + ${J(foe.id)}))
      .map((m) => ({ id: m.id, types: (m.rolls ?? []).map((r) => r.options?.type ?? null), total: (m.rolls ?? []).reduce((t, r) => t + r.total, 0) }));`)) ?? [];
  const after = await h.hp(foe);
  const lost = before - after;
  h.log(`foe hp ${before} -> ${after}; ripostes ${J(ripostes)}`);
  h.expect(ripostes.length === 1 && ripostes[0].types.length > 0 && ripostes[0].types.every((t) => t === "fire"),
    "check 2: the melee hit on the scaled caster rolls one fire riposte against the attacker");
  h.expect(lost >= 1 && lost <= 8, "check 3: the attacker loses between 1 and 8 hit points for hitting the caster");
});
