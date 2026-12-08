// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./tce-feature-paladin-watchers-20-mortal-bulwark.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.dnd-tashas-cauldron.tcoe-character-options.Item.tcoewatMortalBul";
const ACTIVATE = "Rt5wbqrpflkZVGL9";
const EFFECT = "ukirw2Eet7ITAC8m";
// A simple melee weapon of the SRD 2024 (dnd5e equipment24), lent to the caster for the run.
const CLUB = "Compendium.dnd5e.equipment24.Item.phbwepClub000000";
const SAVER = "mmBanditCaptain0";
const FAILER = "mmKnight00000000";
const MARK = "immune:mortal-bulwark";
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
// A page script: in the engine's reaction windows, the button naming the feature is pressed (handed back: the labels), any
// other reaction window is declined; null when none is open.
const ANSWER = (name) => `for (const app of foundry.applications.instances.values()) {
    const cls = app.options?.classes ?? [];
    if (!app.rendered || !app.element || !cls.includes("dnd5e-combat-reaction")) continue;
    const buttons = [...app.element.querySelectorAll("button[data-action]")];
    const labels = buttons.map((b) => b.textContent.trim()).filter(Boolean);
    const offer = buttons.find((b) => b.textContent.includes(${JSON.stringify(name)}));
    if (offer) { offer.click(); return { labels }; }
    buttons.find((b) => /Do not react/i.test(b.textContent))?.click();
  }
  return null;`;

