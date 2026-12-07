// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./xphb-feature-sorcerer-wild-magic-3-tides-of-chaos.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.dnd-players-handbook.classes.Item.phbscrTidesOfCha";
const SPELL = "Compendium.dnd-players-handbook.spells.Item.phbsplFalseLife0";
const SPELL_USE = "dnd5eactivity000";
const WIELDER = "mmBanditCaptain0";
const FOE = "mmBerserker00000";
const SCIMITAR = { itemId: "w3cX0piuU875Hc2M", activityId: "YOx3cikY6oPu6Ojh" };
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

// covers: before its own attack the holder is offered the feature, takes it, attacks with Advantage and spends the use;
// a leveled spell cast from a slot method then gives the use back.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  // A temporary wielder (the arena caster carries an old Prone, which would cancel the Advantage).
  const cast = await h.cast({ wielder: WIELDER }, { near: "Cible lointaine", disposition: 1 });
  const wielder = cast?.wielder;
  const others = wielder ? await h.cast({ foe: FOE }, { near: "Lanceur", disposition: -1 }) : null;
  const foe = others?.foe;
  if (!wielder || !foe) { h.expect(false, "the creatures could not be placed"); return; }
  const itemId = await h.give(wielder, ITEM);
  await h.pause(1000);
  const foeAt = await h.script(BESIDE(wielder.id, foe.id));
  if (!foeAt) { h.expect(false, "no free square beside the wielder"); return; }
  await ctx.call("move-token", { tokenId: foe.id, x: foeAt.x, y: foeAt.y, elevation: 0 });
  await h.pause(1000);
  const asked = await ctx.engine("setting", { key: "reactionPrompts", value: "ask" });
  ctx.restore(() => ctx.engine("setting", { key: "reactionPrompts", value: asked?.before ?? "level" }).catch(() => {}));
  const spent = () => h.script(`return ${h.actorOf(wielder)}.items.get(${JSON.stringify(itemId)})?.system.uses.spent ?? null;`);
  const start = await spent();

  // The wielder attacks the foe; its own window before the roll offers the feature, which is taken.
  let seen = null;
  for (let n = 0; n < 5 && !seen; n++) {
    await h.setHp(foe, 200);
    const mark = (await ctx.engineLog()).length;
    // The scenario tool silences every reaction by default: this use lets them open.
    const running = ctx.use({ tokenId: wielder.id, ...SCIMITAR, targetTokenIds: [foe.id], consume: false,
      usageConfig: { "dnd5e-combat": { autoReact: false } } }).catch((e) => ({ error: e.message }));
    let taken = false;
    for (const stop = Date.now() + 25000; Date.now() < stop;) {
      const r = await ctx.call("list-dialogs", { dialogsOnly: true, waitMs: 800 }).catch(() => null);
      const open = (r?.windows ?? [])[0] ?? null;
      if (open) {
        const offer = (open.buttons ?? []).find((b) => /Tides of Chaos|Expend for Advantage/i.test(b.label ?? "")) ?? null;
        await ctx.call("answer-dialog", { id: open.id, button: offer ? offer.action ?? offer.label : "none" }).catch(() => {});
        if (offer) taken = true;
      } else if ((await ctx.engineLog()).slice(mark).some((l) => /: miss|: hit|action resolved/.test(l))) {
        await h.pause(2500);
        const last = await ctx.call("list-dialogs", { dialogsOnly: true, waitMs: 800 }).catch(() => null);
        if (!(last?.windows ?? []).length) break;
      }
    }
    await running;
    await h.pause(2000);
    const lines = (await ctx.engineLog()).slice(mark).map((l) => l.replace(/^dnd5e-combat \| /, "").slice(0, 160));
    if (taken) seen = { tries: n + 1, lines: lines.filter((l) => /Tides|Advantage|reacts before/i.test(l)) };
  }
  h.log(`uses spent at start: ${start}; the window taken: ${JSON.stringify(seen)?.slice(0, 700)}`);
  h.expect(!!seen && seen.lines.some((l) => /reacts before .*attack: .*Tides of Chaos.*\(Advantage\)/i.test(l)),
    "check 1: before its own attack the wielder takes the feature, and the roll is made with Advantage");
  const after = await spent();
  h.expect(start === 0 && after === 1, "check 2: taking it spends the feature's one use");

  // A leveled spell, lent with its slot method (one level-1 slot given for the run, nothing consumed), is cast: the use returns.
  const spellId = await ctx.ensureItem(wielder, SPELL);
  await h.script(`await ${h.actorOf(wielder)}.update({ "system.spells.spell1.override": 1, "system.spells.spell1.value": 1 });
    return true;`);
  await h.pause(800);
  // The cast is not the reaction under test: prompts back to their pass value, and the cast is not waited to settle
  // (a window of the cast itself may stay open); the use coming back is what is read.
  await ctx.engine("setting", { key: "reactionPrompts", value: asked?.before ?? "level" }).catch(() => {});
  const mark = (await ctx.engineLog()).length;
  const casting = ctx.use({ tokenId: wielder.id, itemId: spellId, activityId: SPELL_USE, targetTokenIds: [wielder.id], consume: false })
    .catch((e) => ({ error: e.message }));
  for (let i = 0; i < 12; i++) {
    await h.pause(1500);
    const r = await ctx.call("list-dialogs", { dialogsOnly: true, waitMs: 500 }).catch(() => null);
    const open = (r?.windows ?? [])[0];
    if (open) { h.log(`window during the cast: ${JSON.stringify(open).slice(0, 300)}`); const b = (open.buttons ?? [])[0]; await ctx.call("answer-dialog", { id: open.id, button: b?.action ?? b?.label ?? "ok" }).catch(() => {}); }
    if ((await spent()) === 0) break;
  }
  void casting;
  const back = await h.until(async () => (await spent()) === 0, 16);
  const lines = (await ctx.engineLog()).slice(mark).map((l) => l.replace(/^dnd5e-combat \| /, "").slice(0, 160));
  h.log(`after the spell: spent ${await spent()}; ${JSON.stringify(lines.filter((l) => /regained|Tides/i.test(l)))}`);
  h.expect(after === 1 && back, "check 3: casting a spell from a slot method gives the spent use back");
});
