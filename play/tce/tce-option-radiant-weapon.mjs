// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./tce-option-radiant-weapon.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.dnd-tashas-cauldron.tcoe-character-options.Item.tcoeRadiantWeapo";
const CLUB = "Compendium.dnd5e.equipment24.Item.phbwepClub000000";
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
const FOE = "mmBanditCaptain0";
const SCIMITAR = { itemId: "w3cX0piuU875Hc2M", activityId: "YOx3cikY6oPu6Ojh" };
// A free square beside a token, with no wall in between.
const BESIDE = (id, me) => `const g = canvas.scene.grid.size; const t = canvas.scene.tokens.get(${JSON.stringify(id)});
  const at = { x: t._source.x, y: t._source.y }; const tw = t.width ?? 1;
  const rest = canvas.scene.tokens.contents.filter((o) => o.id !== ${JSON.stringify(me)} && o.id !== t.id);
  const centre = (p) => ({ x: p.x + g / 2, y: p.y + g / 2 });
  for (const [dx, dy] of [[tw, 0], [-1, 0], [0, tw], [0, -1]]) {
    const c = { x: at.x + dx * g, y: at.y + dy * g };
    if (c.x < 0 || c.y < 0) continue;
    if (rest.some((o) => o._source.x < c.x + g && c.x < o._source.x + (o.width ?? 1) * g
      && o._source.y < c.y + g && c.y < o._source.y + (o.height ?? 1) * g)) continue;
    if (["move", "sight"].some((type) => CONFIG.Canvas.polygonBackends[type]
      .testCollision(centre(at), centre(c), { type, mode: "any" }))) continue;
    return c;
  }
  return null;`;

// covers: the infusion is laid on a club the caster carries; a foe's scimitar then hits the caster, the infusion's reaction
// is offered and taken against the foe, and one of its charges is spent. The d20 is random: the swing is repeated until a
// hit opens the window. Without the rule a hit opens no window for the infusion at all.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const bearer = await h.caster();
  if (!bearer) { h.expect(false, "the caster could not be found"); return; }
  const actor = h.actorOf(bearer);
  const itemId = await h.give(bearer, ITEM);
  const clubId = await h.give(bearer, CLUB);
  const placed = await h.cast({ foe: FOE }, { near: "Lanceur", disposition: -1 });
  const foe = placed?.foe;
  if (!foe) { h.expect(false, "the foe could not be placed"); return; }
  await h.pause(1000);
  const foeAt = await h.script(BESIDE(bearer.id, foe.id));
  if (!foeAt) { h.expect(false, "no free square beside the caster"); return; }
  await ctx.call("move-token", { tokenId: foe.id, x: foeAt.x, y: foeAt.y, elevation: 0 });
  await h.pause(1000);

  // 1. The infusion laid on the club: its reaction is copied onto the club, with the weapon's charges.
  const reaction = await h.script(INFUSED(actor, itemId, clubId));
  await h.pause(1000);
  h.log(`the reaction's copy on the infused club: ${reaction}`);
  h.expect(!!reaction, "check 1: the infusion puts its reaction on the club the caster carries");
  if (!reaction) return;

  // Everyone is asked for their reaction during the run, then the setting is put back.
  const asked = await ctx.engine("setting", { key: "reactionPrompts", value: "ask" });
  ctx.restore(() => ctx.engine("setting", { key: "reactionPrompts", value: asked?.before ?? "level" }).catch(() => {}));
  const copy = `${actor}.items.get(${JSON.stringify(clubId)})?.system.activities.get(${JSON.stringify(reaction)})`;
  const spent = () => h.script(`return Number(${copy}?.uses?.spent) || 0;`);
  const refill = () => h.script(`await ${copy}?.update({ "uses.spent": 0 }); return true;`);
  ctx.restore(() => refill().catch(() => {}));
  await refill();
  const before = await spent();

  // 2. The foe strikes until the caster is offered the infusion's reaction: the offer is taken, any other window declined.
  let seen = null;
  for (let n = 0; n < 25 && !seen; n++) {
    await h.setHp(bearer, 60);
    await h.setHp(foe, 60);
    const mark = (await ctx.engineLog()).length;
    // The scenario tool silences every reaction by default: this use lets them open.
    const running = ctx.use({ tokenId: foe.id, ...SCIMITAR, targetTokenIds: [bearer.id], consume: false,
      usageConfig: { "dnd5e-combat": { autoReact: false } } }).catch((e) => ({ error: e.message }));
    let taken = null;
    for (const stop = Date.now() + 25000; !taken && Date.now() < stop;) {
      const r = await ctx.call("list-dialogs", { dialogsOnly: true, waitMs: 800 }).catch(() => null);
      const open = (r?.windows ?? [])[0] ?? null;
      if (open) {
        const offer = (open.buttons ?? []).find((b) => /Radiant/i.test(b.label ?? "")) ?? null;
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
  let after = before;
  await h.until(async () => (after = await spent()) !== before, 12);
  h.log(`the caster is hit: ${JSON.stringify(seen)?.slice(0, 600)}; charges spent ${before} -> ${after}`);
  h.expect(!!seen, "check 2: hit by the foe, the caster holding the infused weapon is offered the infusion's reaction");
  h.expect(!!seen && after === before + 1, "check 3: taking it spends one charge of the reaction");
});
