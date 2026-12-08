// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./tce-monster-beast-of-the-land-trait-charge.json", { with: { type: "json" } })).default;
// The monster is placed from its compendium actor (Compendium.dnd-tashas-cauldron.tcoe-actors.Actor.tcoePrimallandbe); the
// feature and the Maul are its own embedded items, the ids at the end of their item uuids.
const CREATURE = ["Compendium.dnd-tashas-cauldron.tcoe-actors.Actor.tcoePrimallandbe", "tcoePrimallandbe"];
const CHARGE = "YqW8puLc9i6P8NR5";
const MAUL = "j1Es11PAjioZRskR";
const ATTACK = "dnd5eactivity000";
const FOE = "mmBanditCaptain0";
const TRIES = 15;

// covers: a Maul hit offers the feature; taken, one d6 of slashing joins the hit's damage and no second one is rolled by its
// save; over repeated taken hits on a foe made weak in Strength, a failed save leaves the foe Prone. Without the rule no offer
// opens at all, so every check fails.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const cast = await h.cast({ creature: CREATURE }, { near: "Lanceur", disposition: -1 });
  const creature = cast?.creature;
  const foe = creature ? await h.target(FOE) : null;
  if (!creature || !foe) { h.expect(false, "the creatures could not be placed"); return; }
  await h.pause(1000);
  const beast = h.actorOf(creature);
  const target = h.actorOf(foe);

  // The foe stands within the Maul's reach: a free square touching the beast, on any side, with no wall in between.
  const at = await ctx.position(creature);
  const spot = await h.script(`const g = canvas.scene.grid.size;
    const me = canvas.scene.tokens.get(${JSON.stringify(creature.id)});
    const from = { x: ${Number(at.x)}, y: ${Number(at.y)} }; const mw = me.width ?? 1;
    const t = canvas.scene.tokens.get(${JSON.stringify(foe.id)}); const w = t.width ?? 1;
    const rest = canvas.scene.tokens.contents.filter((o) => o.id !== t.id);
    const mid = (p, n) => ({ x: p.x + n * g / 2, y: p.y + n * g / 2 });
    const spots = [];
    for (let dx = -w; dx <= mw; dx++) for (let dy = -w; dy <= mw; dy++) {
      if (dx > -w && dx < mw && dy > -w && dy < mw) continue;
      spots.push({ x: from.x + dx * g, y: from.y + dy * g });
    }
    for (const c of spots) {
      if (rest.some((o) => o._source.x < c.x + w * g && c.x < o._source.x + (o.width ?? 1) * g
        && o._source.y < c.y + w * g && c.y < o._source.y + (o.height ?? 1) * g)) continue;
      if (["move", "sight"].some((type) => CONFIG.Canvas.polygonBackends[type]
        .testCollision(mid(from, mw), mid(c, w), { type, mode: "any" }))) continue;
      return c;
    }
    return null;`);
  if (!spot) { h.expect(false, "no free square beside the beast"); return; }
  await ctx.call("move-token", { tokenId: foe.id, x: spot.x, y: spot.y, elevation: at.elevation ?? 0 });
  await h.pause(800);

  // The foe's Strength made as low as it goes for the run, so that its saving throw fails often; put back afterwards.
  const str = await h.script(`const a = ${target}; const was = a.system.abilities.str.value;
    await a.update({ "system.abilities.str.value": 1 }); return was;`);
  ctx.restore(() => h.script(`await ${target}?.update({ "system.abilities.str.value": ${Number(str) || 10} }); return true;`)
    .catch(() => {}));
  const unprone = () => h.script(`await ${target}.toggleStatusEffect("prone", { active: false }); return true;`);

  const name = await h.script(`return ${beast}.items.get(${JSON.stringify(CHARGE)})?.name ?? null;`);
  const maul = await h.script(`return !!${beast}.items.get(${JSON.stringify(MAUL)});`);
  h.log(`feature ${name}, maul on the beast ${maul}`);
  if (!name || !maul) { h.expect(false, "the beast's own items could not be read"); return; }

  if (!(await h.combat(creature, foe))) return;

  // Maul attacks until one hits; the offer window, when it opens, is answered with the feature.
  const offered = (w) => (w.buttons ?? []).some((b) => String(b.label ?? "").includes(name));
  const strike = async () => {
    for (let n = 1; n <= 20; n++) {
      await h.setHp(foe, 100);
      await unprone();
      const mark = (await ctx.engineLog()).length;
      const from = await ctx.lastMessageId();
      const running = ctx.use({ tokenId: creature.id, itemId: MAUL, activityId: ATTACK, targetTokenIds: [foe.id], consume: false })
        .catch((e) => ({ error: e.message }));
      let seen = null;
      for (const stop = Date.now() + 20000; Date.now() < stop;) {
        const r = await ctx.call("list-dialogs", { dialogsOnly: true, waitMs: 800 }).catch(() => null);
        const open = (r?.windows ?? []).find(offered) ?? null;
        if (open) {
          seen = (open.buttons ?? []).map((b) => b.label);
          const b = (open.buttons ?? []).find((x) => String(x.label ?? "").includes(name) && String(x.action ?? "").startsWith("smite"));
          await ctx.call("answer-dialog", { id: open.id, button: b ? b.action : "none" }).catch(() => {});
          break;
        }
        // A miss ends the wait at once; after a hit the wait goes on (the window opens at the damage roll), 20 seconds at most.
        const lines = (await ctx.engineLog()).slice(mark);
        if (!lines.some((l) => /attack \d+ .*: hit/.test(l)) && lines.some((l) => /: miss|action resolved/.test(l))) {
          await h.pause(2500);
          const last = await ctx.call("list-dialogs", { dialogsOnly: true, waitMs: 800 }).catch(() => null);
          if (!(last?.windows ?? []).some(offered)) break;
        }
      }
      await running;
      // The save the feature plays comes after the attack's resolution: time for it and for its card.
      await h.pause(4500);
      const hit = (await ctx.engineLog()).slice(mark).some((l) => /attack \d+ .*: hit/.test(l));
      h.log(`maul ${n}: ${hit ? "hit" : "miss"}, offer window ${seen ? `[${seen.join(", ")}]` : "none"}`);
      if (hit) return { seen, from };
    }
    return null;
  };
  // The damage rolls posted since a message: their types and the faces of their dice.
  const rollsSince = async (from) => ((await h.script(`const all = game.messages.contents;
    const i = all.findIndex((m) => m.id === ${JSON.stringify(from)});
    return all.slice(i + 1).flatMap((m) => (m.rolls ?? []).filter((r) => r.options?.type || r.options?.types)
      .map((r) => ({ formula: r.formula, type: r.options?.type ?? (r.options?.types ?? [])[0] ?? null,
        faces: (r.dice ?? []).map((d) => d.faces) })));`)) ?? []);

  const first = await strike();
  h.expect(!!first?.seen, "check 1: a Maul hit offers the feature");
  const rolls = first ? await rollsSince(first.from) : [];
  const d6 = rolls.flatMap((r) => (r.faces ?? []).filter((f) => f === 6).map(() => r.type));
  h.log(`damage after the hit: ${rolls.map((r) => `${r.formula} ${r.type} [d${(r.faces ?? []).join(",d")}]`).join(" | ") || "none"}`);
  h.expect(d6.length === 1 && d6[0] === "slashing",
    "check 2: taken, exactly one d6 of slashing is added to the hit, and the save rolls no second one");

  // Taken hits until the foe's Strength save fails: it is then Prone (the item's save has no effect that could do it).
  // The save is played after the attack's own resolution and can come late: each taken hit waits for its save card (40 seconds
  // at most) and reads the result before looking at the foe; the next strike would lift Prone again.
  const saveSince = (from) => h.script(`const all = game.messages.contents;
    const i = all.findIndex((m) => m.id === ${JSON.stringify(from)});
    const m = all.slice(i + 1).find((x) => x.type === "save" && (x.rolls ?? []).length);
    return m ? { total: m.rolls[0].total, dc: m.rolls[0].options?.target ?? null } : null;`);
  const settled = async (hit) => {
    let save = null;
    for (const stop = Date.now() + 40000; !save && Date.now() < stop;) { save = await saveSince(hit.from); if (!save) await h.pause(1000); }
    const failed = !!save && save.dc !== null && save.total < save.dc;
    const down = failed ? await h.until(() => h.hasStatus(foe, "prone"), 12) : await h.hasStatus(foe, "prone");
    return { save, failed, down };
  };
  let seenFail = false; let prone = false;
  const one = first?.seen ? await settled(first) : null;
  if (one) { h.log(`first taken hit: save ${JSON.stringify(one.save)}, foe prone ${one.down}`); seenFail = one.failed; prone = one.failed && one.down; }
  for (let k = 1; !seenFail && k <= TRIES; k++) {
    const again = await strike();
    if (!again?.seen) continue;
    const r = await settled(again);
    h.log(`taken hit ${k}: save ${JSON.stringify(r.save)}, foe prone ${r.down}`);
    if (r.failed) { seenFail = true; prone = r.down; }
  }
  h.expect(prone, "check 3: after a taken hit, a failed Strength save leaves the foe Prone");
});
