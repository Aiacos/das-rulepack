// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./tce-item-guardian-emblem.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.dnd-tashas-cauldron.tcoe-magic-items.Item.tcoeGuardianEmbl";
const FOE = "mmBanditCaptain0";
// The foe's own scimitar (its melee attack), as other played scenarios of this pack strike with it.
const SCIMITAR = { itemId: "w3cX0piuU875Hc2M", activityId: "YOx3cikY6oPu6Ojh" };
const TRIES = 20;
// A page script: a free square beside a token, clear of other tokens, walls and sight blockers, or null.
const BESIDE = (id, me) => `const g = canvas.scene.grid.size; const t = canvas.scene.tokens.get(${JSON.stringify(id)});
  const at = { x: t._source.x, y: t._source.y };
  const rest = canvas.scene.tokens.contents.filter((o) => o.id !== ${JSON.stringify(me)} && o.id !== t.id);
  const centre = (p) => ({ x: p.x + g / 2, y: p.y + g / 2 });
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) {
    const c = { x: at.x + dx * g, y: at.y + dy * g };
    if (c.x < 0 || c.y < 0 || c.x + g > canvas.dimensions.width || c.y + g > canvas.dimensions.height) continue;
    if (rest.some((o) => o._source.x < c.x + g && c.x < o._source.x + (o.width ?? 1) * g
      && o._source.y < c.y + g && c.y < o._source.y + (o.height ?? 1) * g)) continue;
    if (["move", "sight"].some((type) => CONFIG.Canvas.polygonBackends[type]
      .testCollision(centre(at), centre(c), { type, mode: "any" }))) continue;
    return c;
  }
  return null;`;

// covers: the foe's critical range is widened so that its hits are critical; struck, the wearer is offered the emblem, takes it,
// the hit stays a hit but is no longer critical (the engine's own line and the resolution say so), and one charge is spent.
// Without the rule the emblem opens no window and the critical stands.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const wearer = await h.caster();
  const actor = h.actorOf(wearer);
  const itemId = await h.give(wearer, ITEM);
  const item = `${actor}?.items.get(${JSON.stringify(itemId)})`;
  // Worn (and attuned, should the item ask for it): the engine reads the reactions of worn equipment only.
  await h.script(`await ${item}?.update({ "system.equipped": true, "system.attuned": true }); return true;`);
  ctx.restore(() => h.script(`await ${item}?.update({ "system.equipped": false, "system.attuned": false }); return true;`)
    .catch(() => {}));
  const name = await h.script(`return ${item}?.name ?? null;`);
  const placed = await h.cast({ foe: FOE }, { near: "Lanceur", disposition: -1 });
  const foe = placed?.foe;
  if (!name || !foe) { h.expect(false, "the emblem or the foe could not be placed"); return; }
  await h.pause(1000);
  const spot = await h.script(BESIDE(wearer.id, foe.id));
  if (!spot) { h.expect(false, "no free square beside the wearer"); return; }
  await ctx.call("move-token", { tokenId: foe.id, x: spot.x, y: spot.y, elevation: 0 });
  await h.pause(1000);

  // The foe's scimitar scores a critical hit on 2-20 for the run (put back after it).
  const WIDEN = (n) => `const a = ${h.actorOf(foe)}; const i = a?.items.get(${JSON.stringify(SCIMITAR.itemId)});
    if (!a || !i) return false;
    await a.update({ "flags.dnd5e.weaponCriticalThreshold": ${n} });
    await i.update({ "system.critical.threshold": ${n}, "system.activities.${SCIMITAR.activityId}.attack.critical.threshold": ${n} });
    return true;`;
  ctx.restore(() => h.script(WIDEN("null")).catch(() => null));
  await h.script(WIDEN(2));

  // Everyone is asked for their reaction during the run, then the setting is put back. No combat: the Reaction stays available.
  const asked = await ctx.engine("setting", { key: "reactionPrompts", value: "ask" });
  ctx.restore(() => ctx.engine("setting", { key: "reactionPrompts", value: asked?.before ?? "level" }).catch(() => {}));
  const spent = () => h.script(`return ${item}?.system.uses?.spent ?? null;`);
  const refill = () => h.script(`await ${item}?.update({ "system.uses.spent": 0 }); return true;`);
  ctx.restore(() => refill().catch(() => {}));
  const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

  // The foe strikes until the emblem is offered and taken; any other window is declined.
  let seen = null;
  for (let n = 0; n < TRIES && !seen; n++) {
    await h.setHp(wearer, 60);
    await refill();
    await h.pause(400);
    const before = await spent();
    const mark = (await ctx.engineLog()).length;
    let used = null;
    // The scenario tool silences every reaction by default: this use lets them open.
    const running = ctx.use({ tokenId: foe.id, ...SCIMITAR, targetTokenIds: [wearer.id], consume: false,
      usageConfig: { "dnd5e-combat": { autoReact: false } } }).then((u) => { used = u; return u; })
      .catch((e) => ({ error: e.message }));
    let taken = false;
    for (const stop = Date.now() + 30000; Date.now() < stop;) {
      const r = await ctx.call("list-dialogs", { dialogsOnly: true, waitMs: 800 }).catch(() => null);
      const open = (r?.windows ?? [])[0] ?? null;
      if (open) {
        const offer = (open.buttons ?? []).find((b) => String(b.label ?? "").includes(name)) ?? null;
        if (offer) taken = true;
        await ctx.call("answer-dialog", { id: open.id, button: offer ? offer.action ?? offer.label : "none" }).catch(() => {});
      } else if ((await ctx.engineLog()).slice(mark).some((l) => /: miss|action resolved/.test(l))) {
        await h.pause(2500);
        if (!((await ctx.call("list-dialogs", { dialogsOnly: true, waitMs: 800 }).catch(() => null))?.windows ?? []).length) break;
      }
    }
    await running;
    await h.pause(2500);
    if (!taken) continue;
    const resolution = used?.usageMessageId ? await ctx.settle(used.usageMessageId).catch(() => null) : null;
    const target = (resolution?.targets ?? []).find((t) => typeof t?.token === "string" && t.token.endsWith(`.Token.${wearer.id}`));
    const lines = (await ctx.engineLog()).slice(mark).map((l) => l.replace(/^dnd5e-combat \| /, ""));
    seen = { try: n + 1, plain: lines.some((l) => new RegExp(`${escaped}[^,]*, the Critical Hit becomes a normal hit`).test(l)),
      hit: target?.hit === true, critical: target?.critical === true, uncritted: target?.uncritted === true,
      uses: [before, await spent()] };
  }
  h.log(`emblem taken: ${JSON.stringify(seen)}`);
  h.expect(!!seen && seen.plain, "check 1: critically hit, the wearer is offered the emblem, takes it, and the critical becomes a normal hit");
  h.expect(!!seen && seen.hit && !seen.critical && seen.uncritted, "check 2: the resolution keeps the hit and drops the critical");
  h.expect(!!seen && seen.uses[1] === seen.uses[0] + 1, "check 3: one charge of the emblem is spent");
  await h.script(`const open = [...foundry.applications.instances.values()]
      .filter((x) => x.rendered && /Dialog/.test(x.constructor.name));
    for (const d of open) await d.close(); return true;`);
});
