// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./frhof-feat-spellfire-spark.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.dnd-heroes-faerun.options.Item.hofSpellfireSpar";
const SPELL = "Compendium.dnd-players-handbook.spells.Item.phbsplMindSliver";
const SLIVER = "pIHrgeAoBDsA7vv8";
const BEARER = "mmBerserker00000";
const OFFER = /Spellfire Spark|Magic Absorption/i;
// A page script: the first weapon of the token's actor with an attack activity, or null.
const WEAPON = (tokenId) => `const actor = canvas.scene.tokens.get(${JSON.stringify(tokenId)})?.actor;
  const w = (actor?.items ?? []).find((i) => (i.type === "weapon") && i.system.activities.some((a) => a.type === "attack"));
  const a = w?.system.activities.find((x) => x.type === "attack");
  return w && a ? { itemId: w.id, activityId: a.id } : null;`;
// A page script: a free square beside a token, clear of other tokens, walls and sight blockers, or null.
const BESIDE = (id, me) => `const g = canvas.scene.grid.size; const t = canvas.scene.tokens.get(${JSON.stringify(id)});
  const at = { x: t._source.x, y: t._source.y };
  const rest = canvas.scene.tokens.contents.filter((o) => o.id !== ${JSON.stringify(me)} && o.id !== t.id);
  const centre = (p) => ({ x: p.x + g / 2, y: p.y + g / 2 });
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) {
    const c = { x: at.x + dx * g, y: at.y + dy * g };
    if (rest.some((o) => o._source.x < c.x + g && c.x < o._source.x + (o.width ?? 1) * g
      && o._source.y < c.y + g && c.y < o._source.y + (o.height ?? 1) * g)) continue;
    if (["move", "sight"].some((type) => CONFIG.Canvas.polygonBackends[type]
      .testCollision(centre(at), centre(c), { type, mode: "any" }))) continue;
    return c;
  }
  return null;`;

// covers: a cantrip's damage on the bearer opens the feat's window at no Reaction cost and the d4 comes off the damage taken;
// a weapon hit opens no such window.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const bearer = await h.target(BEARER);
  const cast = bearer ? await h.cast({ caster: BEARER }, { near: "Lanceur", disposition: 1 }) : null;
  const caster = cast?.caster;
  if (!caster || !bearer) { h.expect(false, "the creatures could not be placed"); return; }
  await h.give(bearer, ITEM);
  const spellId = await h.give(caster, SPELL, { spell: true });
  await h.pause(1500);
  const asked = await ctx.engine("setting", { key: "reactionPrompts", value: "ask" });
  ctx.restore(() => ctx.engine("setting", { key: "reactionPrompts", value: asked?.before ?? "level" }).catch(() => {}));

  // One use by the caster against the bearer, reactions let open; every window is answered (the feat's offer taken).
  const strike = async (use) => {
    const mark = (await ctx.engineLog()).length;
    const hpBefore = await h.hp(bearer);
    let offered = false;
    let used = null;
    const running = ctx.use({ tokenId: caster.id, ...use, targetTokenIds: [bearer.id], consume: false,
      usageConfig: { "dnd5e-combat": { autoReact: false } } }).then((u) => { used = u; return u; })
      .catch((e) => ({ error: e.message }));
    for (const stop = Date.now() + 25000; Date.now() < stop;) {
      const r = await ctx.call("list-dialogs", { dialogsOnly: true, waitMs: 800 }).catch(() => null);
      const open = (r?.windows ?? [])[0] ?? null;
      if (open) {
        const offer = (open.buttons ?? []).find((b) => OFFER.test(b.label ?? "")) ?? null;
        if (offer) offered = true;
        await ctx.call("answer-dialog", { id: open.id, button: offer ? offer.action ?? offer.label : "none" }).catch(() => {});
      } else if ((await ctx.engineLog()).slice(mark).some((l) => /: miss|action resolved/.test(l))) {
        await h.pause(2500);
        const last = await ctx.call("list-dialogs", { dialogsOnly: true, waitMs: 800 }).catch(() => null);
        if (!(last?.windows ?? []).length) break;
      }
    }
    await running;
    await h.pause(2000);
    const lines = (await ctx.engineLog()).slice(mark).map((l) => l.replace(/^dnd5e-combat \| /, "").slice(0, 160));
    const cut = lines.map((l) => /reacts \((.*)\): damage reduced by (\d+)/.exec(l)).find((m) => m && OFFER.test(m[1]));
    // The damage roll of this use (a "damage" message; the feat's own d4 is a "healing" one).
    const rolled = used?.usageMessageId ? await h.script(`const m = game.messages.contents.filter((x) => x.type === "damage"
      && x.system?.origin === ${JSON.stringify(used.usageMessageId)}).at(-1)
      ?? game.messages.contents.filter((x) => x.type === "damage").at(-1);
      return m?.rolls?.reduce((t, r) => t + r.total, 0) ?? null;`) : null;
    return { offered, reduced: cut ? Number(cut[2]) : null, rolled, lost: hpBefore - (await h.hp(bearer)),
      lines: lines.filter((l) => /reaction|reacts|damage|save/i.test(l)) };
  };

  // The cantrip until its save fails and its damage lands.
  let spell = null;
  for (let n = 0; n < 20 && !spell; n++) {
    await h.setHp(bearer, 60);
    const done = await strike({ itemId: spellId, activityId: SLIVER });
    if (done.offered && done.reduced !== null) spell = { ...done, tries: n + 1 };
  }
  h.log(`spell: ${JSON.stringify(spell)?.slice(0, 900)}`);
  h.expect(!!spell && spell.reduced >= 1 && spell.reduced <= 4,
    "check 1: spell damage on the bearer offers the feat's window and takes off a d4 (1 to 4)");
  h.expect(!!spell && Number.isFinite(spell.rolled) && spell.lost === Math.max(0, spell.rolled - spell.reduced),
    "check 2: the bearer loses the rolled damage less the reduction");

  // A weapon of the caster, from beside the bearer, until it hits: no offer of the feat.
  const weapon = await h.script(WEAPON(caster.id));
  const spot = await h.script(BESIDE(bearer.id, caster.id));
  let blow = null;
  if (weapon && spot) {
    await ctx.call("move-token", { tokenId: caster.id, x: spot.x, y: spot.y, elevation: 0 });
    await h.pause(1000);
    for (let n = 0; n < 20 && !blow; n++) {
      await h.setHp(bearer, 60);
      const done = await strike(weapon);
      if (done.lost > 0 || done.offered) blow = { ...done, tries: n + 1 };
    }
  }
  h.log(`weapon: ${JSON.stringify(weapon)}, blow: ${JSON.stringify(blow)?.slice(0, 900)}`);
  h.expect(!!blow && blow.lost > 0 && !blow.offered && blow.reduced === null,
    "check 3: a weapon hit on the bearer opens no window of the feat");
});
