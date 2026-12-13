// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import(
  "./rhw-monster-strigoi-bonus-protective-swarm.json", { with: { type: "json" } })).default;
// The monster is placed from its actor (Compendium.dnd-ravenloft-horrors-within.actors.Actor.rhwStrigoi000000); the bonus action
// is its own embedded item (Compendium.dnd-ravenloft-horrors-within.actors.Actor.rhwStrigoi000000.Item.yFf6sf5BtD1RlIxV).
const CREATURE = "Compendium.dnd-ravenloft-horrors-within.actors.Actor.rhwStrigoi000000";
const ITEM = "yFf6sf5BtD1RlIxV";
const SAVE = "5RjKNUuZHTVrB7pV";
const OTHER = "mmBanditCaptain0";
const J = (x) => JSON.stringify(x);

// Empty squares touching a token (within 5 ft of it), with no token on them and no wall in between.
const FREE = (id) => `const g = canvas.scene.grid.size; const t = canvas.scene.tokens.get(${J(id)});
  const at = { x: t._source.x, y: t._source.y }; const w = t.width ?? 1; const R = canvas.dimensions.sceneRect;
  const centre = (p) => ({ x: p.x + g / 2, y: p.y + g / 2 });
  const out = [];
  for (const [dx, dy] of [[w, 0], [-1, 0], [0, w], [0, -1], [w, w], [-1, -1], [w, -1], [-1, w]]) {
    const c = { x: at.x + dx * g, y: at.y + dy * g };
    if (c.x < R.x || c.y < R.y || c.x + g > R.x + R.width || c.y + g > R.y + R.height) continue;
    if (canvas.scene.tokens.contents.some((o) => o._source.x < c.x + g && c.x < o._source.x + (o.width ?? 1) * g
      && o._source.y < c.y + g && c.y < o._source.y + (o.height ?? 1) * g)) continue;
    if (["move", "sight"].some((type) => CONFIG.Canvas.polygonBackends[type]
      .testCollision(centre(at), centre(c), { type, mode: "any" }))) continue;
    out.push(c);
  }
  return out;`;
// Spots for a token where every other token is at least four squares (20 ft) away, nearest first: its 10-ft cloud then
// covers nobody at the use.
const ISOLATED = (id) => `const g = canvas.scene.grid.size; const me = canvas.scene.tokens.get(${J(id)});
  const w = me.width ?? 1; const h = me.height ?? 1; const R = canvas.dimensions.sceneRect;
  const others = canvas.scene.tokens.contents.filter((o) => o.id !== me.id);
  const out = [];
  for (let y = R.y; y + h * g <= R.y + R.height; y += g) for (let x = R.x; x + w * g <= R.x + R.width; x += g) {
    const far = others.every((o) => {
      const ox = o._source.x, oy = o._source.y, ow = (o.width ?? 1) * g, oh = (o.height ?? 1) * g;
      const gx = Math.max(ox - (x + w * g), x - (ox + ow), 0) / g, gy = Math.max(oy - (y + h * g), y - (oy + oh), 0) / g;
      return Math.max(gx, gy) >= 4;
    });
    if (far) out.push({ x, y, d: Math.hypot(x - me._source.x, y - me._source.y) });
  }
  return out.sort((a, b) => a.d - b.d).slice(0, 8).map(({ x, y }) => ({ x, y }));`;
// The item's lasting regions on the scene.
const REGIONS = `return canvas.scene.regions.filter((r) => String(r.getFlag("dnd5e", "item") ?? "").endsWith(".Item." + ${J(ITEM)}))
  .map((r) => ({ id: r.id, lasting: !!r.getFlag("dnd5e-combat", "area")?.usage }));`;

