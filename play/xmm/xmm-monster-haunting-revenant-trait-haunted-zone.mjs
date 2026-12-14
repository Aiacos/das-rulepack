// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import(
  "./xmm-monster-haunting-revenant-trait-haunted-zone.json", { with: { type: "json" } })).default;
// The monster is placed from Compendium.dnd-monster-manual.actors.Actor.mmHauntingRevena; its trait is
// Compendium.dnd-monster-manual.actors.Actor.mmHauntingRevena.Item.mmHauntedZone000 (used on the placed actor's own item).
const CREATURE = "mmHauntingRevena";
const TRAIT = "mmHauntedZone000";
const FIRE_BOLT = "Compendium.dnd-players-handbook.spells.Item.phbsplFireBolt00";
const BOLT_ATTACK = "23hcoYMwc0GUIB6V";

// covers: a hostile caster standing beside the revenant casts with no offer of the trait; standing inside the revenant's
// space, the trait is offered, and the caster's failed Constitution save makes the spell fail.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const caster = await h.caster();
  const cast = caster ? await h.cast({ creature: CREATURE }, { near: "Cible lointaine", disposition: -1 }) : null;
  const creature = cast?.creature;
  if (!caster || !creature) { h.expect(false, "the caster or the revenant could not be placed"); return; }
  const boltId = await h.give(caster, FIRE_BOLT, { spell: true });
  await h.pause(1000);
  const traitName = await h.script(`return ${h.actorOf(creature)}?.items.get(${JSON.stringify(TRAIT)})?.name ?? null;`);
  // Every reaction is asked during the run, then the setting is put back.
  const asked = await ctx.engine("setting", { key: "reactionPrompts", value: "ask" });
  ctx.restore(() => ctx.engine("setting", { key: "reactionPrompts", value: asked?.before ?? "level" }).catch(() => {}));

  // Two places for the revenant: one whose squares cover the caster's square, one beside the caster touching nothing. The arena's
  // caster has a token on the square above it and one below it ("Ennemi au contact", "Allié": tools/lib/stages.mjs ARENE_SORTS),
  // so no space of two squares or more covers its square without covering one of them: the caster is first moved to an open
  // square of the scene where both places exist (put back after the run).
  const spots = await h.script(`const g = canvas.scene.grid.size;
    const c = canvas.scene.tokens.get(${JSON.stringify(caster.id)}); const r = canvas.scene.tokens.get(${JSON.stringify(creature.id)});
    const w = r.width ?? 1; const cw = c.width ?? 1;
    const rest = canvas.scene.tokens.contents.filter((o) => o.id !== r.id && o.id !== c.id);
    const dims = canvas.dimensions;
    const fits = (p, n) => p.x >= dims.sceneX && p.y >= dims.sceneY && p.x + n * g <= dims.sceneX + dims.sceneWidth
      && p.y + n * g <= dims.sceneY + dims.sceneHeight;
    const overlaps = (p, n, o) => o._source.x < p.x + n * g && p.x < o._source.x + (o.width ?? 1) * g
      && o._source.y < p.y + n * g && p.y < o._source.y + (o.height ?? 1) * g;
    const hits = (p, o) => overlaps(p, w, o);
    const asCaster = (at) => ({ _source: at, width: cw, height: cw });
    const placesFor = (at) => {
      const me = asCaster(at);
      let inside = null;
      for (let dx = 1 - w; dx <= 0 && !inside; dx++) for (let dy = 1 - w; dy <= 0 && !inside; dy++) {
        const p = { x: at.x + dx * g, y: at.y + dy * g };
        if (fits(p, w) && !rest.some((o) => hits(p, o))) inside = p;
      }
      let outside = null;
      for (let dx = -w; dx <= cw && !outside; dx++) for (let dy = -w; dy <= cw && !outside; dy++) {
        if (dx > -w && dx < cw && dy > -w && dy < cw) continue;
        const p = { x: at.x + dx * g, y: at.y + dy * g };
        if (fits(p, w) && !rest.some((o) => hits(p, o)) && !hits(p, me)) outside = p;
      }
      return (inside && outside) ? { inside, outside } : null;
    };
    const from = { x: c._source.x, y: c._source.y };
    const near = (a) => Math.hypot(a.x - from.x, a.y - from.y);
    const free = [];
    for (let x = dims.sceneX; x + cw * g <= dims.sceneX + dims.sceneWidth; x += g)
      for (let y = dims.sceneY; y + cw * g <= dims.sceneY + dims.sceneHeight; y += g) {
        const at = { x, y };
        if (!rest.some((o) => overlaps(at, cw, o)) && !overlaps(at, cw, r)) free.push(at);
      }
    free.sort((a, b) => near(a) - near(b));
    for (const at of [from, ...free]) {
      const found = placesFor(at);
      if (found) return { caster: at, from, ...found, width: w };
    }
    return null;`);
  if (!spots) { h.expect(false, "no square found for the revenant"); return; }
  if (spots.caster.x !== spots.from.x || spots.caster.y !== spots.from.y) {
    ctx.restore(() => ctx.call("move-token", { tokenId: caster.id, x: spots.from.x, y: spots.from.y, elevation: 0 }).catch(() => {}));
    await ctx.call("move-token", { tokenId: caster.id, x: spots.caster.x, y: spots.caster.y, elevation: 0 });
    await h.pause(1200);
  }

  // One cast of the bolt at the revenant; the trait's offer is taken when it comes, every other window declined.
  const castOnce = async () => {
    const mark = (await ctx.engineLog()).length;
    const running = ctx.use({ tokenId: caster.id, itemId: boltId, activityId: BOLT_ATTACK, targetTokenIds: [creature.id],
      consume: false, usageConfig: { "dnd5e-combat": { autoReact: false } } }).catch((e) => ({ error: e.message }));
    let offered = false;
    for (const stop = Date.now() + 25000; Date.now() < stop;) {
      const r = await ctx.call("list-dialogs", { dialogsOnly: true, waitMs: 800 }).catch(() => null);
      const open = (r?.windows ?? [])[0] ?? null;
      if (open) {
        const offer = traitName ? (open.buttons ?? []).find((b) => String(b.label ?? "").includes(traitName)) ?? null : null;
        await ctx.call("answer-dialog", { id: open.id, button: offer ? offer.action ?? offer.label : "none" }).catch(() => {});
        if (offer) offered = true;
      } else if ((await ctx.engineLog()).slice(mark).some((l) => /spell countered|the spell goes through|action resolved|: (hit|miss)/.test(l))) {
        await h.pause(2500);
        const last = await ctx.call("list-dialogs", { dialogsOnly: true, waitMs: 800 }).catch(() => null);
        if (!(last?.windows ?? []).length) break;
      }
    }
    await running;
    await h.pause(2000);
    const lines = (await ctx.engineLog()).slice(mark).map((l) => l.replace(/^dnd5e-combat \| /, "").slice(0, 160));
    const mine = traitName ? lines.filter((l) => l.includes(traitName)) : [];
    return { offered: offered || mine.some((l) => /can react/.test(l)),
      countered: mine.some((l) => /reacts .*spell countered/.test(l)), held: mine.some((l) => /reacts .*goes through/.test(l)), lines: mine };
  };
  const place = async (p) => {
    await ctx.call("move-token", { tokenId: creature.id, x: p.x, y: p.y, elevation: 0 });
    await h.pause(1200);
  };

  // Beside the caster: the trait is not offered.
  await place(spots.outside);
  const beside = await castOnce();
  h.log(`revenant ${spots.width} squares wide, beside the caster: ${JSON.stringify(beside).slice(0, 400)}`);
  h.expect(!!traitName && !beside.offered && !beside.countered,
    "check 1: a caster standing beside the revenant casts with no offer of the trait");

  // Inside the revenant's space: the trait is offered; cast again until the caster fails the save.
  await place(spots.inside);
  let offers = 0; let held = 0; let countered = null;
  for (let n = 0; n < 20 && !countered; n++) {
    const tryIt = await castOnce();
    if (tryIt.offered) offers += 1;
    if (tryIt.held) held += 1;
    if (tryIt.countered) countered = { tries: n + 1, lines: tryIt.lines };
    if (!tryIt.offered) break;
  }
  h.log(`inside: offers ${offers}, saves made ${held}, failure: ${JSON.stringify(countered)?.slice(0, 600)}`);
  h.expect(offers > 0, "check 2: a caster inside the revenant's space is offered the trait's save");
  h.expect(!!countered, "check 3: the caster's failed Constitution save makes the spell fail");
});
