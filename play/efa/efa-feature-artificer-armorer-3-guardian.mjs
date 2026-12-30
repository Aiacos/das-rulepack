// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./efa-feature-artificer-armorer-3-guardian.json", { with: { type: "json" } })).default;
const OPTIONS = "Compendium.dnd-forge-artificer.options.Item";
const CLASS = `${OPTIONS}.efaArtificer0000`;
const PULSE = `${OPTIONS}.efaThunderPulse0`;
const ATTACK = "KSeiG9HFCLqJvM3N";   // the attack of artificer levels 1 to 8
const EFFECT = "HzXl6XoPn0VqbCC7";
const REACTION = "Il86cEdXhP1dNi0e";   // the pull of artificer level 15
const AWAY = 4;
// A page script: a square `AWAY` squares from a token in a straight line, the squares between free of tokens and of walls.
const LANE = (id, me) => `const g = canvas.scene.grid.size; const t = canvas.scene.tokens.get(${JSON.stringify(id)});
  const at = { x: t._source.x, y: t._source.y };
  const rest = canvas.scene.tokens.contents.filter((o) => o.id !== ${JSON.stringify(me)} && o.id !== t.id);
  const centre = (p) => ({ x: p.x + g / 2, y: p.y + g / 2 });
  const taken = (c) => rest.some((o) => o._source.x < c.x + g && c.x < o._source.x + (o.width ?? 1) * g
    && o._source.y < c.y + g && c.y < o._source.y + (o.height ?? 1) * g);
  const r = canvas.dimensions.sceneRect;
  for (const [dx, dy] of [[1, 0], [0, -1], [0, 1], [-1, 0]]) {
    const way = Array.from({ length: ${AWAY} }, (_, k) => ({ x: at.x + dx * g * (k + 1), y: at.y + dy * g * (k + 1) }));
    const end = way.at(-1);
    if (end.x < r.x || end.y < r.y || end.x + g > r.x + r.width || end.y + g > r.y + r.height) continue;
    if (way.some(taken)) continue;
    if (["move", "sight"].some((type) => CONFIG.Canvas.polygonBackends[type].testCollision(centre(at), centre(end), { type, mode: "any" }))) continue;
    return end;
  }
  return null;`;
// Squares between two tokens of one square each (the larger of the two axes).
const APART = (a, b) => `const g = canvas.scene.grid.size; const p = canvas.scene.tokens.get(${JSON.stringify(a)}), q = canvas.scene.tokens.get(${JSON.stringify(b)});
  return (p && q) ? Math.max(Math.abs(p._source.x - q._source.x), Math.abs(p._source.y - q._source.y)) / g : null;`;

