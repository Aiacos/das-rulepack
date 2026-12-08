// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./tce-feature-wizard-bladesinging-10-song-of-defense.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.dnd-tashas-cauldron.tcoe-character-options.Item.tcoeblaDefenseSo";
// The song the reaction depends on: the official Bladesong of the same book, its own activity.
const BLADESONG = "Compendium.dnd-tashas-cauldron.tcoe-character-options.Item.tcoeblaBladesong";
const INVOKE = "vwSuAkCkrrXnTIim";
const SONG_EFFECT = "Fw1uZD1bAT2jtg0r";
const FOE = "mmBanditCaptain0";
// The foe's own scimitar (its melee attack), as the played Protective Field scenario strikes with it.
const SCIMITAR = { itemId: "w3cX0piuU875Hc2M", activityId: "YOx3cikY6oPu6Ojh" };
const TRIES = 20;
// A page script: a free square beside a token, clear of other tokens, walls and sight blockers, or null.
const BESIDE = (id, me) => `const g = canvas.scene.grid.size; const t = canvas.scene.tokens.get(${JSON.stringify(id)});
  const at = { x: t._source.x, y: t._source.y };
  const rest = canvas.scene.tokens.contents.filter((o) => o.id !== ${JSON.stringify(me)} && o.id !== t.id);
  const centre = (p) => ({ x: p.x + g / 2, y: p.y + g / 2 });
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) {
    const c = { x: at.x + dx * g, y: at.y + dy * g };
    if (rest.some((o) => o._source.x < c.x + g && c.x < o._source.x + (o.width ?? 1) * g
      && o._source.y < c.y + g && c.y < o._source.y + (o.height ?? 1) * g)) continue;
    if (["move", "sight"].some((type) => CONFIG.Canvas.polygonBackends[type]
      .testCollision(centre(at), centre(c), { type, mode: "any" }))) continue;
    return c;
  }
  return null;`;

