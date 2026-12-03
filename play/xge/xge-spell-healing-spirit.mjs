// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./xge-spell-healing-spirit.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.world.ddb-base-world-ddb-spells.Item.ddbHealinSpiri14";
const CAST = "utilityHealiSpir";
const HEAL = "addOngoinHeal1II";
const FRIEND = "mmBanditCaptain0";
const UNDEAD = "mmZombie00000000";
const FOE = "mmBanditCaptain0";
const LOW = 10;
// An empty square two or three cells from a token, with no token on it and no wall in between.
const FREE = (id) => `const g = canvas.scene.grid.size; const t = canvas.scene.tokens.get(${JSON.stringify(id)});
  const at = { x: t._source.x, y: t._source.y };
  const centre = (p) => ({ x: p.x + g / 2, y: p.y + g / 2 });
  for (const [dx, dy] of [[0, -3], [3, 0], [0, 3], [-3, 0], [0, -2], [2, 0], [0, 2], [-2, 0], [3, -3], [-3, 3]]) {
    const c = { x: at.x + dx * g, y: at.y + dy * g };
    if (canvas.scene.tokens.contents.some((o) => o._source.x < c.x + g && c.x < o._source.x + (o.width ?? 1) * g
      && o._source.y < c.y + g && c.y < o._source.y + (o.height ?? 1) * g)) continue;
    if (["move", "sight"].some((type) => CONFIG.Canvas.polygonBackends[type]
      .testCollision(centre(at), centre(c), { type, mode: "any" }))) continue;
    return c;
  }
  return null;`;
// The heals the spirit should give: one more than the caster's spellcasting modifier, at least two (and, for the log, the
// modifier the cast activity's own roll data carries).
const BUDGET = (actor, itemId) => `const a = ${actor}; const ab = a.system.attributes?.spellcasting;
  const mod = Number(a.system.abilities?.[ab]?.mod ?? 0);
  const act = a.items.get(${JSON.stringify(itemId)})?.system.activities.get(${JSON.stringify(CAST)});
  return { ability: ab ?? null, mod, activityMod: act?.getRollData?.()?.mod ?? null, heals: Math.max(2, 1 + mod) };`;
const ZONE = (regionId) => `const r = canvas.scene.regions.get(${JSON.stringify(regionId)});
  const st = r?.getFlag("dnd5e-combat", "area");
  return r ? { alive: true, lasting: !!st?.usage, fired: Number(st?.fired) || 0 } : { alive: false, lasting: false, fired: null };`;

