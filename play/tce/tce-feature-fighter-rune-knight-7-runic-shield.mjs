// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./tce-feature-fighter-rune-knight-7-runic-shield.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.dnd-tashas-cauldron.tcoe-character-options.Item.tcoerunRunicShie";
const ALLY = "mmBerserker00000";
const FOE = "mmBanditCaptain0";
// The captain's scimitar (its item and attack activity on the cast creature), as other played scenarios use it.
const SCIMITAR = { itemId: "w3cX0piuU875Hc2M", activityId: "YOx3cikY6oPu6Ojh" };
const TRIES = 20;
// A free square beside a token, with no wall in between.
const BESIDE = (id, me) => `const g = canvas.scene.grid.size; const t = canvas.scene.tokens.get(${JSON.stringify(id)});
  const at = { x: t._source.x, y: t._source.y };
  const rest = canvas.scene.tokens.contents.filter((o) => o.id !== ${JSON.stringify(me)} && o.id !== t.id);
  const centre = (p) => ({ x: p.x + g / 2, y: p.y + g / 2 });
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const c = { x: at.x + dx * g, y: at.y + dy * g };
    if (rest.some((o) => o._source.x < c.x + g && c.x < o._source.x + (o.width ?? 1) * g
      && o._source.y < c.y + g && c.y < o._source.y + (o.height ?? 1) * g)) continue;
    if (["move", "sight"].some((type) => CONFIG.Canvas.polygonBackends[type]
      .testCollision(centre(at), centre(c), { type, mode: "any" }))) continue;
    return c;
  }
  return null;`;

// covers: a foe hits an ally a few squares from the knight; the knight's window offers the feature and, taken, one use is
// spent and the foe's attack roll is rolled again on its own card.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  // The knight is the arena's caster; an ally on the players' side a few squares away (within 60 feet) and a foe beside it.
  const knight = await h.caster();
  const own = await h.cast({ ally: ALLY }, { near: "Cible", disposition: 1 });
  const ally = own?.ally;
  const others = ally ? await h.cast({ foe: FOE }, { near: "Cible", disposition: -1 }) : null;
  const foe = others?.foe;
  if (!ally || !foe) { h.expect(false, "the creatures could not be placed"); return; }
  const itemId = await h.give(knight, ITEM);
  await h.pause(1000);
  const actor = h.actorOf(knight);
  const spent = () => h.script(`return ${actor}.items.get(${JSON.stringify(itemId)})?.system.uses.spent ?? null;`);
  const at = await h.script(BESIDE(ally.id, foe.id));
  if (!at) { h.expect(false, "no free square beside the ally"); return; }
  await ctx.call("move-token", { tokenId: foe.id, x: at.x, y: at.y, elevation: 0 });
  await h.pause(1000);
  const knightName = await h.script(`return canvas.scene.tokens.get(${JSON.stringify(knight.id)})?.name ?? null;`);
  // Everyone is asked for their reaction during the run, then the setting is put back.
  const asked = await ctx.engine("setting", { key: "reactionPrompts", value: "ask" });
  ctx.restore(() => ctx.engine("setting", { key: "reactionPrompts", value: asked?.before ?? "level" }).catch(() => {}));
  // A combat with the foe first: it strikes on its own turn.
  if (!(await h.combat(knight, foe))) return;
  await h.pause(800);

  // The foe strikes the ally until a hit opens the knight's window and the feature is taken (the d20 is random: repeated).
  let seen = null;
  for (let n = 0; n < TRIES && !seen; n++) {
    await h.setHp(ally, 150);
    await h.setHp(foe, 150);
    const before = await spent();
    const since = await ctx.lastMessageId();
    const mark = (await ctx.engineLog()).length;
    // The scenario tool silences every reaction by default: this use lets them open.
    let used = null;
    const running = ctx.use({ tokenId: foe.id, ...SCIMITAR, targetTokenIds: [ally.id], consume: false,
      usageConfig: { "dnd5e-combat": { autoReact: false } } }).then((u) => { used = u; return u; })
      .catch((e) => ({ error: e.message }));
    // Every window that opens: the feature for the knight when offered, "no" to any other (the ally's own, if any).
    let taken = false;
    let offered = null;
    for (const stop = Date.now() + 40000; Date.now() < stop;) {
      const r = await ctx.call("list-dialogs", { dialogsOnly: true, waitMs: 800 }).catch(() => null);
      const open = (r?.windows ?? [])[0] ?? null;
      if (open) {
        const mine = !!knightName && (open.title ?? "").endsWith(` — ${knightName}`);
        const offer = mine ? (open.buttons ?? []).find((b) => /Runic Shield/i.test(b.label ?? "")) ?? null : null;
        if (offer) { taken = true; offered = (open.buttons ?? []).map((b) => b.label); }
        await ctx.call("answer-dialog", { id: open.id, button: offer ? offer.action ?? offer.label : "none" }).catch(() => {});
      } else if ((await ctx.engineLog()).slice(mark).some((l) => /: miss|action resolved/.test(l))) {
        await h.pause(2500);
        if (!((await ctx.call("list-dialogs", { dialogsOnly: true, waitMs: 800 }).catch(() => null))?.windows ?? []).length) break;
      }
    }
    await running;
    await h.pause(3500);
    if (!taken) continue;
    // The rerolled attack on its own card, flagged by the engine with the knight as the one who forced it.
    const card = await h.script(`const m = game.messages.contents.filter((x) => x.getFlag("dnd5e-combat", "forcedReroll")).at(-1);
      const f = m?.getFlag("dnd5e-combat", "forcedReroll"); return f ? { id: m.id, reactor: f.reactor, from: f.from, total: f.total } : null;`);
    const fresh = !!card && (await ctx.messagesSince(since)).some((m) => (m.id ?? m._id) === card.id);
    const lines = (await ctx.engineLog()).slice(mark).filter((l) => /rerolls the attack/.test(l));
    seen = { try: n + 1, offered, card, fresh, lines, uses: [before, await spent()], reactor: await h.script(`return ${actor}?.uuid ?? null;`) };
  }
  await h.script(`const open = [...foundry.applications.instances.values()]
      .filter((x) => x.rendered && /Dialog/.test(x.constructor.name));
    for (const d of open) await d.close(); return true;`);
  h.log(`seen: ${JSON.stringify(seen)}`);
  h.expect(!!seen, "check 1: an ally within 60 feet is hit, and the knight is offered the feature and takes it");
  h.expect(!!seen && seen.fresh && seen.card.reactor === seen.reactor && seen.lines.length > 0,
    "check 2: the foe's attack roll is rolled again, on a card naming the knight as the one who forced it");
  h.expect(!!seen && seen.uses[1] === (Number(seen.uses[0]) || 0) + 1, "check 3: taking the feature spends one of its uses");
});