// covers: struck while the song is off, the wizard is not offered the feature; with the song on, it is offered and taken
// before the damage lands, one spell slot is spent and the damage drops by five times that slot's level.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const wizard = await h.caster();
  const foe = wizard ? await h.target(FOE, "Lanceur") : null;
  if (!wizard || !foe) { h.expect(false, "the creatures could not be placed"); return; }
  const actor = h.actorOf(wizard);

  const songId = await h.give(wizard, BLADESONG);
  const itemId = await h.give(wizard, ITEM);
  await h.pause(1500);
  const name = await h.script(`return ${actor}.items.get(${JSON.stringify(itemId)})?.name ?? null;`);
  if (!name) { h.expect(false, "the lent feature could not be read"); return; }
  const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

  // Two slots of each of levels 1 to 3, none above (the lending puts the caster's slots back), and no temporary hit points.
  const levels = {};
  for (let n = 1; n <= 9; n++) {
    levels[`system.spells.spell${n}.override`] = n <= 3 ? 2 : 0;
    levels[`system.spells.spell${n}.value`] = n <= 3 ? 2 : 0;
  }
  const refill = () => h.script(`await ${actor}.update(${JSON.stringify(levels)}); return true;`);
  const temp0 = await h.script(`return Number(${actor}.system.attributes.hp.temp) || 0;`);
  ctx.restore(() => h.script(`await ${actor}.update({ "system.attributes.hp.temp": ${Number(temp0) || 0} }); return true;`).catch(() => {}));
  await h.script(`await ${actor}.update({ "system.attributes.hp.temp": 0 }); return true;`);
  const slots = () => h.script(`const s = ${actor}.system.spells;
    return [1, 2, 3].map((n) => Number(s["spell" + n]?.value) || 0);`);

  // Everyone is asked for their reaction during the run, then the setting is put back. No combat: the Reaction stays available.
  const asked = await ctx.engine("setting", { key: "reactionPrompts", value: "ask" });
  ctx.restore(() => ctx.engine("setting", { key: "reactionPrompts", value: asked?.before ?? "level" }).catch(() => {}));

  // The foe beside the wizard.
  const beside = await h.script(BESIDE(wizard.id, foe.id));
  if (!beside) { h.expect(false, "no free square beside the wizard"); return; }
  await ctx.call("move-token", { tokenId: foe.id, x: beside.x, y: beside.y, elevation: 0 });
  await h.pause(1000);

  // One blow of the foe at the wizard: every window that opens gets the feature's button when `take` and it offers one,
  // "none" otherwise. Returns what was seen, or null when the blow dealt no damage.
  const strike = async (take) => {
    await h.setHp(wizard, 60);
    await h.setHp(foe, 60);
    await refill();
    await h.pause(400);
    const slots0 = await slots();
    const hp0 = await h.hp(wizard);
    const mark = (await ctx.engineLog()).length;
    let used = null;
    let offered = false;
    let taken = false;
    const running = ctx.use({ tokenId: foe.id, ...SCIMITAR, targetTokenIds: [wizard.id], consume: false,
      usageConfig: { "dnd5e-combat": { autoReact: false } } }).then((u) => { used = u; return u; })
      .catch((e) => ({ error: e.message }));
    for (const stop = Date.now() + 40000; Date.now() < stop;) {
      const r = await ctx.call("list-dialogs", { dialogsOnly: true, waitMs: 800 }).catch(() => null);
      const open = (r?.windows ?? [])[0] ?? null;
      if (open) {
        const offer = (open.buttons ?? []).find((b) => String(b.label ?? "").includes(name)) ?? null;
        if (offer) offered = true;
        if (offer && take) taken = true;
        await ctx.call("answer-dialog", { id: open.id, button: (offer && take) ? offer.action ?? offer.label : "none" }).catch(() => {});
      } else if ((await ctx.engineLog()).slice(mark).some((l) => /: miss|action resolved/.test(l))) {
        await h.pause(2500);
        if (!((await ctx.call("list-dialogs", { dialogsOnly: true, waitMs: 800 }).catch(() => null))?.windows ?? []).length) break;
      }
    }
    await running;
    await h.pause(3500);
    const damage = used?.usageMessageId ? (await ctx.messagesSince(used.usageMessageId)).filter((m) => m.type === "damage")
      .flatMap((m) => m.rolls ?? []).reduce((sum, roll) => sum + (Number(roll.total) || 0), 0) : 0;
    if (!(damage >= 1)) return null;
    const lines = (await ctx.engineLog()).slice(mark);
    const line = lines.map((l) => new RegExp(`reacts \\(${escaped}[^)]*\\): damage reduced by (\\d+)`).exec(l)).find(Boolean) ?? null;
    const slots1 = await slots();
    const seen = { offered, taken, damage, reduced: line ? Number(line[1]) : null, lost: hp0 - (await h.hp(wizard)), slots0, slots1 };
    h.log(`blow: ${JSON.stringify(seen)}`);
    return seen;
  };

  // Song off: a blow that lands brings no offer of the feature.
  let off = null;
  for (let n = 0; n < TRIES && !off; n++) off = await strike(false);
  h.expect(!!off && !off.offered, "check 1: struck while the song is off, the wizard is not offered the feature");

  // The song invoked (no use of the item spent).
  // The name of the song's own effect, read from the lent item: the copy its activity places carries it.
  const songName = await h.script(`return ${actor}.items.get(${JSON.stringify(songId)})?.effects.get(${JSON.stringify(SONG_EFFECT)})?.name ?? null;`);
  const placed = await h.fresh(wizard);
  const songEffects = async () => (await placed()).filter((e) => (!!songName && e.name === songName)
    || String(e?.origin ?? "").includes(`Item.${songId}`));
  ctx.restore(async () => {
    for (const e of await placed().catch(() => [])) {
      await h.script(`await ${actor}.effects.get(${JSON.stringify(e?._id ?? e?.id)})?.delete(); return true;`).catch(() => {});
    }
  });
  const invoked = await ctx.use({ tokenId: wizard.id, itemId: songId, activityId: INVOKE, targetTokenIds: [], consume: false });
  if (invoked?.usageMessageId) await ctx.settle(invoked.usageMessageId).catch(() => null);
  const on = await h.until(async () => (await songEffects()).length >= 1, 16);
  h.expect(on, "check 2: the invoked song places its effect on the wizard");
  if (!on) return;

  // Song on: the blow lands, the feature is offered and taken.
  let with_ = null;
  for (let n = 0; n < TRIES && !(with_?.taken); n++) with_ = await strike(true);
  h.expect(!!with_ && with_.offered && with_.taken && with_.reduced !== null,
    "check 3: struck while the song is on, the wizard is offered the feature before the damage lands, and takes it");
  // The slot spent: exactly one level lost exactly one slot.
  const drops = with_ ? with_.slots0.map((v, i) => v - with_.slots1[i]) : [];
  const level = drops.filter((d) => d !== 0).length === 1 && drops.includes(1) ? drops.indexOf(1) + 1 : null;
  h.expect(!!with_ && level !== null && with_.reduced === Math.min(with_.damage, 5 * level),
    "check 4: one spell slot is spent and the damage drops by five times its level");
  h.expect(!!with_ && with_.reduced !== null && with_.lost === Math.max(0, with_.damage - with_.reduced),
    "check 5: the wizard loses the rolled damage less the reduction, and is not healed by the feature's roll");
  await h.script(`const open = [...foundry.applications.instances.values()]
      .filter((x) => x.rendered && /Dialog/.test(x.constructor.name));
    for (const d of open) await d.close(); return true;`);
});
