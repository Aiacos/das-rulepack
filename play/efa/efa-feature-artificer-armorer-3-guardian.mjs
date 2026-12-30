// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./efa-feature-artificer-armorer-3-guardian.json", { with: { type: "json" } })).default;
const OPTIONS = "Compendium.dnd-forge-artificer.options.Item";
const CLASS = `${OPTIONS}.efaArtificer0000`;
const PULSE = `${OPTIONS}.efaThunderPulse0`;
const ATTACK = "KSeiG9HFCLqJvM3N";   // the attack of artificer levels 1 to 8
const EFFECT = "HzXl6XoPn0VqbCC7";

export default handWritten(json, async (h) => {
  const { ctx } = h;
  // The player character of the arena wears the armor: nobody stands near it but the creatures of this play.
  const wearer = await ctx.token("Héros");
  const target = await h.target("mmBanditCaptain0", "Héros");
  const cast = await h.cast({ friend: "mmBanditCaptain0" }, { near: "Héros", disposition: -1 });
  const friend = cast?.friend;
  if (!wearer || !target || !friend) { for (let k = 1; k <= 4; k++) h.expect(false, `check ${k}: the creatures could not be placed`); return; }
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

  if (!(await h.combat(wearer, target))) { for (let k = 1; k <= 4; k++) h.expect(false, `check ${k}: no combat`); return; }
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
  if (!hit) { for (let k = 2; k <= 4; k++) h.expect(false, `check ${k}: (not reached, no hit)`); return; }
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
});