// covers: the spirit's square heals an ally that walks in or starts its turn there, skips a foe and an undead, and vanishes
// once its budget of heals is spent.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const caster = await h.caster();
  const friends = await h.cast({ friend: FRIEND, undead: UNDEAD }, { near: "Cible", disposition: 1 });
  const foe = await h.target(FOE);
  const { friend, undead } = friends ?? {};
  if (!caster || !friend || !undead || !foe) { h.expect(false, "the creatures could not be placed"); return; }
  const itemId = await h.give(caster, ITEM, { spell: true });
  await h.pause(1000);
  const home = { friend: await ctx.position(friend), undead: await ctx.position(undead), foe: await ctx.position(foe) };
  const move = async (token, at) => {
    await ctx.call("move-token", { tokenId: token.id, x: at.x, y: at.y, elevation: 0 });
    await h.pause(1500);
  };
  ctx.restore(async () => {
    for (const [k, t] of [["friend", friend], ["undead", undead], ["foe", foe]]) {
      await ctx.call("move-token", { tokenId: t.id, x: home[k].x, y: home[k].y, elevation: 0 }).catch(() => {});
    }
  });
  const budget = await h.script(BUDGET(h.actorOf(caster), itemId));
  h.log(`budget: ${JSON.stringify(budget)}`);
  if (!(await h.combat(caster, friend))) return;

  // The spirit is laid on an empty square near the ally.
  const spot = await h.script(FREE(friend.id));
  if (!spot) { h.expect(false, "check 1: no empty square for the spirit"); return; }
  const grid = await ctx.gridSize();
  // The cast activity only lays the square (a utility with nobody under it): the engine opens no resolution for it, so the
  // use is NOT settled (h.use would wait 30 s for a resolution that never comes) — the zone's own state is read instead.
  const used = await ctx.use({ tokenId: caster.id, itemId, activityId: CAST, targetTokenIds: [], consume: false,
    usageConfig: { create: { measuredTemplate: false } },
    area: { shape: "rectangle", x: spot.x, y: spot.y, width: grid, height: grid } });
  if (used?.used === false || !used?.usageMessageId) {
    throw new Error(`the use of activity ${CAST} was refused (${used?.reason ?? used?.error ?? "no usage message"})`);
  }
  const regionId = used.regionId ?? null;
  if (regionId) ctx.restore(() => ctx.call("delete-scene-object", { type: "Region", objectId: regionId }).catch(() => {}));
  const since = used.usageMessageId;
  let zone0 = null;
  if (regionId) await h.until(async () => (zone0 = await h.script(ZONE(regionId)))?.lasting === true, 12);
  h.log(`cast: region ${regionId ?? "none"}, ${JSON.stringify(zone0)}`);
  h.expect(!!regionId && zone0?.alive === true && zone0?.lasting === true, "check 1: the cast leaves the spirit's lasting square");
  if (!regionId) return;

  // The zone's replays, by creature and moment.
  const seen = new Set();
  const tickOf = (m) => m?.flags?.["dnd5e-combat"]?.areaTick ?? m?.flags?.areaTick ?? null;
  const ticks = async () => (await ctx.messagesSince(since)).filter((m) => m.type === "usage"
    && String(tickOf(m)?.region ?? "").endsWith(`.Region.${regionId}`));
  const replayFor = async (token, event, tries = 12) => {
    for (let k = 0; k < tries; k++) {
      await h.pause(500);
      const found = (await ticks()).find((m) => !seen.has(m.id) && tickOf(m)?.event === event
        && String(tickOf(m)?.token ?? "").endsWith(`.Token.${token.id}`));
      if (found) { seen.add(found.id); return found; }
    }
    return null;
  };
  const activityOf = (id) => h.script(`return game.messages.get(${JSON.stringify(id)})?.getAssociatedActivity?.()?.id ?? null;`);
  const healed = async (token, before) => {
    await h.until(async () => (await h.hp(token)) > before, 16);
    const gain = (await h.hp(token)) - before;
    return gain >= 1 && gain <= 6 ? gain : null;
  };

  // The ally walks into the spirit's square.
  await h.setHp(friend, LOW);
  await move(friend, spot);
  const entered = await replayFor(friend, "enter");
  const enteredActivity = entered ? await activityOf(entered.id) : null;
  const gain1 = await healed(friend, LOW);
  h.log(`ally enters: ${entered ? `replay ${entered.id}, activity ${enteredActivity}` : "no replay"}, healed ${gain1 ?? "no"}`);
  h.expect(!!entered && enteredActivity === HEAL && gain1 !== null,
    "check 2: an ally stepping into the spirit's square is healed by the item's heal activity");
  await move(friend, home.friend);

  // A foe walks in: the spirit does nothing to it.
  await h.setHp(foe, LOW);
  await move(foe, spot);
  const foeTick = await replayFor(foe, "enter", 8);
  const foeHp = await h.hp(foe);
  h.log(`foe enters: ${foeTick ? `replay ${foeTick.id}` : "no replay"}, hit points ${foeHp}`);
  h.expect(!foeTick && foeHp === LOW, "check 3: a foe stepping into the square is neither healed nor replayed against");
  await move(foe, home.foe);

  // An allied undead walks in: it is not healed.
  const alive = (await h.script(ZONE(regionId)))?.alive === true;
  await h.setHp(undead, 5);
  await move(undead, spot);
  await replayFor(undead, "enter", 8);
  await h.pause(2000);
  const undeadHp = await h.hp(undead);
  h.log(`undead enters (zone there: ${alive}): hit points ${undeadHp}`);
  h.expect(alive && undeadHp === 5, "check 4: an undead stepping into the square gets no healing");
  await move(undead, home.undead);

  // The combat is begun before its order is set, so the combatant current now may be the ally, not the caster (the first
  // play assumed the caster and counted turns by parity: the ally's turn start came one turn early, unseen). The current
  // combatant is read instead of guessed.
  const current = async () => {
    const got = await ctx.combat();
    const c = got?.combat ?? got?.combats?.[0] ?? got ?? null;
    return (c?.combatants ?? []).find((x) => x.id === c?.currentCombatantId)?.tokenId ?? null;
  };
  // The caster's turn first (the ally is out of the square, so nothing fires on the way).
  if ((await current()) !== caster.id) await h.nextTurn();
  const turnBefore = await current();
  // The ally stands in the square on the caster's turn (a new turn may heal it on the way in: that is waited for), then
  // starts its own turn there.
  const hpBefore = await h.hp(friend);
  await move(friend, spot);
  const walkedIn = await replayFor(friend, "enter", 8);
  if (walkedIn) await h.until(async () => (await h.hp(friend)) !== hpBefore, 12);
  await h.pause(1000);
  await h.setHp(friend, LOW);
  await h.nextTurn();
  const whose = await current();
  const started = await replayFor(friend, "turnStart");
  const gain2 = await healed(friend, LOW);
  h.log(`turn before: ${turnBefore === caster.id ? "the caster" : turnBefore ?? "nobody"}, walked in: `
    + `${walkedIn ? `replay ${walkedIn.id}` : "no replay"}; turn now: ${whose === friend.id ? "the ally" : whose ?? "nobody"}, `
    + `${started ? `replay ${started.id}` : "no replay"}, healed ${gain2 ?? "no"}`);
  h.expect(whose === friend.id && !!started && gain2 !== null, "check 5: an ally starting its turn in the square is healed");

  // Turns go on, the ally healed each turn (start of its turn, or walking back in on the caster's), until the spirit is gone.
  for (let i = 0; i < 14 && (await h.script(ZONE(regionId)))?.alive; i++) {
    if (!(await h.nextTurn())) break;
    const now = await current();
    await h.setHp(friend, LOW);
    if (now === friend.id) await replayFor(friend, "turnStart");
    else {
      await move(friend, home.friend);
      await move(friend, spot);
      await replayFor(friend, "enter");
    }
    await h.pause(1000);
  }
  const end = await h.script(ZONE(regionId));
  const total = (await ticks()).length;
  h.log(`spirit after the turns: ${JSON.stringify(end)}, ${total} replay(s), ${budget?.heals} expected`);
  h.expect(end?.alive === false && total === budget?.heals,
    "check 6: the spirit vanishes once it has acted one more time than the caster's spellcasting modifier (at least twice)");
});
