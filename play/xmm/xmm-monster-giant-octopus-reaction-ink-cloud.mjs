// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import(
  "./xmm-monster-giant-octopus-reaction-ink-cloud.json", { with: { type: "json" } })).default;
// The monster placed from Compendium.dnd-monster-manual.actors.Actor.mmGiantOctopus00 (feature mmInkCloud000000).
const CREATURE = "mmGiantOctopus00";
const FOE = "mmBanditCaptain0";
const SCIMITAR = { itemId: "w3cX0piuU875Hc2M", activityId: "YOx3cikY6oPu6Ojh" };
const HP = 40;

export default handWritten(json, async (h) => {
  const { ctx } = h;
  const cast = await h.cast({ creature: CREATURE }, { near: "Cible lointaine", disposition: -1 });
  const octopus = cast?.creature;
  const others = octopus ? await h.cast({ foe: FOE }, { near: "Lanceur", disposition: 1 }) : null;
  const foe = others?.foe;
  if (!octopus || !foe) { h.expect(false, "the creatures could not be placed"); return; }
  await h.pause(1000);
  // A free square touching the octopus (a Large token: two squares wide), with no wall in between.
  const beside = await h.script(`const g = canvas.scene.grid.size;
    const t = canvas.scene.tokens.get(${JSON.stringify(octopus.id)});
    const w = t.width ?? 1; const ht = t.height ?? 1;
    const at = { x: t._source.x, y: t._source.y }; const me = ${JSON.stringify(foe.id)};
    const rest = canvas.scene.tokens.contents.filter((o) => o.id !== me && o.id !== t.id);
    const mid = { x: at.x + (w * g) / 2, y: at.y + (ht * g) / 2 };
    const centre = (p) => ({ x: p.x + g / 2, y: p.y + g / 2 });
    for (const [dx, dy] of [[w, 0], [-1, 0], [0, ht], [0, -1]]) {
      const c = { x: at.x + dx * g, y: at.y + dy * g };
      if (c.x < 0 || c.y < 0) continue;
      if (rest.some((o) => o._source.x < c.x + g && c.x < o._source.x + (o.width ?? 1) * g
        && o._source.y < c.y + g && c.y < o._source.y + (o.height ?? 1) * g)) continue;
      if (["move", "sight"].some((type) => CONFIG.Canvas.polygonBackends[type]
        .testCollision(mid, centre(c), { type, mode: "any" }))) continue;
      return c;
    }
    return null;`);
  if (!beside) { h.expect(false, "no free square beside the octopus"); return; }
  await ctx.call("move-token", { tokenId: foe.id, x: beside.x, y: beside.y, elevation: 0 });
  await h.pause(1000);
  // Everyone is asked for their reaction during the run, then the setting is put back.
  const asked = await ctx.engine("setting", { key: "reactionPrompts", value: "ask" });
  ctx.restore(() => ctx.engine("setting", { key: "reactionPrompts", value: asked?.before ?? "level" }).catch(() => {}));
  const hpOf = async () => { const v = await h.hp(octopus); return typeof v === "number" ? v : Number(v?.value); };

  // The foe strikes until the octopus, hurt, is offered its Ink Cloud; the offer is declined (the cloud is not played).
  let seen = null;
  for (let n = 0; n < 30 && !seen; n++) {
    await h.setHp(octopus, HP);
    const before = await hpOf();
    const mark = (await ctx.engineLog()).length;
    // The scenario tool silences every reaction by default: this use lets them open.
    const running = ctx.use({ tokenId: foe.id, ...SCIMITAR, targetTokenIds: [octopus.id], consume: false,
      usageConfig: { "dnd5e-combat": { autoReact: false } } }).catch((e) => ({ error: e.message }));
    let offered = null;
    for (const stop = Date.now() + 25000; !offered && Date.now() < stop;) {
      const r = await ctx.call("list-dialogs", { dialogsOnly: true, waitMs: 800 }).catch(() => null);
      const open = (r?.windows ?? [])[0] ?? null;
      if (open) {
        const offer = (open.buttons ?? []).find((b) => /Ink Cloud/i.test(b.label ?? "")) ?? null;
        if (offer) offered = { title: open.title, buttons: (open.buttons ?? []).map((b) => b.label) };
        await ctx.call("answer-dialog", { id: open.id, button: "none" }).catch(() => {});
      } else if ((await ctx.engineLog()).slice(mark).some((l) => /: miss|action resolved/.test(l))) {
        await h.pause(2500);
        const last = await ctx.call("list-dialogs", { dialogsOnly: true, waitMs: 800 }).catch(() => null);
        if (!(last?.windows ?? []).length) break;
      }
    }
    await running;
    await h.pause(2000);
    if (offered) seen = { tries: n + 1, offered, before, after: await hpOf() };
  }
  h.log(`the octopus's reaction window: ${JSON.stringify(seen)?.slice(0, 600)}`);
  h.expect(!!seen, "check 1: hurt by the foe's blade, the octopus is offered its Ink Cloud reaction");
  h.expect(!!seen && Number.isFinite(seen.after) && seen.after < seen.before,
    "check 2: the offer came on a strike that took Hit Points from the octopus");
});
