// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./xphb-feature-sorcerer-aberrant-18-warping-implosion.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.dnd-players-handbook.classes.Item.phbscrWarpingImp";
const IMPLODE = "vzZYiRx2QTrcZ2gY";
const FOE = "mmBanditCaptain0";
const TRIES = 20;
const MODULE_ID = "dnd5e-combat";
// Every token of the scene (position and hit points), the scene rectangle and the grid size.
const SNAPSHOT = `const s = canvas.scene; const r = s.dimensions.sceneRect;
  return { grid: s.grid.size, rect: { x: r.x, y: r.y, width: r.width, height: r.height },
    tokens: s.tokens.contents.map((t) => ({ id: t.id, x: t._source.x, y: t._source.y,
      hp: t.actor?.system?.attributes?.hp?.value ?? null })) };`;
const RESTORE = (tokens) => `const s = canvas.scene;
  for (const k of ${JSON.stringify(tokens)}) {
    const t = s.tokens.get(k.id); if (!t) continue;
    if (t._source.x !== k.x || t._source.y !== k.y) await t.update({ x: k.x, y: k.y }, { animate: false });
    if (k.hp !== null && t.actor && t.actor.system?.attributes?.hp?.value !== k.hp)
      await t.actor.update({ "system.attributes.hp.value": k.hp });
  }
  return true;`;
const IMPLODE_COST = (actor, itemId) => `const a = ${actor}.items.get(${JSON.stringify(itemId)})?.system.activities.get(${JSON.stringify(IMPLODE)});
  return (a?.consumption?.targets ?? []).map((t) => t.type);`;

// covers: the implosion lays a fixed area on the sorcerer's space, a foe failing its save is drawn toward that space,
// and the same use is recognised as a 120-foot self teleport.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const caster = await h.caster();
  const foe = await h.target(FOE);
  if (!caster || !foe) { h.expect(false, "the creatures could not be placed"); return; }
  const before = await h.script(SNAPSHOT);
  ctx.restore(() => h.script(RESTORE(before.tokens), 20000).catch(() => null));
  const planning = await ctx.call("get-setting", { namespace: MODULE_ID, key: "teleportPlanning" })
    .then((r) => r?.value ?? r).catch(() => true);
  await ctx.call("set-setting", { namespace: MODULE_ID, key: "teleportPlanning", value: false });
  ctx.restore(() => ctx.call("set-setting", { namespace: MODULE_ID, key: "teleportPlanning", value: planning !== false })
    .catch(() => {}));
  const regions = [];
  ctx.restore(async () => {
    for (const id of regions.splice(0)) await ctx.call("delete-scene-object", { type: "Region", objectId: id }).catch(() => {});
  });

  const itemId = await h.give(caster, ITEM);
  await h.pause(1000);
  const p = await ctx.position(caster);
  const grid = before.grid;
  const free = (dx) => {
    const x = p.x + dx * grid;
    return x >= before.rect.x && x + grid <= before.rect.x + before.rect.width
      && !before.tokens.some((t) => t.id !== caster.id && t.id !== foe.id && Math.abs(t.x - x) < grid && Math.abs(t.y - p.y) < grid);
  };
  // The foe 15 or 20 feet away on a free row; the jump lands on any free square farther out, on either side.
  const side = [4, -4, 3, -3].find((d) => Array.from({ length: Math.abs(d) }, (_, k) => Math.sign(d) * (k + 1)).every(free));
  const jump = side === undefined ? undefined
    : [5, 6, 7, 8, 9].flatMap((k) => [-Math.sign(side) * k, Math.sign(side) * k]).find(free);
  if (side === undefined || jump === undefined) { h.expect(false, "no free row beside the sorcerer for the play"); return; }
  const start = { x: p.x + side * grid, y: p.y };

  // Check 1: the implosion now spends the feature's use (it spent nothing in the item's data).
  const spends = await h.until(async () => (await h.script(IMPLODE_COST(h.actorOf(caster), itemId)) ?? []).includes("itemUses"), 12);
  h.expect(spends, "check 1: the implosion spends the feature's use");

  // The foe beside the sorcerer (15 or 20 feet), the implosion used until the foe fails its save.
  let area = null;
  let pulled = null;
  for (let i = 1; i <= TRIES && !pulled; i++) {
    await ctx.call("move-token", { tokenId: foe.id, x: start.x, y: start.y, elevation: 0 });
    await h.setHp(foe, 100);
    await h.pause(800);
    const used = await ctx.engine("use", { tokenId: caster.id, itemId, activityId: IMPLODE });
    regions.push(...(used?.regions ?? []).map((r) => r.id));
    area ??= used?.regions?.[0] ?? null;
    const res = used?.messageId ? await ctx.settle(used.messageId, { timeoutMs: 45000 }).catch(() => null) : null;
    const mine = (res?.targets ?? []).find((x) => typeof x?.token === "string" && x.token.endsWith(`.Token.${foe.id}`)) ?? null;
    await h.pause(2500);
    const at = await ctx.position(foe);
    h.log(`try ${i}: area ${used?.regions?.length ?? 0}, save ${mine?.save?.success ?? "none"}, foe at ${at.x},${at.y}`);
    if (i === 1) {
      h.expect(!!area && !area.attachedTo, "check 2: the area is laid on the sorcerer's space and stays there, not attached");
      if (!area) return;
    }
    if (!mine) break;
    if (mine.save?.success === false) pulled = at;
  }
  if (!pulled) { h.expect(false, "check 3: no failed save came, the pull could not be seen"); return; }
  const was = Math.abs(start.x - p.x) / grid;
  const now = Math.max(Math.abs(pulled.x - p.x), Math.abs(pulled.y - p.y)) / grid;
  h.expect(now < was && pulled.y === p.y, `check 3: on a failed save the foe is drawn toward the sorcerer's space (${was} -> ${now} squares)`);

  // Check 4: the same use is a self teleport of the sorcerer.
  const go = { x: p.x + jump * grid, y: p.y };
  const out = await ctx.engine("teleport", { tokenId: caster.id, itemId, ...go }).catch((err) => ({ error: err.message }));
  await h.pause(1500);
  const landed = await ctx.position(caster);
  h.log(`teleport: ${JSON.stringify(out).slice(0, 160)} — now at ${landed.x},${landed.y}`);
  h.expect(!out?.error && out?.accepted === true && landed.x === go.x && landed.y === go.y,
    "check 4: the sorcerer teleports to a free space within reach");
});
