// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./wow-monster-bear-form-reaction-growl.json", { with: { type: "json" } })).default;
// The monster is placed from its compendium actor; the feature is its own embedded item (the id at the end of the item uuid
// Compendium.dnd-world-warcraft.actors.Actor.wowBearForm17Lnh.Item.M4l7zCxsRWSIgcOV), offered by the engine's window.
const CREATURE = ["Compendium.dnd-world-warcraft.actors.Actor.wowBearForm17Lnh", "wowBearForm17Lnh"];
const ALLY = "mmBerserker00000";
const FOE = "mmBanditCaptain0";
const SCIMITAR = { itemId: "w3cX0piuU875Hc2M", activityId: "YOx3cikY6oPu6Ojh" };
const OFFER = /Growl/i;
// A free square (for a one-square token `me`) touching every token of `ids`, sizes counted, with no wall between it and the
// first of them.
const TOUCHING = (ids, me) => `const g = canvas.scene.grid.size; const ids = ${JSON.stringify(ids)};
  const toks = ids.map((id) => canvas.scene.tokens.get(id));
  if (toks.some((t) => !t)) return null;
  const box = (t) => ({ x: t._source.x, y: t._source.y, w: (t.width ?? 1) * g, h: (t.height ?? 1) * g });
  const rest = canvas.scene.tokens.contents.filter((o) => o.id !== ${JSON.stringify(me)});
  const gap = (c, b) => Math.max(Math.max(b.x - (c.x + g), c.x - (b.x + b.w), 0), Math.max(b.y - (c.y + g), c.y - (b.y + b.h), 0));
  const a = box(toks[0]);
  const centre = (p, w = g, hh = g) => ({ x: p.x + w / 2, y: p.y + hh / 2 });
  for (let x = a.x - g; x <= a.x + a.w; x += g) {
    for (let y = a.y - g; y <= a.y + a.h; y += g) {
      const c = { x, y };
      if (toks.some((t) => gap(c, box(t)) > 0)) continue;
      if (rest.some((o) => o._source.x < c.x + g && c.x < o._source.x + (o.width ?? 1) * g
        && o._source.y < c.y + g && c.y < o._source.y + (o.height ?? 1) * g)) continue;
      if (["move", "sight"].some((type) => CONFIG.Canvas.polygonBackends[type]
        .testCollision(centre(a, a.w, a.h), centre(c), { type, mode: "any" }))) continue;
      return c;
    }
  }
  return null;`;

// covers: a foe beside the bear attacking the bear itself opens no Growl offer; attacking an ally that stands beside the bear,
// it does, and the bear taking it gives that attack roll Disadvantage.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const cast = await h.cast({ bear: CREATURE, ally: ALLY }, { near: "Cible lointaine", disposition: 1 });
  const bear = cast?.bear;
  const ally = cast?.ally;
  const others = bear && ally ? await h.cast({ foe: FOE }, { near: "Lanceur", disposition: -1 }) : null;
  const foe = others?.foe;
  if (!bear || !ally || !foe) { h.expect(false, "the creatures could not be placed"); return; }
  await h.pause(1000);
  // The ally beside the bear, then the foe beside both.
  const allyAt = await h.script(TOUCHING([bear.id], ally.id));
  if (!allyAt) { h.expect(false, "no free square beside the bear"); return; }
  await ctx.call("move-token", { tokenId: ally.id, x: allyAt.x, y: allyAt.y, elevation: 0 });
  await h.pause(1000);
  const foeAt = await h.script(TOUCHING([bear.id, ally.id], foe.id));
  if (!foeAt) { h.expect(false, "no free square beside both the bear and the ally"); return; }
  await ctx.call("move-token", { tokenId: foe.id, x: foeAt.x, y: foeAt.y, elevation: 0 });
  await h.pause(1000);
  // Everyone is asked for their reaction during the run, then the setting is put back.
  const asked = await ctx.engine("setting", { key: "reactionPrompts", value: "ask" });
  ctx.restore(() => ctx.engine("setting", { key: "reactionPrompts", value: asked?.before ?? "level" }).catch(() => {}));
  // The mode of the last attack roll a token made (1, 0, -1).
  const lastMode = (token) => h.script(`const m = game.messages.contents
    .filter((x) => x.type === "attack" && x.speaker?.token === ${JSON.stringify(token.id)}).at(-1);
    return m?.rolls?.[0]?.options?.advantageMode ?? null;`);

  // One scimitar attack of the foe with reaction windows open: the Growl offer is taken when `take`, any other window is
  // declined. What was offered, the engine's lines, and the attack roll's mode.
  const attack = async (target, take) => {
    // The Bear Form statblock is a form template with a hit point maximum of 0: the maximum is raised for the run, or the
    // first blow kills the bear and a dead bear is offered nothing.
    for (const t of [bear, target]) {
      await h.script(`const a = ${h.actorOf(t)}; if ((a?.system?.attributes?.hp?.max ?? 0) < 80)`
        + ` await a.update({ "system.attributes.hp.max": 80 }); return true;`);
      await h.script(`await ${h.actorOf(t)}.update({ "system.attributes.hp.value": 80 }); return true;`);
    }
    await h.setHp(target, 80);
    const mark = (await ctx.engineLog()).length;
    // The scenario tool silences every reaction by default: this use lets them open.
    const running = ctx.use({ tokenId: foe.id, ...SCIMITAR, targetTokenIds: [target.id], consume: false,
      usageConfig: { "dnd5e-combat": { autoReact: false } } }).catch((e) => ({ error: e.message }));
    let offered = false;
    let taken = false;
    for (const stop = Date.now() + 25000; Date.now() < stop;) {
      const r = await ctx.call("list-dialogs", { dialogsOnly: true, waitMs: 800 }).catch(() => null);
      const open = (r?.windows ?? [])[0] ?? null;
      if (open) {
        const offer = (open.buttons ?? []).find((b) => OFFER.test(b.label ?? "")) ?? null;
        if (offer) offered = true;
        const pick = offer && take ? offer.action ?? offer.label : "none";
        await ctx.call("answer-dialog", { id: open.id, button: pick }).catch(() => {});
        if (offer && take) taken = true;
      } else if ((await ctx.engineLog()).slice(mark).some((l) => /: miss|: hit|action resolved/.test(l))) {
        await h.pause(2500);
        const last = await ctx.call("list-dialogs", { dialogsOnly: true, waitMs: 800 }).catch(() => null);
        if (!(last?.windows ?? []).length) break;
      }
    }
    await running;
    await h.pause(2500);
    const lines = (await ctx.engineLog()).slice(mark).map((l) => l.replace(/^dnd5e-combat \| /, "").slice(0, 160));
    return { offered, taken, mode: await lastMode(foe), growled: lines.some((l) => /reacts before .*Growl.*\(Disadvantage\)/.test(l)),
      lines: lines.filter((l) => /react|hit|miss/i.test(l)) };
  };

  // The foe attacks the bear itself: no offer.
  const self = await attack(bear, false);
  h.log(`the foe attacks the bear: ${JSON.stringify(self).slice(0, 600)}`);
  h.expect(!self.offered && self.mode === 0, "check 1: an attack on the bear itself opens no Growl offer");

  // The foe attacks the ally beside the bear: the offer comes, is taken, and the roll has Disadvantage.
  const other = await attack(ally, true);
  h.log(`the foe attacks the ally: ${JSON.stringify(other).slice(0, 600)}`);
  h.expect(other.taken && other.growled, "check 2: an attack on an ally beside the bear offers it Growl, and it is taken");
  h.expect(other.mode === -1, "check 3: that attack roll is made with Disadvantage");
});
