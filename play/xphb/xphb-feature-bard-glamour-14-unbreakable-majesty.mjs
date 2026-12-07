// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./xphb-feature-bard-glamour-14-unbreakable-majesty.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.dnd-players-handbook.classes.Item.phbbrdUnbreakabl";
const ASSUME = "FyhxcGTa0d3Q8Oum";
const EFFECT = "KN7yYmUNAlfO4onh";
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

// covers: the presence on, a hit on the bearer offers the save at no Reaction cost and a failed save makes it miss; Incapacitated ends it.
export default handWritten(json, async (h) => {
  const { ctx } = h;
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
  const asked = await ctx.engine("setting", { key: "reactionPrompts", value: "ask" });
  ctx.restore(() => ctx.engine("setting", { key: "reactionPrompts", value: asked?.before ?? "level" }).catch(() => {}));

  // The presence assumed (no use of the item spent: the runner settles it); its effect is watched by name or origin.
  const name = await h.script(`return ${h.actorOf(bearer)}.items.get(${JSON.stringify(itemId)})?.effects.get(${JSON.stringify(EFFECT)})?.name ?? null;`);
  const placed = await h.fresh(bearer);
  const presence = async () => (await placed()).filter((e) => e.name === name || String(e?.origin ?? "").includes(`Item.${itemId}`));
  const used = await ctx.use({ tokenId: bearer.id, itemId, activityId: ASSUME, targetTokenIds: [], consume: false });
  if (used?.usageMessageId) await ctx.settle(used.usageMessageId).catch(() => null);
  const on = await h.until(async () => (await presence()).length >= 1, 16);
  h.log(`effect name: ${name}, presence effects: ${(await presence()).length}`);
  h.expect(!!name && on, "check 1: assuming the presence places its effect on the bearer");
  if (!on) return;

  // The foe strikes the bearer; each offer of the feature is taken; until a hit is turned into a miss by a failed save.
  let missed = null; let offers = 0; let stood = 0;
  for (let n = 0; n < 25 && !missed; n++) {
    await h.setHp(bearer, 60);
    const mark = (await ctx.engineLog()).length;
    // The scenario tool silences every reaction by default: this use lets them open.
    const running = ctx.use({ tokenId: foe.id, ...SCIMITAR, targetTokenIds: [bearer.id], consume: false,
      usageConfig: { "dnd5e-combat": { autoReact: false } } }).catch((e) => ({ error: e.message }));
    let taken = false;
    for (const stop = Date.now() + 25000; Date.now() < stop;) {
      const r = await ctx.call("list-dialogs", { dialogsOnly: true, waitMs: 800 }).catch(() => null);
      const open = (r?.windows ?? [])[0] ?? null;
      if (open) {
        const offer = (open.buttons ?? []).find((b) => /Unbreakable Majesty|Recoil Save/i.test(b.label ?? "")) ?? null;
        await ctx.call("answer-dialog", { id: open.id, button: offer ? offer.action ?? offer.label : "none" }).catch(() => {});
        if (offer) { taken = true; offers += 1; }
      } else if ((await ctx.engineLog()).slice(mark).some((l) => /: miss|action resolved/.test(l))) {
        await h.pause(2500);
        const last = await ctx.call("list-dialogs", { dialogsOnly: true, waitMs: 800 }).catch(() => null);
        if (!(last?.windows ?? []).length) break;
      }
    }
    await running;
    await h.pause(2000);
    const lines = (await ctx.engineLog()).slice(mark).map((l) => l.replace(/^dnd5e-combat \| /, "").slice(0, 160));
    if (lines.some((l) => /Unbreakable Majesty.*the hit stands/.test(l))) stood += 1;
    if (taken && lines.some((l) => /Unbreakable Majesty.*the attack misses/.test(l))) {
      missed = { tries: n + 1, lines: lines.filter((l) => /Unbreakable|saving throw|miss|hit|reaction/i.test(l)) };
    }
  }
  h.log(`offers taken: ${offers}, saves made by the foe: ${stood}, miss: ${JSON.stringify(missed)?.slice(0, 900)}`);
  h.expect(!!missed, "check 2: hit while the presence lasts, the foe's failed Charisma save turns the hit into a miss");

  // Incapacitated, the bearer loses the presence (the item's own data only lasts one minute).
  await h.status(bearer, "incapacitated");
  const off = await h.until(async () => (await presence()).length === 0, 16);
  h.expect(off, "check 3: the presence ends once the bearer is Incapacitated");
});