export default handWritten(json, async (h) => {
  const { ctx } = h;
  // The player character of the arena wears the armor: nobody stands near it but the creatures of this play.
  const wearer = await ctx.token("Héros");
  const target = await h.target("mmBanditCaptain0", "Héros");
  const cast = await h.cast({ friend: "mmBanditCaptain0" }, { near: "Héros", disposition: -1 });
  const friend = cast?.friend;
  if (!wearer || !target || !friend) { for (let k = 1; k <= 8; k++) h.expect(false, `check ${k}: the creatures could not be placed`); return; }
  // The creature hit stands beside the wearer, the other one beside the creature hit: every melee attack of this play reaches.
  const stood = await h.script(`const g = canvas.grid.size; const doc = (id) => canvas.scene.tokens.get(id);
    const w = doc(${JSON.stringify(wearer.id)}), t = doc(${JSON.stringify(target.id)}), f = doc(${JSON.stringify(friend.id)});
    const taken = (x, y, but) => canvas.scene.tokens.some((o) => !but.includes(o.id) && Math.abs(o.x - x) < g * (o.width ?? 1) && Math.abs(o.y - y) < g * (o.height ?? 1)
      && o.x <= x + g - 1 && o.y <= y + g - 1);
    const around = (o) => [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]].map(([dx, dy]) => ({ x: o.x + dx * g, y: o.y + dy * g }));
    const a = around(w).find((p) => !taken(p.x, p.y, [t.id, f.id]));
    if (!a) return false;
    await t.update({ x: a.x, y: a.y }, { animate: false, teleport: true });
    const b = around(a).find((p) => !(p.x === w.x && p.y === w.y) && !taken(p.x, p.y, [f.id]));
    if (!b) return false;
    await f.update({ x: b.x, y: b.y }, { animate: false, teleport: true });
    return true;`, 20000);
  // Bright light over the whole scene for the run: who sees whom must not decide any roll of this play.
  const was = await h.script("const g = canvas.scene._source.environment.globalLight; return { enabled: g.enabled, bright: g.bright };");
  const light = (enabled, bright) => `await canvas.scene.update({ "environment.globalLight.enabled": ${enabled === true},`
    + ` "environment.globalLight.bright": ${bright === true} }); return true;`;
  ctx.restore(() => h.script(light(was?.enabled, was?.bright)));
  await h.script(light(true, true));
  await h.pause(2000);
  if (!stood) h.log("the creatures could not be moved beside the wearer");
  await ctx.ensureItem(wearer, CLASS, { system: { levels: 3 } });
  const pulseId = await h.give(wearer, PULSE);
  await h.script(`await ${h.actorOf(wearer)}.items.get(${JSON.stringify(pulseId)})?.update({ "system.equipped": true });
    await ${h.actorOf(target)}.update({ "system.attributes.ac.override": 5 }); return true;`);
  await h.pause(1500);
  // The pulse's effect on the creature hit, as the engine matches it: its own id or a copy of it.
  const marked = async () => ((await h.effects(target)) ?? []).filter((e) => !e.disabled && ((e._id ?? e.id) === EFFECT
    || [e._stats?.duplicateSource, e._stats?.compendiumSource].some((u) => typeof u === "string" && u.endsWith(`.ActiveEffect.${EFFECT}`))
    || String(e.origin ?? "").includes(pulseId)));
  // One melee attack roll of the creature hit against a token, rolled without a window and without a chat card: its mode.
  const mode = (victim) => h.script(`const a = ${h.actorOf(target)};
    const act = a.items.contents.flatMap((i) => i.system.activities?.contents ?? [])
      .find((x) => x.type === "attack" && x.attack?.type?.value === "melee");
    if (!act) return null;
    game.user.targets.forEach((t) => t.setTarget(false, { releaseOthers: false }));
    canvas.tokens.get(${JSON.stringify(victim.id)})?.setTarget(true, { releaseOthers: true });
    await new Promise((r) => setTimeout(r, 300));
    const rolls = await act.rollAttack({}, { configure: false }, { create: false });
    game.user.targets.forEach((t) => t.setTarget(false, { releaseOthers: false }));
    const roll = Array.isArray(rolls) ? rolls[0] : rolls;
    return { formula: roll?.formula ?? null, mode: roll?.options?.advantageMode ?? null };`, 20000);

  if (!(await h.combat(wearer, target))) { for (let k = 1; k <= 8; k++) h.expect(false, `check ${k}: no combat`); return; }
  // The other creature joins the fight too: out of combat a creature of the game master sees only what is in front of it.
  await h.script(`const t = canvas.scene.tokens.get(${JSON.stringify(friend.id)});
    if (game.combat && !game.combat.combatants.some((c) => c.tokenId === t.id)) {
      await game.combat.createEmbeddedDocuments("Combatant", [{ tokenId: t.id, sceneId: canvas.scene.id, actorId: t.actorId, initiative: -5 }]);
    }
    return true;`);
  await h.pause(1500);
  // Before the hit: how the creature rolls against each of the two, whatever else weighs on the roll (who sees whom).
  const before = { friend: await mode(friend), wearer: await mode(wearer) };
  // A Disadvantage came on top of what the roll was: it shows, or it cancels an Advantage that was there.
  const added = (was, now) => (was?.mode === 0 && now?.mode === -1) || (was?.mode === 1 && now?.mode === 0);
  const use = { caster: wearer, itemId: pulseId, activityId: ATTACK, targets: [target], consume: false };
  const hit = await h.useUntil("hit", use, target);
  if (!hit) { for (let k = 2; k <= 8; k++) h.expect(false, `check ${k}: (not reached, no hit)`); return; }
  await h.until(async () => (await marked()).length > 0, 12);
  const on = await marked();
  h.log(`after the hit: ${JSON.stringify(on.map((e) => ({ id: e._id ?? e.id, name: e.name })))}`);
  h.expect(on.length > 0, "check 1: the creature hit by the pulse carries its effect");
  const atFriend = await mode(friend);
  const atWearer = await mode(wearer);
  h.log(`its attack rolls: against another ${JSON.stringify(before.friend)} then ${JSON.stringify(atFriend)},`
    + ` against the wearer ${JSON.stringify(before.wearer)} then ${JSON.stringify(atWearer)}`);
  h.expect(added(before.friend, atFriend), "check 2: its attack against another creature takes a Disadvantage it did not have");
  h.expect(Number.isInteger(atWearer?.mode) && atWearer.mode === before.wearer?.mode, "check 3: its attack against the wearer is rolled as before");
  // The wearer's next turn starts: the effect is gone.
  await h.casterTurn(wearer);
  await h.until(async () => (await marked()).length === 0, 12);
  const left = await marked();
  h.expect(left.length === 0, `check 4: gone once the wearer's next turn has started (${left.length} left)`);

  // The level 15 reaction. The other creature stays in the fight, moved more than 30 ft from the wearer: it acts between the
  // creature pulled and the wearer, and its own turn's end offers nothing.
  const actor = h.actorOf(wearer);
  // The wearer of the arena stands in the scene's padding, where the engine lets no creature be moved: for this part it
  // stands inside the scene, and goes back afterwards.
  const home = await h.script(`const t = canvas.scene.tokens.get(${JSON.stringify(wearer.id)}); return { x: t._source.x, y: t._source.y };`);
  const inside = await h.script(`const g = canvas.scene.grid.size; const r = canvas.dimensions.sceneRect;
    const free = (c) => !canvas.scene.tokens.some((o) => o.id !== ${JSON.stringify(wearer.id)} && o._source.x < c.x + g && c.x < o._source.x + (o.width ?? 1) * g
      && o._source.y < c.y + g && c.y < o._source.y + (o.height ?? 1) * g);
    for (let row = 15; row >= 12; row--) for (let col = 2; col <= 4; col++) {
      const c = { x: r.x + col * g, y: r.y + row * g };
      if ([0, 1, 2, 3, 4].every((k) => free({ x: c.x + k * g, y: c.y }))) return c;
    }
    return null;`);
  if (inside) {
    ctx.restore(() => ctx.call("move-token", { tokenId: wearer.id, x: home.x, y: home.y, elevation: 0 }).catch(() => {}));
    await ctx.call("move-token", { tokenId: target.id, x: inside.x + AWAY * (await h.script("return canvas.scene.grid.size;")), y: inside.y, elevation: 0 });
    await ctx.call("move-token", { tokenId: wearer.id, x: inside.x, y: inside.y, elevation: 0 });
    await h.pause(1200);
  }
  const far = await h.script(`const g = canvas.scene.grid.size; const w = canvas.scene.tokens.get(${JSON.stringify(wearer.id)});
    const r = canvas.dimensions.sceneRect;
    for (const [dx, dy] of [[0, -9], [0, 9], [9, 0], [-9, 0], [9, -9], [9, 9]]) {
      const c = { x: w._source.x + dx * g, y: w._source.y + dy * g };
      if (c.x < r.x || c.y < r.y || c.x + g > r.x + r.width || c.y + g > r.y + r.height) continue;
      if (canvas.scene.tokens.some((o) => o._source.x < c.x + g && c.x < o._source.x + (o.width ?? 1) * g && o._source.y < c.y + g && c.y < o._source.y + (o.height ?? 1) * g)) continue;
      return c;
    }
    return null;`);
  if (far) await ctx.call("move-token", { tokenId: friend.id, x: far.x, y: far.y, elevation: 0 });
  const turnOf = () => h.script("return game.combat?.combatant?.tokenId ?? null;");
  const reaction = () => h.script(`const a = ${actor}.items.get(${JSON.stringify(pulseId)})?.system.activities.get(${JSON.stringify(REACTION)});
    return a ? { name: a.name, canUse: a.canUse, spent: Number(a.uses?.spent) || 0 } : null;`);
  const refill = () => h.script(`await ${actor}.items.get(${JSON.stringify(pulseId)})?.update({ "system.activities.${REACTION}.uses.spent": 0 }); return true;`);
  const low = await reaction();
  h.expect(low?.canUse === false, "check 5: below artificer level 15 the item does not offer the reaction");
  await h.script(`await ${actor}.items.find((i) => i.type === "class" && i.system.identifier === "artificer")?.update({ "system.levels": 15 }); return true;`);
  await h.pause(1500);
  const label = (await reaction())?.name ?? null;
  const square = await h.script(LANE(wearer.id, target.id));
  if (!label || !square || !far || !inside) { for (let k = 6; k <= 8; k++) h.expect(false, `check ${k}: ${label ? "no free straight lane from the wearer" : "the reaction could not be read"}`); return; }
  const asked = await ctx.engine("setting", { key: "reactionPrompts", value: "ask" });
  ctx.restore(() => ctx.engine("setting", { key: "reactionPrompts", value: asked?.before ?? "level" }).catch(() => {}));
  // The creature's turn ends 20 ft from the wearer with its next save forced to `face`; the reaction window gets this
  // reaction's button when it offers one, "none" otherwise.
  const round = async (face) => {
    await refill();
    await ctx.call("move-token", { tokenId: target.id, x: square.x, y: square.y, elevation: 0 });
    await h.pause(1200);
    for (let k = 0; k < 3 && (await turnOf()) !== target.id; k++) await h.nextTurn();
    if ((await turnOf()) !== target.id) return { error: "the creature's turn never came" };
    const before = { spent: (await reaction())?.spent, apart: await h.script(APART(wearer.id, target.id)) };
    const mark = (await ctx.engineLog()).length;
    await ctx.engine("rigD20", { face, count: 1 });
    const going = h.nextTurn().catch((e) => ({ error: e.message }));
    const answers = [];
    let quiet = 0;
    for (const stop = Date.now() + 45000; Date.now() < stop && quiet < 8;) {
      await h.pause(700);
      const r = await ctx.call("list-dialogs", { dialogsOnly: true, waitMs: 800 }).catch(() => null);
      const open = (r?.windows ?? [])[0] ?? null;
      if (open) {
        const offer = (open.buttons ?? []).find((b) => String(b.label ?? "").includes(label)) ?? null;
        await ctx.call("answer-dialog", { id: open.id, button: offer ? offer.action ?? offer.label : "none" }).catch(() => {});
        answers.push(offer ? "reaction" : "none");
        h.log(`window "${String(open.title ?? "").slice(0, 60)}": ${JSON.stringify((open.buttons ?? []).map((b) => b.label)).slice(0, 200)}`);
        quiet = 0; continue;
      }
      if (answers.length) quiet++;
    }
    await going;
    await h.pause(2500);
    const lines = (await ctx.engineLog()).slice(mark).filter((l) => /pull|react|save/i.test(l));
    const out = { face, answers, spent: [before.spent, (await reaction())?.spent], apart: [before.apart, await h.script(APART(wearer.id, target.id))] };
    h.log(`${JSON.stringify(out)} :: ${lines.join(" | ").slice(0, 600)}`);
    return out;
  };
  const failed = await round(1);
  const saved = await round(20);
  h.expect(failed.answers?.includes("reaction") && !!failed.spent && failed.spent[1] === failed.spent[0] + 1,
    "check 6: at level 15 the creature's turn ending 20 ft from the wearer offers the reaction; taken, it spends one use");
  h.expect(!!failed.apart && failed.apart[0] === AWAY && failed.apart[1] === 1, "check 7: the creature that fails its save ends beside the wearer");
  h.expect(saved.answers?.includes("reaction") && !!saved.apart && saved.apart[1] === AWAY, "check 8: the creature that saves stays where it was");
});
