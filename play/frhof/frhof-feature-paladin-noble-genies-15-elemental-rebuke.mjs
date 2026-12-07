// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./frhof-feature-paladin-noble-genies-15-elemental-rebuke.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.dnd-heroes-faerun.options.Item.hofOngElementalR";
const BEARER = "mmBerserker00000";
const FOE = "mmBanditCaptain0";
const SCIMITAR = { itemId: "w3cX0piuU875Hc2M", activityId: "YOx3cikY6oPu6Ojh" };
const OFFER = /Elemental Rebuke|Rebuke/i;
// A damage type asked for the rebuke's own damage, if the engine asks: one of the five, Fire first.
const KIND = /^(Fire|Feu)\b/i;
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

// covers: hit by a weapon attack, the bearer is offered the feature; taken, the hit's damage is halved, the attacker takes the
// rebuke's damage and one use is spent.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  // A temporary bearer (Charisma raised to 20: the rebuke deals 2d10 + 5, at least 3 even on a successful save) and a foe.
  const cast = await h.cast({ bearer: BEARER }, { near: "Cible lointaine", disposition: 1 });
  const bearer = cast?.bearer;
  const others = bearer ? await h.cast({ foe: FOE }, { near: "Lanceur", disposition: -1 }) : null;
  const foe = others?.foe;
  if (!bearer || !foe) { h.expect(false, "the creatures could not be placed"); return; }
  await h.script(`await ${h.actorOf(bearer)}.update({ "system.abilities.cha.value": 20 }); return true;`);
  await h.give(bearer, ITEM);
  await h.pause(1000);
  const spot = await h.script(BESIDE(bearer.id, foe.id));
  if (!spot) { h.expect(false, "no free square beside the bearer"); return; }
  await ctx.call("move-token", { tokenId: foe.id, x: spot.x, y: spot.y, elevation: 0 });
  await h.pause(1000);
  // Everyone is asked for their reaction during the run, then the setting is put back.
  const asked = await ctx.engine("setting", { key: "reactionPrompts", value: "ask" });
  ctx.restore(() => ctx.engine("setting", { key: "reactionPrompts", value: asked?.before ?? "level" }).catch(() => {}));
  const spent = () => h.script(`const i = ${h.actorOf(bearer)}.items.find((x) => x.system.identifier === "elemental-rebuke");
    return i ? Number(i.system.uses?.spent) || 0 : null;`);

  const maxOf = (token) => h.script(`return ${h.actorOf(token)}.system.attributes.hp.max;`);
  // The foe strikes the bearer until the feature is offered: the offer is taken.
  let seen = null;
  for (let n = 0; n < 25 && !seen; n++) {
    // Full hit points, never more: hit points written above the maximum are cut back to it by the next damage, and the loss reads wrong.
    await h.setHp(bearer, await maxOf(bearer));
    await h.setHp(foe, await maxOf(foe));
    const before = { bearer: await h.hp(bearer), foe: await h.hp(foe), spent: await spent() };
    const mark = (await ctx.engineLog()).length;
    let used = null;
    // The scenario tool silences every reaction by default: this use lets them open.
    const running = ctx.use({ tokenId: foe.id, ...SCIMITAR, targetTokenIds: [bearer.id], consume: false,
      usageConfig: { "dnd5e-combat": { autoReact: false } } }).then((u) => { used = u; return u; })
      .catch((e) => ({ error: e.message }));
    let taken = false;
    for (const stop = Date.now() + 30000; Date.now() < stop;) {
      const r = await ctx.call("list-dialogs", { dialogsOnly: true, waitMs: 800 }).catch(() => null);
      const open = (r?.windows ?? [])[0] ?? null;
      if (open) {
        const buttons = open.buttons ?? [];
        const offer = taken ? null : buttons.find((b) => OFFER.test(b.label ?? "")) ?? null;
        const kind = buttons.find((b) => KIND.test(String(b.label ?? "").trim())) ?? null;
        const pick = offer ?? kind;
        if (offer) taken = true;
        await ctx.call("answer-dialog", { id: open.id, button: pick ? pick.action ?? pick.label : "none" }).catch(() => {});
      } else if ((await ctx.engineLog()).slice(mark).some((l) => /: miss|action resolved/.test(l))) {
        await h.pause(2500);
        const last = await ctx.call("list-dialogs", { dialogsOnly: true, waitMs: 800 }).catch(() => null);
        if (!(last?.windows ?? []).length) break;
      }
    }
    await running;
    await h.pause(2500);
    if (!taken) continue;
    const lines = (await ctx.engineLog()).slice(mark).map((l) => l.replace(/^dnd5e-combat \| /, "").slice(0, 160));
    // The damage roll of the scimitar's use (the rebuke's own roll comes from another message).
    const rolled = await h.script(`const m = game.messages.contents.filter((x) => x.rolls?.length
      && x.rolls.every((r) => r instanceof CONFIG.Dice.DamageRoll) && x.speaker?.token === ${JSON.stringify(foe.id)}).at(-1);
      return m?.rolls?.reduce((t, r) => t + r.total, 0) ?? null;`);
    seen = { tries: n + 1, rolled, halved: lines.some((l) => /the attack's damage is halved/.test(l)),
      lost: { bearer: before.bearer - (await h.hp(bearer)), foe: before.foe - (await h.hp(foe)) },
      spent: { before: before.spent, after: await spent() },
      lines: lines.filter((l) => /reaction|reacts|halved|damage|save/i.test(l)) };
  }
  h.log(`the reaction taken: ${JSON.stringify(seen)?.slice(0, 1200)}`);
  h.expect(!!seen?.halved, "check 1: hit, the bearer is offered the feature and the engine halves the attack's damage");
  h.expect(!!seen && Number.isFinite(seen.rolled) && seen.rolled > 0 && seen.lost.bearer < seen.rolled
    && Math.abs(seen.lost.bearer - seen.rolled / 2) <= 0.5, "check 2: the bearer loses half the rolled damage of the hit");
  h.expect(!!seen && seen.lost.foe > 0 && seen.spent.after === seen.spent.before + 1,
    "check 3: the attacker takes the rebuke's damage and one use of the feature is spent");
});
