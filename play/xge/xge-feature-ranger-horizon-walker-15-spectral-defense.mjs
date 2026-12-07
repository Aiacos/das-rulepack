// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./xge-feature-ranger-horizon-walker-15-spectral-defense.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.world.ddb-base-world-ddb-classes.Item.xIAqYeiClGs35bV9";
const BEARER = "mmBerserker00000";
const FOE = "mmBanditCaptain0";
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

// covers: a bearer hit by a scimitar is offered the reaction, takes it, and loses at most half of the rolled damage.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const cast = await h.cast({ bearer: BEARER }, { near: "Cible lointaine", disposition: 1 });
  const bearer = cast?.bearer;
  const others = bearer ? await h.cast({ foe: FOE }, { near: "Lanceur", disposition: -1 }) : null;
  const foe = others?.foe;
  if (!bearer || !foe) { h.expect(false, "the creatures could not be placed"); return; }
  await h.give(bearer, ITEM);
  await h.pause(1000);
  const foeAt = await h.script(BESIDE(bearer.id, foe.id));
  if (!foeAt) { h.expect(false, "no free square beside the bearer"); return; }
  await ctx.call("move-token", { tokenId: foe.id, x: foeAt.x, y: foeAt.y, elevation: 0 });
  await h.pause(1000);
  // Everyone is asked for their reaction during the run, then the setting is put back.
  const asked = await ctx.engine("setting", { key: "reactionPrompts", value: "ask" });
  ctx.restore(() => ctx.engine("setting", { key: "reactionPrompts", value: asked?.before ?? "level" }).catch(() => {}));

  // The foe strikes the bearer until the bearer is offered the feature: the offer is taken.
  let seen = null;
  for (let n = 0; n < 30 && !seen; n++) {
    await h.setHp(bearer, 80);
    const mark = (await ctx.engineLog()).length;
    // The scenario tool silences every reaction by default: this use lets them open.
    const running = ctx.use({ tokenId: foe.id, ...SCIMITAR, targetTokenIds: [bearer.id], consume: false,
      usageConfig: { "dnd5e-combat": { autoReact: false } } }).catch((e) => ({ error: e.message }));
    let taken = false;
    for (const stop = Date.now() + 25000; !taken && Date.now() < stop;) {
      const r = await ctx.call("list-dialogs", { dialogsOnly: true, waitMs: 800 }).catch(() => null);
      const open = (r?.windows ?? [])[0] ?? null;
      if (open) {
        const offer = (open.buttons ?? []).find((b) => /Spectral Defense/i.test(b.label ?? "")) ?? null;
        await ctx.call("answer-dialog", { id: open.id, button: offer ? offer.action ?? offer.label : "none" }).catch(() => {});
        taken = !!offer;
      } else if ((await ctx.engineLog()).slice(mark).some((l) => /: miss|action resolved/.test(l))) {
        await h.pause(2500);
        const last = await ctx.call("list-dialogs", { dialogsOnly: true, waitMs: 800 }).catch(() => null);
        if (!(last?.windows ?? []).length) break;
      }
    }
    const used = await running;
    await h.pause(3000);
    if (!taken) continue;
    const resolution = used?.usageMessageId ? await ctx.settle(used.usageMessageId).catch(() => null) : null;
    const hit = (resolution?.targets ?? []).find((x) => typeof x?.token === "string" && x.token.endsWith(`.Token.${bearer.id}`));
    const rolled = (resolution?.damageRoll?.damages ?? []).reduce((s, d) => s + (Number(d?.value) || 0), 0);
    const lines = (await ctx.engineLog()).slice(mark).map((l) => l.replace(/^dnd5e-combat \| /, "").slice(0, 160));
    seen = { tries: n + 1, halvedLine: lines.some((l) => /Spectral Defense.*damage is halved/i.test(l)),
      halved: hit?.halved === true, rolled, applied: Number(hit?.damage?.applied), lines: lines.filter((l) => /reaction|Spectral|hit|damage/i.test(l)) };
  }
  h.log(`the bearer is hit: ${JSON.stringify(seen)?.slice(0, 900)}`);
  h.expect(!!seen?.halvedLine, "check 1: hit, the bearer is offered the feature and taking it halves the attack's damage (engine line)");
  h.expect(!!seen && seen.halved && seen.rolled > 0 && Number.isFinite(seen.applied) && seen.applied <= Math.ceil(seen.rolled / 2),
    "check 2: the bearer loses no more than half of the damage the attack rolled");
});