// covers: the activated feature gives Advantage against a fiend, not a humanoid; a damaging club hit offers the Charisma save:
// a success marks a day of immunity, a failure banishes; the immune creature is not banished by a later failure.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const paladin = await h.caster();
  const foes = await h.cast({ saver: SAVER, failer: FAILER }, { near: "Lanceur", disposition: -1 });
  const saver = foes?.saver;
  const failer = foes?.failer;
  if (!paladin || !saver || !failer) { h.expect(false, "the creatures could not be placed"); return; }
  const actor = h.actorOf(paladin);
  const itemId = await h.give(paladin, ITEM);
  const clubId = await ctx.ensureItem(paladin, CLUB, { system: { equipped: true, proficient: 1 }, byUuid: true });
  await h.pause(1000);
  const names = await h.script(`const item = ${actor}?.items.get(${JSON.stringify(itemId)});
    return item ? { item: item.name, effect: item.effects.get(${JSON.stringify(EFFECT)})?.name ?? null } : null;`);
  if (!names?.item || !names.effect) { h.expect(false, "the lent item or its effect could not be read"); return; }

  // Both foes beside the paladin (a club reaches 5 feet).
  for (const foe of [saver, failer]) {
    const spot = await h.script(BESIDE(paladin.id, foe.id));
    if (!spot) { h.expect(false, "no free square beside the paladin"); return; }
    await ctx.call("move-token", { tokenId: foe.id, x: spot.x, y: spot.y, elevation: 0 });
    await h.pause(800);
  }
  // For the run: the first foe is a fiend that always saves, the second a humanoid that always fails (Charisma saves).
  const setFor = async (token, data) => {
    const was = await h.script(`const a = ${h.actorOf(token)}; return { type: a?._source?.system?.details?.type?.value ?? null,
      save: a?._source?.system?.abilities?.cha?.bonuses?.save ?? "" };`);
    ctx.restore(() => h.script(`await ${h.actorOf(token)}?.update({ "system.details.type.value": ${JSON.stringify(was?.type)},
      "system.abilities.cha.bonuses.save": ${JSON.stringify(was?.save ?? "")} }); return true;`).catch(() => {}));
    await h.script(`await ${h.actorOf(token)}.update(${JSON.stringify(data)}); return true;`);
  };
  await setFor(saver, { "system.details.type.value": "fiend", "system.abilities.cha.bonuses.save": "+40" });
  await setFor(failer, { "system.abilities.cha.bonuses.save": "-40" });
  // A banished token is hidden and flagged: put back visible at the end.
  for (const foe of [saver, failer]) {
    ctx.restore(() => h.script(`const t = canvas.scene.tokens.get(${JSON.stringify(foe.id)});
      if (t) { await t.unsetFlag("dnd5e-combat", "banished"); await t.update({ hidden: false }); } return true;`).catch(() => {}));
  }
  const banished = (token) => h.script(`const t = canvas.scene.tokens.get(${JSON.stringify(token.id)});
    return !!t && (t.hidden === true || !!t.getFlag("dnd5e-combat", "banished"));`);
  const immune = (token) => h.script(`return (${h.actorOf(token)}?.effects.contents ?? [])
    .some((e) => !e.disabled && e.flags?.["dnd5e-combat"]?.mark === ${JSON.stringify(MARK)});`);
  const reasons = (target) => ctx.engine("attackReasons", { attackerId: paladin.id, targetId: target.id, itemId: clubId });
  const fromFeature = (r) => (r?.advantage ?? []).includes(`content.${names.item}`);

  // Check 1: the bonus action places the feature's effect on the paladin (no use spent).
  const placed = await h.fresh(paladin);
  const used = await ctx.use({ tokenId: paladin.id, itemId, activityId: ACTIVATE, targetTokenIds: [], consume: false });
  if (used?.usageMessageId) await ctx.settle(used.usageMessageId).catch(() => null);
  const on = await h.until(async () => (await placed()).some((e) => e.name === names.effect
    || String(e?.origin ?? "").includes(`Item.${itemId}`)), 16);
  h.expect(on, "check 1: the feature's activity places its effect on the paladin");
  if (!on) return;

  // Check 2: Advantage from the feature against the fiend, not against the humanoid.
  const onFiend = await reasons(saver);
  const onHumanoid = await reasons(failer);
  h.log(`advantage vs fiend ${JSON.stringify(onFiend?.advantage ?? null)}; vs humanoid ${JSON.stringify(onHumanoid?.advantage ?? null)}`);
  h.expect(fromFeature(onFiend) && !!onHumanoid && !fromFeature(onHumanoid),
    "check 2: Advantage against a fiend while the effect lasts, not against a humanoid");

  // Every reaction window is asked for during the run, then the setting is put back.
  const asked = await ctx.engine("setting", { key: "reactionPrompts", value: "ask" });
  ctx.restore(() => ctx.engine("setting", { key: "reactionPrompts", value: asked?.before ?? "level" }).catch(() => {}));

  // Club swings at a foe until one hits; the window after the damage is answered with the feature. Handed back: the labels
  // of the window taken, or null.
  const strikeAndOffer = async (foe) => {
    for (let n = 0; n < 15; n++) {
      await h.setHp(foe, 50);
      await h.pause(400);
      let settled = null;
      const u = await ctx.use({ tokenId: paladin.id, itemId: clubId, activityType: "attack", targetTokenIds: [foe.id],
        consume: false, usageConfig: { "dnd5e-combat": { autoReact: false } } });
      const settling = (u?.usageMessageId ? ctx.settle(u.usageMessageId, { timeoutMs: 45000 }) : Promise.resolve(null))
        .catch(() => null).then((r) => { settled = { r }; return r; });
      let taken = null;
      let settledAt = 0;
      for (const stop = Date.now() + 45000; Date.now() < stop;) {
        taken = await h.script(ANSWER(names.item)).catch(() => null);
        if (taken) break;
        if (settled) {
          // A miss settles with no window to come; after a hit the window comes without waiting: eight seconds more.
          if (!(settled.r?.targets ?? []).some((t) => t.hit === true)) break;
          if (!settledAt) settledAt = Date.now();
          else if (Date.now() - settledAt > 8000) break;
        }
        await h.pause(400);
      }
      await settling;
      if (taken) return taken;
    }
    return null;
  };

  // Check 3: against the foe that saves, the offer is taken: it saves and is marked immune, not banished.
  const offered = await strikeAndOffer(saver);
  const marked = !!offered && await h.until(async () => (await immune(saver)) === true, 20);
  h.log(`offer on the saving foe: ${JSON.stringify(offered)}; immune ${marked}; banished ${await banished(saver)}`);
  h.expect(marked && !(await banished(saver)), "check 3: taken against a creature that saves, it is marked immune and stays");

  // Check 4: against the foe that fails, the offer is taken: it is banished.
  const offeredFail = await strikeAndOffer(failer);
  const gone = !!offeredFail && await h.until(async () => (await banished(failer)) === true, 20);
  h.log(`offer on the failing foe: ${JSON.stringify(offeredFail)}; banished ${gone}`);
  h.expect(gone, "check 4: taken against a creature that fails the save, it is banished");

  // Check 5: the immune foe now fails every Charisma save, yet the feature does not banish it.
  await setFor(saver, { "system.abilities.cha.bonuses.save": "-40" });
  const again = await strikeAndOffer(saver);
  await h.pause(6000);
  const stayed = !(await banished(saver));
  h.log(`immune foe struck again: offer ${JSON.stringify(again)}; still on the scene ${stayed}`);
  h.expect(marked && stayed, "check 5: a creature that saved is not banished by the feature while immune");
});
