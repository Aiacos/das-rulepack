// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./frhof-feat-zhentarim-tactics.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.dnd-heroes-faerun.options.Item.hofZhentarimTact";
const BEARER = "mmBerserker00000";
const FOE = "mmBanditCaptain0";
const SCIMITAR = { itemId: "w3cX0piuU875Hc2M", activityId: "YOx3cikY6oPu6Ojh" };

// covers: a foe beside the bearer lands a melee blow; the feat's reaction window opens and, taken, the bearer attacks it back.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  // A temporary bearer (with a melee weapon of its own) and a foe.
  const cast = await h.cast({ bearer: BEARER }, { near: "Cible lointaine", disposition: 1 });
  const bearer = cast?.bearer;
  const others = bearer ? await h.cast({ foe: FOE }, { near: "Lanceur", disposition: -1 }) : null;
  const foe = others?.foe;
  if (!bearer || !foe) { h.expect(false, "the creatures could not be placed"); return; }
  await h.give(bearer, ITEM);
  await h.pause(1000);
  // The foe stands on a free square beside the bearer (within 5 feet), with no wall in between.
  const beside = await h.script(`const g = canvas.scene.grid.size; const t = canvas.scene.tokens.get(${JSON.stringify(bearer.id)});
    const at = { x: t._source.x, y: t._source.y }; const me = ${JSON.stringify(foe.id)};
    const rest = canvas.scene.tokens.contents.filter((o) => o.id !== me && o.id !== t.id);
    const centre = (p) => ({ x: p.x + g / 2, y: p.y + g / 2 });
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const c = { x: at.x + dx * g, y: at.y + dy * g };
      if (rest.some((o) => o._source.x < c.x + g && c.x < o._source.x + (o.width ?? 1) * g
        && o._source.y < c.y + g && c.y < o._source.y + (o.height ?? 1) * g)) continue;
      if (["move", "sight"].some((type) => CONFIG.Canvas.polygonBackends[type]
        .testCollision(centre(at), centre(c), { type, mode: "any" }))) continue;
      return c;
    }
    return null;`);
  if (!beside) { h.expect(false, "no free square beside the bearer"); return; }
  await ctx.call("move-token", { tokenId: foe.id, x: beside.x, y: beside.y, elevation: 0 });
  await h.pause(1000);
  // Everyone is asked for their reaction during the run, then the setting is put back.
  const asked = await ctx.engine("setting", { key: "reactionPrompts", value: "ask" });
  ctx.restore(() => ctx.engine("setting", { key: "reactionPrompts", value: asked?.before ?? "level" }).catch(() => {}));
  // A combat with the foe first: it strikes on its own turn, the bearer answers outside its own.
  await h.combat(foe, bearer);
  await h.pause(800);
  // The bearer's attack rolls so far.
  const attacks = () => h.script(`return game.messages.contents
    .filter((m) => m.type === "attack" && m.speaker?.token === ${JSON.stringify(bearer.id)}).map((m) => m.id);`);

  // The foe strikes the bearer until a blow lands: the bearer's reaction window, answered with the feat.
  let seen = null;
  for (let n = 0; n < 14 && !seen; n++) {
    await h.setHp(bearer, 60);
    await h.setHp(foe, 60);
    const before = await attacks();
    const mark = (await ctx.engineLog()).length;
    // The scenario tool silences every reaction by default: this use lets them open.
    let settled = false;
    const running = ctx.use({ tokenId: foe.id, ...SCIMITAR, targetTokenIds: [bearer.id], consume: false,
      usageConfig: { "dnd5e-combat": { autoReact: false } } }).catch((e) => ({ error: e.message })).finally(() => { settled = true; });
    // Every window that opens: the feat's for the bearer when it is offered, "no" to any other (the foe's own, on the answer).
    let offered = null; let taken = false;
    for (const stop = Date.now() + 30000; !settled && Date.now() < stop;) {
      const r = await ctx.call("list-dialogs", { dialogsOnly: true, waitMs: 800 }).catch(() => null);
      const open = (r?.windows ?? [])[0] ?? null;
      if (open) {
        const mine = (open.title ?? "").endsWith(` — ${bearer.name}`) || (open.buttons ?? []).some((b) => /Zhentarim/i.test(b.label ?? ""));
        const offer = mine ? (open.buttons ?? []).find((b) => /Zhentarim Tactics/i.test(b.label ?? "")) ?? null : null;
        if (offer && !taken) { offered = (open.buttons ?? []).map((b) => b.label); taken = true; }
        await ctx.call("answer-dialog", { id: open.id, button: offer ? offer.action ?? offer.label : "none" }).catch(() => {});
      } else if ((await ctx.engineLog()).slice(mark).some((l) => /: miss|action resolved/.test(l))) {
        await h.pause(2500);
        if (!((await ctx.call("list-dialogs", { dialogsOnly: true, waitMs: 800 }).catch(() => null))?.windows ?? []).length) break;
      }
    }
    await running;
    await h.pause(3500);
    const hit = (await ctx.engineLog()).slice(mark).some((l) => /attack \d+ .*: hit/.test(l));
    if (!hit && !taken) continue;
    const made = (await attacks()).filter((id) => !before.includes(id));
    seen = { tries: n + 1, window: offered, taken, attacks: made.length };
  }
  await h.script(`const open = [...foundry.applications.instances.values()]
      .filter((x) => x.rendered && /Dialog/.test(x.constructor.name));
    for (const d of open) await d.close(); return true;`);
  h.log(`a melee blow that lands on the bearer: ${JSON.stringify(seen)}`);
  h.expect(!!seen?.taken, "check 1: hit in melee by a foe within 5 feet, the bearer is offered the feat's reaction");
  h.expect(seen?.attacks === 1, "check 2: taken, the bearer makes one weapon attack back at the foe");
});