// covers: the cloud stays on the strigoi; walking in replays the save once on that turn, the cloud carried onto a creature
// replays it, and ending a turn inside replays it again on a later turn.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const cast = await h.cast({ creature: CREATURE }, { near: "Lanceur", disposition: -1 });
  const strigoi = cast?.creature;
  const victim = strigoi ? await h.target(OTHER) : null;
  if (!strigoi || !victim) { h.expect(false, "the creatures could not be placed"); return; }
  await h.pause(1000);
  await h.setHp(victim, 100);

  // Moves a token to the first of these spots it really reaches.
  const moveTo = async (token, spots) => {
    for (const to of spots ?? []) {
      await ctx.call("move-token", { tokenId: token.id, x: to.x, y: to.y, elevation: 0 }).catch(() => null);
      await h.pause(1500);
      const at = await ctx.position(token);
      if (at.x === to.x && at.y === to.y) return to;
    }
    return null;
  };
  const home = await ctx.position(victim);
  ctx.restore(() => ctx.call("move-token", { tokenId: victim.id, x: home.x, y: home.y, elevation: 0 }).catch(() => {}));
  // The poison and other effects the replays leave on the victim, and the cloud's region, taken away at the end.
  ctx.restore(async () => {
    const ids = (await h.script(`const a = ${h.actorOf(victim)};
      return (a?.effects?.contents ?? []).filter((e) => String(e.origin ?? "").includes(${J(`Item.${ITEM}`)})).map((e) => e.id);`)
      .catch(() => null)) ?? [];
    if (ids.length) await h.script(`await ${h.actorOf(victim)}?.deleteEmbeddedDocuments("ActiveEffect", ${J(ids)}); return true;`).catch(() => null);
    const regions = ((await h.script(REGIONS).catch(() => null)) ?? []).map((r) => r.id);
    if (regions.length) await h.script(`await canvas.scene.deleteEmbeddedDocuments("Region", ${J(regions)}); return true;`).catch(() => null);
  });

  // The strigoi stands apart, nobody within 20 ft, so the cloud covers nobody when it appears.
  const apart = await moveTo(strigoi, await h.script(ISOLATED(strigoi.id)));
  if (!apart) { h.expect(false, "check 1: no spot apart from every other token for the strigoi"); return; }

  // The strigoi acts first, then the victim.
  if (!(await h.combat(strigoi, victim))) return;
  await h.pause(800);

  // 1. The strigoi's turn: the swarm (its recharge not spent) is used as a click would use it, through the engine's own test
  // tool (`api.mcp.use`): unlike the connector's use, it leaves the placement on, and the engine lays the emanation on the user
  // by itself, attached to its token.
  const clicked = await h.script(`const r = await game.modules.get("dnd5e-combat").api.mcp.use({ tokenId: ${J(strigoi.id)},
    itemId: ${J(ITEM)}, activityId: ${J(SAVE)}, consume: false });
    return { usageMessageId: r?.messageId ?? null };`);
  const used = { usageMessageId: clicked?.usageMessageId ?? null };
  if (!used.usageMessageId) throw new Error(`the use of activity ${SAVE} gave no usage message`);
  let zone = null;
  await h.until(async () => (zone = ((await h.script(REGIONS)) ?? []).find((r) => r.lasting) ?? null) !== null, 24);
  h.log(`pose: ${J(zone)}, regions of the item: ${J(await h.script(REGIONS))}`);
  h.expect(!!zone, "check 1: the swarm stays on the strigoi as a lasting zone");
  if (!zone) return;

  // The zone's replays on the victim, by moment.
  const since = used.usageMessageId;
  const seen = new Set();
  const tickOf = (m) => m?.flags?.["dnd5e-combat"]?.areaTick ?? m?.flags?.areaTick ?? null;
  const replay = async (event, tries = 16) => {
    for (let k = 0; k < tries; k++) {
      await h.pause(500);
      const found = (await ctx.messagesSince(since)).find((m) => m.type === "usage" && !seen.has(m.id)
        && tickOf(m)?.event === event && String(tickOf(m)?.token ?? "").endsWith(`.Token.${victim.id}`));
      if (found) { seen.add(found.id); return found; }
    }
    return null;
  };
  const activityOf = (id) => h.script(`return game.messages.get(${J(id)})?.getAssociatedActivity?.()?.id ?? null;`);
  const settle = (m) => (m ? ctx.settle(m.id).catch(() => null) : null);

  // 2. The victim's turn: it steps beside the strigoi, into the cloud, and makes the item's save.
  if (!(await h.nextTurn())) return;
  const inside = await moveTo(victim, await h.script(FREE(strigoi.id)));
  const entered = inside ? await replay("enter") : null;
  const enteredActivity = entered ? await activityOf(entered.id) : null;
  await settle(entered);
  h.log(`enter: ${inside ? "beside the strigoi" : "no free square"}, ${entered ? `replay ${entered.id}, activity ${enteredActivity}` : "no replay"}`);
  h.expect(!!entered && enteredActivity === SAVE, "check 2: a creature walking into the cloud makes the item's save");

  // 3. Out and back in on the same turn: no second save.
  await moveTo(victim, [home]);
  await moveTo(victim, inside ? [inside] : []);
  const again = inside ? await replay("enter", 8) : null;
  h.log(`second entry on the same turn: ${again ? `replay ${again.id}` : "no replay"}`);
  h.expect(!!inside && !again, "check 3: the save is made only once on that turn");
  await settle(again);
  // The victim ends this turn away from the cloud.
  const out = await moveTo(victim, [home]);

  // 4. The strigoi's next turn: it steps beside the victim, its cloud coming onto it.
  if (!(await h.nextTurn())) return;
  await h.setHp(victim, 100);
  const near = out ? await moveTo(strigoi, await h.script(FREE(victim.id))) : null;
  const carried = near ? await replay("enter") : null;
  await settle(carried);
  h.log(`cloud carried: ${near ? "strigoi beside the victim" : "no free square"}, ${carried ? `replay ${carried.id}` : "no replay"}`);
  h.expect(!!carried, "check 4: the cloud moving onto a creature makes it save");

  // 5. The victim's next turn, spent inside the cloud: at its end the save comes again.
  if (!(await h.nextTurn())) return;
  if (!(await h.nextTurn())) return;
  const ended = await replay("turnEnd");
  const endedActivity = ended ? await activityOf(ended.id) : null;
  await settle(ended);
  h.log(`turn end: ${ended ? `replay ${ended.id}, activity ${endedActivity}` : "no replay"}`);
  h.expect(!!ended && endedActivity === SAVE, "check 5: a creature ending its turn in the cloud makes the save again");
});
