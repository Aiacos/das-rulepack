// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./wow-spell-entropic-embrace.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.dnd-world-warcraft.spells.Item.wowsplEntropEmbr";
const CAST = "WQ9inkHmgdVqJ2rW";
const TOUCH = "I3SOH0EKoV8W5AHr";
// A simple melee weapon of the SRD 2024 (dnd5e equipment24), lent to the caster for the run.
const CLUB = "Compendium.dnd5e.equipment24.Item.phbwepClub000000";
const FOE = "mmBanditCaptain0";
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
// A page script: in the engine's reaction windows, the button naming the spell is pressed (handed back: the labels), any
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

// covers: before the spell, a damaging club hit offers nothing; once cast, its trace is on the caster, and the next damaging
// hit offers the void touch, which spends the spell's one use and is used on the creature hit.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const caster = await h.caster();
  const foe = await h.target(FOE, "Lanceur");
  if (!caster || !foe) { h.expect(false, "the creatures could not be placed"); return; }
  const actor = h.actorOf(caster);
  const itemId = await h.give(caster, ITEM, { spell: true });
  const clubId = await ctx.ensureItem(caster, CLUB, { system: { equipped: true, proficient: 1 }, byUuid: true });
  await h.pause(1000);
  const name = await h.script(`return ${actor}?.items.get(${JSON.stringify(itemId)})?.name ?? null;`);
  if (!name) { h.expect(false, "the lent spell could not be read"); return; }
  const spot = await h.script(BESIDE(caster.id, foe.id));
  if (!spot) { h.expect(false, "no free square beside the caster"); return; }
  await ctx.call("move-token", { tokenId: foe.id, x: spot.x, y: spot.y, elevation: 0 });
  await h.pause(1000);
  // Every reaction window is asked for during the run, then the setting is put back.
  const asked = await ctx.engine("setting", { key: "reactionPrompts", value: "ask" });
  ctx.restore(() => ctx.engine("setting", { key: "reactionPrompts", value: asked?.before ?? "level" }).catch(() => {}));
  if (!(await h.combat(caster, foe))) return;
  await h.pause(800);

  const uses = () => h.script(`const i = ${actor}?.items.get(${JSON.stringify(itemId)});
    return i ? { spent: Number(i.system.uses?.spent ?? 0), max: i.system.uses?.max ?? null } : null;`);
  // Club swings at the foe until one hits (15 at most); after the hit, the spell's offer is pressed if a window shows it.
  // Handed back: { hit, taken } (taken: the labels of the window answered, or null).
  const strike = async () => {
    for (let n = 0; n < 15; n++) {
      await h.setHp(foe, 80);
      await h.pause(400);
      let settled = null;
      const u = await ctx.use({ tokenId: caster.id, itemId: clubId, activityType: "attack", targetTokenIds: [foe.id],
        consume: false, usageConfig: { "dnd5e-combat": { autoReact: false } } });
      const settling = (u?.usageMessageId ? ctx.settle(u.usageMessageId, { timeoutMs: 45000 }) : Promise.resolve(null))
        .catch(() => null).then((r) => { settled = { r }; return r; });
      let taken = null;
      let settledAt = 0;
      for (const stop = Date.now() + 45000; Date.now() < stop;) {
        taken = await h.script(ANSWER(name)).catch(() => null);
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
      const hit = (settled?.r?.targets ?? []).some((t) => t.hit === true);
      if (hit || taken) return { hit, taken };
    }
    return { hit: false, taken: null };
  };

  // Check 1: before the spell is cast, a damaging hit offers nothing.
  const before = await strike();
  h.log(`before the cast: hit ${before.hit}, offered ${JSON.stringify(before.taken)}`);
  h.expect(before.hit && !before.taken, "check 1: before the spell, a damaging hit opens no offer of it");

  // Check 2: the spell cast (its utility, nothing to resolve), its trace stands on the caster.
  const placed = await h.fresh(caster);
  await ctx.use({ tokenId: caster.id, itemId, activityId: CAST, targetTokenIds: [], consume: false });
  const traced = await h.until(async () => (await placed()).some((e) => String(e?.origin ?? "").includes(`Item.${itemId}`)
    || e?.name === name), 16);
  h.expect(traced, "check 2: once cast, an effect of the spell stands on the caster");
  if (!traced) return;

  // Check 3: the next damaging hit offers the spell, and the offer is taken.
  const usesBefore = await uses();
  const mark = await ctx.lastMessageId();
  const after = await strike();
  h.log(`after the cast: hit ${after.hit}, offered ${JSON.stringify(after.taken)}`);
  h.expect(!!after.taken, "check 3: under the spell, a damaging hit offers the void touch and it is taken");

  // Check 4: the touch spends the spell's one use, and its card is used on the creature hit.
  // fix (wow-fix lot 3): dnd5e 6 keeps a card's activity in `system.activity` (the engine reads it there:
  // adapter/engine/messages.mjs, adapter/damage/absorb.mjs), not in `flags.dnd5e`; the card is found by its activity id
  // anywhere in the message, and must name the creature hit.
  const touchCard = () => h.script(`const since = ${JSON.stringify(mark)};
    const all = game.messages.contents; const from = all.findIndex((m) => m.id === since);
    return all.slice(from + 1).filter((m) => { const s = JSON.stringify(m.toObject());
      return (m.system?.activity?.id === ${JSON.stringify(TOUCH)} || s.includes(${JSON.stringify(`Activity.${TOUCH}`)}))
        && s.includes(${JSON.stringify(foe.id)}); }).map((m) => m.id);`);
  const done = !!after.taken && await h.until(async () => ((await uses())?.spent ?? 0) === (usesBefore?.spent ?? 0) + 1
    && ((await touchCard()) ?? []).length > 0, 20);
  h.log(`uses ${JSON.stringify(usesBefore)} -> ${JSON.stringify(await uses())}; touch cards ${JSON.stringify(await touchCard())}`);
  if (!done) h.log(`cards since: ${JSON.stringify(await h.script(`const since = ${JSON.stringify(mark)};
    const all = game.messages.contents; const from = all.findIndex((m) => m.id === since);
    return all.slice(from + 1).map((m) => ({ type: m.type, activity: m.system?.activity?.id ?? null,
      names: JSON.stringify(m.toObject()).includes(${JSON.stringify(foe.id)}) }));`))}`);
  h.expect(done, "check 4: taking it spends the spell's use and uses the void touch on the creature hit");
});
