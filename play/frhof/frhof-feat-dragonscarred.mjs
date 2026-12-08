// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./frhof-feat-dragonscarred.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.dnd-heroes-faerun.options.Item.hofDragonscarred";
const TERROR = "6C9A5iicR111v7El";
const BEARER = "mmBanditCaptain0";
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

// covers: on its own turn the bearer hits a foe with a weapon and is offered the feat's frightening save as a Bonus Action,
// which is then used; a failed save keeps the foe Frightened through the end of the bearer's next turn, then it ends.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  // A temporary bearer and a foe.
  const cast = await h.cast({ bearer: BEARER }, { near: "Cible lointaine", disposition: 1 });
  const bearer = cast?.bearer;
  const others = bearer ? await h.cast({ foe: FOE }, { near: "Lanceur", disposition: -1 }) : null;
  const foe = others?.foe;
  if (!bearer || !foe) { h.expect(false, "the creatures could not be placed"); return; }
  const itemId = await h.give(bearer, ITEM);
  await h.pause(1000);
  const foeAt = await h.script(BESIDE(bearer.id, foe.id));
  if (!foeAt) { h.expect(false, "no free square beside the bearer"); return; }
  await ctx.call("move-token", { tokenId: foe.id, x: foeAt.x, y: foeAt.y, elevation: 0 });
  await h.pause(1000);
  // Everyone is asked during the run, then the setting is put back.
  const asked = await ctx.engine("setting", { key: "reactionPrompts", value: "ask" });
  ctx.restore(() => ctx.engine("setting", { key: "reactionPrompts", value: asked?.before ?? "level" }).catch(() => {}));
  // The bearer first: the blow lands on its own turn, its Bonus Action unspent.
  if (!(await h.combat(bearer, foe))) return;
  await h.pause(800);
  ctx.restore(() => ctx.removeStatusEffects(foe, "frightened"));
  // The bearer's chat cards that use the feat's save activity.
  const terrorCards = () => h.script(`return game.messages.contents
    .filter((m) => m.speaker?.token === ${JSON.stringify(bearer.id)} && JSON.stringify(m.flags?.dnd5e ?? {}).includes(${JSON.stringify(TERROR)}))
    .map((m) => m.id);`);

  // The bearer strikes the foe until a blow deals damage and the window offers the feat: the offer is taken.
  let seen = null;
  const before = await terrorCards();
  const logStart = (await ctx.engineLog()).length;
  for (let n = 0; n < 14 && !seen; n++) {
    await h.setHp(foe, 120);
    await h.setHp(bearer, 60);
    const mark = (await ctx.engineLog()).length;
    // The scenario tool silences every reaction window by default: this use lets them open.
    const running = ctx.use({ tokenId: bearer.id, ...SCIMITAR, targetTokenIds: [foe.id], consume: false,
      usageConfig: { "dnd5e-combat": { autoReact: false } } }).catch((e) => ({ error: e.message }));
    let taken = null;
    for (const stop = Date.now() + 25000; !taken && Date.now() < stop;) {
      const r = await ctx.call("list-dialogs", { dialogsOnly: true, waitMs: 800 }).catch(() => null);
      const open = (r?.windows ?? [])[0] ?? null;
      if (open) {
        const offer = (open.buttons ?? []).find((b) => /Dragonscarred|Dragon's Terror/i.test(b.label ?? "")) ?? null;
        await ctx.call("answer-dialog", { id: open.id, button: offer ? offer.action ?? offer.label : "none" }).catch(() => {});
        if (offer) taken = { title: open.title, buttons: (open.buttons ?? []).map((b) => b.label) };
      } else if ((await ctx.engineLog()).slice(mark).some((l) => /: miss|action resolved/.test(l))) {
        await h.pause(2500);
        const last = await ctx.call("list-dialogs", { dialogsOnly: true, waitMs: 800 }).catch(() => null);
        if (!(last?.windows ?? []).length) break;
      }
    }
    await running;
    if (taken) seen = { taken, tries: n + 1 };
  }
  h.log(`the window after the blow: ${JSON.stringify(seen)}`);
  h.expect(!!seen, "check 1: after its weapon blow deals damage, the bearer is offered the feat's frightening save");
  // The engine's own line for the use: the bearer pays a Bonus Action for this feat (the card's flags do not name the activity).
  const used = await h.until(async () => (await ctx.engineLog()).slice(logStart).some((l) => /: bonus \(Dragonscarred\)/.test(l)), 20);
  h.log(`the feat's save cards: ${before.length} before, ${(await terrorCards()).length} after`);
  h.expect(!!seen && used, "check 2: the offer taken, the bearer uses the feat's save activity");
  // Whatever the window's save gave, a dialog left open is closed and the foe starts clean.
  await h.script(`for (const d of [...foundry.applications.instances.values()].filter((x) => x.rendered && /Dialog/.test(x.constructor.name)))
    await d.close(); return true;`);
  await h.pause(1500);
  await ctx.removeStatusEffects(foe, "frightened");
  await h.pause(1000);

  // Still the bearer's turn: the save activity used directly until the foe fails it.
  const use = { caster: bearer, itemId, activityId: TERROR, targets: [foe] };
  if (!(await h.useUntil("failedSave", use, foe))) return;
  await h.until(async () => h.hasStatus(foe, "frightened"), 10);
  await h.nextTurn();
  h.expect(await h.hasStatus(foe, "frightened"), "check 3: the foe is still Frightened on its own turn");
  await h.nextTurn();
  h.expect(await h.hasStatus(foe, "frightened"), "check 4: the foe is still Frightened during the bearer's next turn");
  await h.nextTurn();
  const gone = await h.until(async () => !(await h.hasStatus(foe, "frightened")), 12);
  h.expect(gone, "check 5: the fright ends once the bearer's next turn is over");
});
