// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./xge-feature-paladin-redemption-7-aura-of-the-guardian.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.world.ddb-base-world-ddb-classes.Item.yqvJYO0vDj96jbda";
const BEARER = "mmBerserker00000";
const ALLY = "mmBandit00000000";
const FOE = "mmBanditCaptain0";
const SCIMITAR = { itemId: "w3cX0piuU875Hc2M", activityId: "YOx3cikY6oPu6Ojh" };
const BEARER_HP = 80;
const ALLY_HP = 40;
// A free square beside a token, with no wall in between, other than the squares already taken.
const BESIDE = (id, me, taken) => `const g = canvas.scene.grid.size; const t = canvas.scene.tokens.get(${JSON.stringify(id)});
  const at = { x: t._source.x, y: t._source.y }; const taken = ${JSON.stringify(taken)};
  const rest = canvas.scene.tokens.contents.filter((o) => o.id !== ${JSON.stringify(me)} && o.id !== t.id);
  const centre = (p) => ({ x: p.x + g / 2, y: p.y + g / 2 });
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const c = { x: at.x + dx * g, y: at.y + dy * g };
    if (taken.some((o) => o.x === c.x && o.y === c.y)) continue;
    if (rest.some((o) => o._source.x < c.x + g && c.x < o._source.x + (o.width ?? 1) * g
      && o._source.y < c.y + g && c.y < o._source.y + (o.height ?? 1) * g)) continue;
    if (["move", "sight"].some((type) => CONFIG.Canvas.polygonBackends[type]
      .testCollision(centre(at), centre(c), { type, mode: "any" }))) continue;
    return c;
  }
  return null;`;

// covers: a foe hits an ally standing beside the bearer; the bearer is offered the feature, takes it, and the damage lands on
// the bearer instead of the ally.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  // A temporary bearer of the feature and an ally, both friendly; a hostile foe.
  const cast = await h.cast({ bearer: BEARER, ally: ALLY }, { near: "Cible lointaine", disposition: 1 });
  const { bearer, ally } = cast ?? {};
  const others = bearer && ally ? await h.cast({ foe: FOE }, { near: "Lanceur", disposition: -1 }) : null;
  const foe = others?.foe;
  if (!bearer || !ally || !foe) { h.expect(false, "the creatures could not be placed"); return; }
  const itemId = await h.give(bearer, ITEM);
  await h.pause(1000);
  const itemName = await h.script(`return ${h.actorOf(bearer)}.items.get(${JSON.stringify(itemId)})?.name ?? null;`);
  // The ally beside the bearer (5 feet), the foe beside the ally on another square.
  const allyAt = await h.script(BESIDE(bearer.id, ally.id, []));
  if (!allyAt) { h.expect(false, "no free square beside the bearer"); return; }
  await ctx.call("move-token", { tokenId: ally.id, x: allyAt.x, y: allyAt.y, elevation: 0 });
  await h.pause(800);
  const foeAt = await h.script(BESIDE(ally.id, foe.id, []));
  if (!foeAt) { h.expect(false, "no free square beside the ally"); return; }
  await ctx.call("move-token", { tokenId: foe.id, x: foeAt.x, y: foeAt.y, elevation: 0 });
  await h.pause(1000);
  // Everyone is asked for their reaction during the run, then the setting is put back.
  const asked = await ctx.engine("setting", { key: "reactionPrompts", value: "ask" });
  ctx.restore(() => ctx.engine("setting", { key: "reactionPrompts", value: asked?.before ?? "level" }).catch(() => {}));

  // The foe strikes the ally until the bearer is offered the feature; the offer is taken.
  let result = null;
  for (let n = 0; n < 25 && !result; n++) {
    await h.setHp(ally, ALLY_HP);
    await h.setHp(bearer, BEARER_HP);
    const mark = (await ctx.engineLog()).length;
    // The scenario tool silences every reaction by default: this use lets them open.
    const running = ctx.use({ tokenId: foe.id, ...SCIMITAR, targetTokenIds: [ally.id], consume: false,
      usageConfig: { "dnd5e-combat": { autoReact: false } } }).catch((e) => ({ error: e.message }));
    let taken = null;
    for (const stop = Date.now() + 25000; !taken && Date.now() < stop;) {
      const r = await ctx.call("list-dialogs", { dialogsOnly: true, waitMs: 800 }).catch(() => null);
      const open = (r?.windows ?? [])[0] ?? null;
      if (open) {
        const offer = (open.buttons ?? []).find((b) => !!itemName && String(b.label ?? "").includes(itemName)) ?? null;
        await ctx.call("answer-dialog", { id: open.id, button: offer ? offer.action ?? offer.label : "none" }).catch(() => {});
        if (offer) taken = { title: open.title, buttons: (open.buttons ?? []).map((b) => b.label) };
      } else if ((await ctx.engineLog()).slice(mark).some((l) => /: miss|action resolved/.test(l))) {
        await h.pause(2500);
        const last = await ctx.call("list-dialogs", { dialogsOnly: true, waitMs: 800 }).catch(() => null);
        if (!(last?.windows ?? []).length) break;
      }
    }
    await running;
    await h.pause(2500);
    if (!taken) continue;
    const lines = (await ctx.engineLog()).slice(mark).map((l) => l.replace(/^dnd5e-combat \| /, "").slice(0, 150));
    result = { taken, tries: n + 1, allyHp: await h.hp(ally), bearerHp: await h.hp(bearer),
      interposed: lines.some((l) => /interposes: takes/.test(l)),
      lines: lines.filter((l) => /attack|reaction|interpose|hit|damage/i.test(l)) };
  }
  h.log(`item "${itemName}": ${JSON.stringify(result)?.slice(0, 900)}`);
  h.expect(!!result?.taken, "check 1: when a foe hits an ally within 10 feet, the bearer is offered the feature");
  h.expect(!!result && Number(result.allyHp) === ALLY_HP && result.interposed,
    "check 2: the reaction taken, the ally loses no hit points and the engine says the bearer interposes");
  h.expect(!!result && Number(result.bearerHp) < BEARER_HP, "check 3: the bearer takes the damage instead");
});
