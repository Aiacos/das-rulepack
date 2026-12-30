// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./efa-feature-artificer-armorer-3-infiltrator.json", { with: { type: "json" } })).default;
const OPTIONS = "Compendium.dnd-forge-artificer.options.Item";
const CLASS = `${OPTIONS}.efaArtificer0000`;
const LAUNCHER = `${OPTIONS}.efaLightningLaun`;
const ATTACK = "cHgbQC54tDFe1wHy";      // the attack of artificer levels 1 to 8
const PERFECTED = "Ws9HTxg9CO7P8S9n";   // the attack of artificer level 15 and up: it places the glimmer
const GLIMMER = "jY1fOn8NeIJy51Q2";

export default handWritten(json, async (h) => {
  const { ctx } = h;
  const wearer = await ctx.token("Héros");
  const target = await h.target("mmBanditCaptain0", "Héros");
  const cast = await h.cast({ friend: "mmBanditCaptain0" }, { near: "Héros", disposition: -1 });
  const friend = cast?.friend;
  if (!wearer || !target || !friend) { for (let k = 1; k <= 6; k++) h.expect(false, `check ${k}: the creatures could not be placed`); return; }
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
  const launcherId = await h.give(wearer, LAUNCHER);
  await h.script(`await ${h.actorOf(wearer)}.items.get(${JSON.stringify(launcherId)})?.update({ "system.equipped": true });
    await ${h.actorOf(target)}.update({ "system.attributes.ac.override": 5 }); return true;`);
  await h.pause(1500);
  const levels = (n) => h.script(`const c = ${h.actorOf(wearer)}.items.find((i) => i.type === "class" && i.system.identifier === "artificer");
    if (!c) return false; await c.update({ "system.levels": ${Number(n)} }); return true;`);
  const known = async () => (await ctx.call("list-dialogs", {})).windows.map((w) => w.id);
  // The engine's on-hit window: the button that names the launcher's extra damage is pressed; null when no window came.
  const take = async (ids, ms) => {
    for (const stop = Date.now() + ms; Date.now() < stop;) {
      const r = await ctx.call("list-dialogs", { dialogsOnly: true, excludeIds: ids, waitMs: 1500, details: true }).catch(() => null);
      for (const d of r?.windows ?? []) {
        const labels = (d.buttons ?? []).map((x) => x.label);
        const b = (d.buttons ?? []).find((x) => /Lightning Launcher|Extra Damage/i.test(x.label ?? ""));
        if (b) { await ctx.call("answer-dialog", { id: d.id, button: b.action ?? b.label }); return { labels }; }
        h.log(`a window without the launcher's extra damage: ${d.title ?? ""} [${labels.join(", ")}]`);
        const no = (d.buttons ?? []).find((x) => /Cancel|Annuler|No\b/i.test(x.label ?? ""));
        if (no) await ctx.call("answer-dialog", { id: d.id, button: no.action ?? no.label }).catch(() => {});
        ids.push(d.id);
      }
    }
    return null;
  };
  // One attack with the launcher; on a hit, what the window offered and the damage rolls that followed.
  const shot = async (activityId, ms) => {
    await h.setHp(target, 200);
    const ids = await known();
    const since = await ctx.lastMessageId();
    const u = await ctx.use({ tokenId: wearer.id, itemId: launcherId, activityId, targetTokenIds: [target.id] });
    const asked = await take(ids, ms);
    const r = await ctx.settle(u.usageMessageId, { timeoutMs: 45000 }).catch(() => null);
    if (!(r?.targets ?? []).some((t) => t.hit === true)) return null;
    await h.pause(4000);
    const rolls = (await ctx.messagesSince(since)).filter((m) => m.type === "damage")
      .flatMap((m) => (m.rolls ?? []).map((x) => String(x.formula)));
    return { asked, rolls };
  };
  const hitWith = async (activityId, ms) => { for (let n = 0; n < 15; n++) { const s = await shot(activityId, ms); if (s) return s; } return null; };

  if (!(await h.combat(wearer, target))) { for (let k = 1; k <= 6; k++) h.expect(false, `check ${k}: no combat`); return; }
  // The other creature joins the fight too: out of combat a creature of the game master sees only what is in front of it.
  await h.script(`const t = canvas.scene.tokens.get(${JSON.stringify(friend.id)});
    if (game.combat && !game.combat.combatants.some((c) => c.tokenId === t.id)) {
      await game.combat.createEmbeddedDocuments("Combatant", [{ tokenId: t.id, sceneId: canvas.scene.id, actorId: t.actorId, initiative: -5 }]);
    }
    return true;`);
  await h.pause(1500);
  const first = await hitWith(ATTACK, 15000);
  if (!first) { for (let k = 1; k <= 6; k++) h.expect(false, `check ${k}: the launcher never hit (15 tries at most)`); return; }
  h.log(`first hit: offered ${(first.asked?.labels ?? []).join(", ")} — damage rolls ${first.rolls.join(" | ")}`);
  h.expect(!!first.asked, "check 1: on a hit with the launcher the engine's window offers the extra damage");
  h.expect(first.rolls.length >= 2 && first.rolls.slice(1).some((f) => /^1d6\b/.test(f)), "check 2: taken, its own die (1d6) is rolled beside the weapon's damage");
  // A second hit in the same turn: nothing is offered any more.
  const second = await hitWith(ATTACK, 7000);
  h.log(`second hit in the turn: offered ${JSON.stringify(second?.asked ?? null)} — damage rolls ${(second?.rolls ?? []).join(" | ")}`);
  h.expect(!!second && !second.asked, "check 3: a second hit in the same turn is offered nothing");

  // Artificer level 15: the attack of that level places the glimmer on the creature hit.
  await levels(15);
  await h.pause(1500);
  const glimmer = async () => ((await h.effects(target)) ?? []).filter((e) => !e.disabled && ((e._id ?? e.id) === GLIMMER
    || [e._stats?.duplicateSource, e._stats?.compendiumSource].some((u) => typeof u === "string" && u.endsWith(`.ActiveEffect.${GLIMMER}`))));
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
  const before = { wearer: await mode(wearer), friend: await mode(friend) };
  const added = (was, now) => (was?.mode === 0 && now?.mode === -1) || (was?.mode === 1 && now?.mode === 0);
  const third = await hitWith(PERFECTED, 7000);
  await h.until(async () => (await glimmer()).length > 0, 12);
  const lit = await glimmer();
  h.expect(!!third && lit.length > 0, `check 4: at level 15 the creature hit glimmers (${lit.length} effect)`);
  const atWearer = await mode(wearer);
  const atFriend = await mode(friend);
  h.log(`the glimmering creature's attack rolls: against the wearer ${JSON.stringify(before.wearer)} then ${JSON.stringify(atWearer)},`
    + ` against another ${JSON.stringify(before.friend)} then ${JSON.stringify(atFriend)}`);
  h.expect(lit.length > 0 && added(before.wearer, atWearer), "check 5: its attack against the wearer takes a Disadvantage it did not have");
  h.expect(Number.isInteger(atFriend?.mode) && atFriend.mode === before.friend?.mode, "check 6: its attack against another creature is rolled as before");
});
