// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./tce-monster-wildfire-spirit-action-fiery-teleportation.json", { with: { type: "json" } })).default;
// The monster placed from its compendium actor; the action is its own embedded item
// (Compendium.dnd-tashas-cauldron.tcoe-actors.Actor.tcoeWildfireSpir.Item.7YJU0jxReRQ14Y2y).
const CREATURE = ["Compendium.dnd-tashas-cauldron.tcoe-actors.Actor.tcoeWildfireSpir", "tcoeWildfireSpir"];
const ITEM = "7YJU0jxReRQ14Y2y";
const ACTIVITY = "dnd5eactivity000";
const FOE = "mmBanditCaptain0";
const TRIES = 20;
const MODULE_ID = "dnd5e-combat";
// Every token of the scene (position and hit points), the scene rectangle and the grid size.
const SNAPSHOT = `const s = canvas.scene; const r = s.dimensions.sceneRect;
  return { grid: s.grid.size, units: s.grid.units, distance: s.grid.distance,
    rect: { x: r.x, y: r.y, width: r.width, height: r.height },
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

// covers: the burst is laid fixed on the spirit's square and hits an adjacent foe but not the spirit, a passed save
// takes no damage, and the spirit teleports to a free square 15 feet away but not 25 feet away.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const cast = await h.cast({ spirit: CREATURE }, { near: "Lanceur", disposition: 1 });
  const spirit = cast?.spirit ?? null;
  const foe = spirit ? await h.target(FOE) : null;
  if (!spirit || !foe) { h.expect(false, "the creatures could not be placed"); return; }
  await h.pause(1000);
  const before = await h.script(SNAPSHOT);
  ctx.restore(() => h.script(RESTORE(before.tokens), 20000).catch(() => null));
  // The destination is given by the play (engine "teleport"), not by the interactive planning.
  const planning = await ctx.call("get-setting", { namespace: MODULE_ID, key: "teleportPlanning" })
    .then((r) => r?.value ?? r).catch(() => true);
  await ctx.call("set-setting", { namespace: MODULE_ID, key: "teleportPlanning", value: false });
  ctx.restore(() => ctx.call("set-setting", { namespace: MODULE_ID, key: "teleportPlanning", value: planning !== false })
    .catch(() => {}));
  const regions = [];
  ctx.restore(async () => {
    for (const id of regions.splice(0)) await ctx.call("delete-scene-object", { type: "Region", objectId: id }).catch(() => {});
  });

  const grid = before.grid;
  // The spirit is placed where the cast finds room, which can be the scene's edge beside another token: it is first moved to a
  // square with eleven free squares around it on its row (five each side), so the foe and both landings fit.
  {
    const at = await ctx.position(spirit);
    const taken = (x, y) => before.tokens.some((t) => t.id !== spirit.id && t.id !== foe.id
      && Math.abs(t.x - x) < grid * (t.width ?? 1) && Math.abs(t.y - y) < grid * (t.height ?? 1));
    let spot = null;
    for (let row = 0; !spot && row * grid < before.rect.height - grid; row++) {
      const y = before.rect.y + row * grid;
      for (let col = 5; !spot && (col + 6) * grid <= before.rect.width; col++) {
        const x = before.rect.x + col * grid;
        let ok = true;
        for (let d = -5; ok && d <= 5; d++) ok = !taken(x + d * grid, y);
        if (ok) spot = { x, y };
      }
    }
    if (!spot) { h.expect(false, "no row of eleven free squares on the scene"); return; }
    if (spot.x !== at.x || spot.y !== at.y) {
      await ctx.call("move-token", { tokenId: spirit.id, x: spot.x, y: spot.y, elevation: at.elevation ?? 0 });
      await h.pause(1200);
    }
  }
  const p = await ctx.position(spirit);
  const free = (dx) => {
    const x = p.x + dx * grid;
    return x >= before.rect.x && x + grid <= before.rect.x + before.rect.width
      && !before.tokens.some((t) => t.id !== spirit.id && t.id !== foe.id && Math.abs(t.x - x) < grid && Math.abs(t.y - p.y) < grid);
  };
  // The foe on a free square right beside the spirit; the landing squares on the other side (or the same one if needed).
  const side = [1, -1].find(free);
  const squares = (k) => Math.round(k / (before.distance || 5));
  const near = side === undefined ? undefined : [-side, side].map((s) => s * squares(15)).find((d) => free(d) && d !== side);
  const far = side === undefined ? undefined : [-side, side].map((s) => s * squares(25)).find(free);
  if (side === undefined || near === undefined || far === undefined || before.units !== "ft") {
    h.log(`spirit at ${p.x},${p.y}; grid ${grid}; rect ${JSON.stringify(before.rect)}; units ${before.units}; distance ${before.distance}; side ${side}, near ${near}, far ${far}; others ${JSON.stringify(before.tokens.filter((t) => Math.abs(t.y - p.y) < grid).map((t) => [t.id === spirit.id ? "spirit" : t.id === foe.id ? "foe" : "other", t.x]))}`);
    h.expect(false, "no free squares on the spirit's row for the play"); return;
  }
  const beside = { x: p.x + side * grid, y: p.y };
  await h.combat(spirit, foe);
  await h.pause(800);

  // The action used until the foe passes its save; each use lays its burst.
  let area = null;
  let first = null;
  let saved = null;
  for (let i = 1; i <= TRIES && !saved; i++) {
    await ctx.call("move-token", { tokenId: foe.id, x: beside.x, y: beside.y, elevation: 0 });
    await ctx.call("move-token", { tokenId: spirit.id, x: p.x, y: p.y, elevation: 0 });
    await h.setHp(foe, 100);
    await h.pause(800);
    const used = await ctx.engine("use", { tokenId: spirit.id, itemId: ITEM, activityId: ACTIVITY });
    regions.push(...(used?.regions ?? []).map((r) => r.id));
    area ??= used?.regions?.[0] ?? null;
    const res = used?.messageId ? await ctx.settle(used.messageId, { timeoutMs: 45000 }).catch(() => null) : null;
    const mine = (res?.targets ?? []).find((x) => typeof x?.token === "string" && x.token.endsWith(`.Token.${foe.id}`)) ?? null;
    const self = (res?.targets ?? []).some((x) => typeof x?.token === "string" && x.token.endsWith(`.Token.${spirit.id}`));
    await h.pause(1500);
    const hp = await h.hp(foe);
    h.log(`try ${i}: area ${used?.regions?.length ?? 0}, foe save ${mine?.save?.success ?? "none"}, spirit caught ${self}, foe hp ${hp}`);
    if (i === 1) {
      first = { mine: !!mine, self };
      h.expect(!!area && !area.attachedTo, "check 1: the burst is laid on the spirit's square and stays there, not attached");
      h.expect(first.mine && !first.self, "check 2: the burst catches the foe beside the spirit, not the spirit itself");
      if (!area || !mine) return;
    }
    if (!mine) break;
    if (mine.save?.success === true) saved = { hp };
  }
  if (!saved) { h.expect(false, "check 3: no passed save came in the tries"); return; }
  h.expect(saved.hp === 100, "check 3: a foe that passes the save takes no fire damage");

  // The same action carries the spirit: 15 feet is within reach, 25 feet is not.
  await ctx.call("move-token", { tokenId: spirit.id, x: p.x, y: p.y, elevation: 0 });
  await h.pause(800);
  const out = await ctx.engine("teleport", { tokenId: spirit.id, itemId: ITEM, x: p.x + near * grid, y: p.y })
    .catch((err) => ({ error: err.message }));
  await h.pause(1500);
  const landed = await ctx.position(spirit);
  h.log(`teleport 15 ft: ${JSON.stringify(out).slice(0, 160)} — now at ${landed.x},${landed.y}`);
  h.expect(!out?.error && out?.accepted === true && landed.x === p.x + near * grid && landed.y === p.y,
    "check 4: the spirit teleports to a free square 15 feet away");
  await ctx.call("move-token", { tokenId: spirit.id, x: p.x, y: p.y, elevation: 0 });
  await h.pause(800);
  const tooFar = await ctx.engine("teleport", { tokenId: spirit.id, itemId: ITEM, x: p.x + far * grid, y: p.y })
    .catch((err) => ({ error: err.message }));
  await h.pause(1000);
  const stayed = await ctx.position(spirit);
  h.log(`teleport 25 ft: ${JSON.stringify(tooFar).slice(0, 160)} — now at ${stayed.x},${stayed.y}`);
  h.expect(!tooFar?.error && tooFar?.accepted === false && stayed.x === p.x, "check 5: a square 25 feet away is beyond its reach");
});
