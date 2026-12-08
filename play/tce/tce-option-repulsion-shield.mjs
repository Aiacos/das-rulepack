// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./tce-option-repulsion-shield.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.dnd-tashas-cauldron.tcoe-character-options.Item.tcoeRepulsionShi";
// The infusion laid on a carried item through dnd5e's own method, the item worn and attuned; returns the id of the copy of
// the infusion's rider activity on that item (dnd5e marks it `dependentOn`), null when there is none.
const INFUSED = (actor, featId, itemId) => `const a = ${actor}; const feat = a.items.get(${JSON.stringify(featId)});
  const item = a.items.get(${JSON.stringify(itemId)});
  const act = feat?.system.activities.find((x) => x.type === "enchant");
  const profile = act?.toObject().effects?.[0]?._id;
  if (!act || !item || !profile) return null;
  await act.applyEnchantment(profile, item, {});
  await new Promise((r) => setTimeout(r, 2000));
  await item.update({ "system.equipped": true, "system.attuned": true });
  return item.system.activities.find((x) => x.flags?.dnd5e?.dependentOn)?.id ?? null;`;
const SHIELD = "Shield";
const FOE = "mmBanditCaptain0";
const SCIMITAR = { itemId: "w3cX0piuU875Hc2M", activityId: "YOx3cikY6oPu6Ojh" };
// A free square beside a token, with no wall in between.
const BESIDE = (id, me) => `const g = canvas.scene.grid.size; const t = canvas.scene.tokens.get(${JSON.stringify(id)});
  const at = { x: t._source.x, y: t._source.y };
  const rest = canvas.scene.tokens.contents.filter((o) => o.id !== ${JSON.stringify(me)} && o.id !== t.id);
  const centre = (p) => ({ x: p.x + g / 2, y: p.y + g / 2 });
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const c = { x: at.x + dx * g, y: at.y + dy * g };
    if (c.x < 0 || c.y < 0) continue;
    if (rest.some((o) => o._source.x < c.x + g && c.x < o._source.x + (o.width ?? 1) * g
      && o._source.y < c.y + g && c.y < o._source.y + (o.height ?? 1) * g)) continue;
    if (["move", "sight"].some((type) => CONFIG.Canvas.polygonBackends[type]
      .testCollision(centre(at), centre(c), { type, mode: "any" }))) continue;
    return c;
  }
  return null;`;

// covers: the infusion laid on a shield the caster wields; a foe hits the caster with a melee weapon, the Repulse reaction
// is offered, taken, and spends one of the shield's charges.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const bearer = await h.caster();
  const others = bearer ? await h.cast({ foe: FOE }, { near: "Lanceur", disposition: -1 }) : null;
  const foe = others?.foe;
  if (!bearer || !foe) { h.expect(false, "the creatures could not be placed"); return; }
  const actor = h.actorOf(bearer);
  const itemId = await h.give(bearer, ITEM);
  const shieldUuid = await h.script(`const p = game.packs.get("dnd5e.items");
    return (await p.getIndex()).find((e) => e.name === ${JSON.stringify(SHIELD)})?.uuid ?? null;`);
  const shieldId = shieldUuid ? await h.give(bearer, shieldUuid) : null;
  if (!shieldId) { h.expect(false, "the shield to infuse could not be lent"); return; }
  const repulse = await h.script(INFUSED(actor, itemId, shieldId));
  h.log(`the Repulse copy on the infused shield: ${repulse}`);
  h.expect(!!repulse, "check 0: the infusion puts its Repulse reaction on the shield");
  if (!repulse) return;
  await h.pause(800);
  const foeAt = await h.script(BESIDE(bearer.id, foe.id));
  if (!foeAt) { h.expect(false, "no free square beside the bearer"); return; }
  await ctx.call("move-token", { tokenId: foe.id, x: foeAt.x, y: foeAt.y, elevation: 0 });
  await h.pause(1000);
  // Everyone is asked for their reaction during the run, then the setting is put back.
  const asked = await ctx.engine("setting", { key: "reactionPrompts", value: "ask" });
  ctx.restore(() => ctx.engine("setting", { key: "reactionPrompts", value: asked?.before ?? "level" }).catch(() => {}));
  // The uses of the Repulse activity itself (the official item counts them on the activity, not on the item).
  const copy = `${actor}.items.get(${JSON.stringify(shieldId)})?.system.activities.get(${JSON.stringify(repulse)})`;
  const spent = () => h.script(`return ${copy}?.uses?.spent ?? null;`);
  ctx.restore(() => h.script(`await ${copy}?.update({ "uses.spent": 0 }); return true;`).catch(() => {}));
  const before = await spent();

  // The foe strikes until the bearer is offered the Repulse reaction: the offer is taken.
  let seen = null;
  for (let n = 0; n < 25 && !seen; n++) {
    await h.setHp(bearer, 60);
    const mark = (await ctx.engineLog()).length;
    // The scenario tool silences every reaction by default: this use lets them open.
    const running = ctx.use({ tokenId: foe.id, ...SCIMITAR, targetTokenIds: [bearer.id], consume: false,
      usageConfig: { "dnd5e-combat": { autoReact: false } } }).catch((e) => ({ error: e.message }));
    let taken = null;
    for (const stop = Date.now() + 25000; !taken && Date.now() < stop;) {
      const r = await ctx.call("list-dialogs", { dialogsOnly: true, waitMs: 800 }).catch(() => null);
      const open = (r?.windows ?? [])[0] ?? null;
      if (open) {
        const offer = (open.buttons ?? []).find((b) => /Repulsion Shield|Repulse/i.test(b.label ?? "")) ?? null;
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
    if (taken) seen = { taken, tries: n + 1 };
  }
  const after = await spent();
  h.log(`the bearer is hit in melee: ${JSON.stringify(seen)?.slice(0, 600)}; Repulse uses spent ${before} -> ${after}`);
  h.expect(!!seen, "check 1: hit by a melee weapon attack, the bearer is offered the Repulse reaction");
  h.expect(!!seen && Number(after) === Number(before) + 1, "check 2: taking it spends one use of the Repulse activity");
});
