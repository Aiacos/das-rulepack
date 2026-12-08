// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./tce-item-astromancy-archive.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.dnd-tashas-cauldron.tcoe-magic-items.Item.tcoeAstromancyAr";
const ALLY = "mmBerserker00000";
const FOE = "mmBanditCaptain0";
const SCIMITAR = { itemId: "w3cX0piuU875Hc2M", activityId: "YOx3cikY6oPu6Ojh" };
// A free square beside a token, with no wall in between, other than the squares already taken.
const BESIDE = (id, me, taken) => `const g = canvas.scene.grid.size; const t = canvas.scene.tokens.get(${JSON.stringify(id)});
  const at = { x: t._source.x, y: t._source.y }; const taken = ${JSON.stringify(taken)}; const tw = t.width ?? 1;
  const rest = canvas.scene.tokens.contents.filter((o) => o.id !== ${JSON.stringify(me)} && o.id !== t.id);
  const centre = (p) => ({ x: p.x + g / 2, y: p.y + g / 2 });
  for (const [dx, dy] of [[tw, 0], [-1, 0], [0, tw], [0, -1]]) {
    const c = { x: at.x + dx * g, y: at.y + dy * g };
    if (taken.some((o) => o.x === c.x && o.y === c.y)) continue;
    if (rest.some((o) => o._source.x < c.x + g && c.x < o._source.x + (o.width ?? 1) * g
      && o._source.y < c.y + g && c.y < o._source.y + (o.height ?? 1) * g)) continue;
    if (["move", "sight"].some((type) => CONFIG.Canvas.polygonBackends[type]
      .testCollision(centre(at), centre(c), { type, mode: "any" }))) continue;
    return c;
  }
  return null;`;

// covers: a foe's scimitar hits the archive's bearer, then the bearer's ally; each time the bearer is offered the archive's
// reaction, takes it, the attack roll is lowered by a d4 (the engine's own line) and one charge is spent. The d20 is random:
// the swing is repeated until a hit opens the window. Without the rule the archive opens no window at all.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const bearer = await h.caster();
  const actor = h.actorOf(bearer);
  const itemId = await h.give(bearer, ITEM);
  const item = `${actor}?.items.get(${JSON.stringify(itemId)})`;
  // Worn and attuned: the engine reads a reaction of an item that requires attunement only then.
  await h.script(`await ${item}?.update({ "system.equipped": true, "system.attuned": true }); return true;`);
  ctx.restore(() => h.script(`await ${item}?.update({ "system.equipped": false, "system.attuned": false }); return true;`)
    .catch(() => {}));
  const placed = await h.cast({ foe: FOE }, { near: "Lanceur", disposition: -1 });
  const foe = placed?.foe;
  const friends = foe ? await h.cast({ ally: ALLY }, { near: "Cible", disposition: 1 }) : null;
  const ally = friends?.ally;
  if (!foe || !ally) { h.expect(false, "the creatures could not be placed"); return; }
  await h.pause(1000);
  // The foe beside the bearer, the ally beside the foe: all within 30 feet and in sight of one another.
  const foeAt = await h.script(BESIDE(bearer.id, foe.id, []));
  if (!foeAt) { h.expect(false, "no free square beside the bearer"); return; }
  await ctx.call("move-token", { tokenId: foe.id, x: foeAt.x, y: foeAt.y, elevation: 0 });
  await h.pause(800);
  const allyAt = await h.script(BESIDE(foe.id, ally.id, [foeAt]));
  if (!allyAt) { h.expect(false, "no free square beside the foe"); return; }
  await ctx.call("move-token", { tokenId: ally.id, x: allyAt.x, y: allyAt.y, elevation: 0 });
  await h.pause(1000);
  // Everyone is asked for their reaction during the run, then the setting is put back.
  const asked = await ctx.engine("setting", { key: "reactionPrompts", value: "ask" });
  ctx.restore(() => ctx.engine("setting", { key: "reactionPrompts", value: asked?.before ?? "level" }).catch(() => {}));
  const charges = () => h.script(`const i = ${item};
    return { spent: i?.system.uses?.spent ?? null, max: i?.system.uses?.max ?? null };`);
  const refill = () => h.script(`await ${item}?.update({ "system.uses.spent": 0 }); return true;`);
  ctx.restore(() => refill().catch(() => {}));

  // The foe strikes `victim` until the bearer is offered the archive's reaction: the offer is taken; any other window is declined.
  const struck = async (victim) => {
    for (let n = 0; n < 25; n++) {
      await h.setHp(victim, 60);
      const mark = (await ctx.engineLog()).length;
      // The scenario tool silences every reaction by default: this use lets them open.
      const running = ctx.use({ tokenId: foe.id, ...SCIMITAR, targetTokenIds: [victim.id], consume: false,
        usageConfig: { "dnd5e-combat": { autoReact: false } } }).catch((e) => ({ error: e.message }));
      let taken = null;
      for (const stop = Date.now() + 25000; !taken && Date.now() < stop;) {
        const r = await ctx.call("list-dialogs", { dialogsOnly: true, waitMs: 800 }).catch(() => null);
        const open = (r?.windows ?? [])[0] ?? null;
        if (open) {
          const offer = (open.buttons ?? []).find((b) => /Astromancy/i.test(b.label ?? "")) ?? null;
          await ctx.call("answer-dialog", { id: open.id, button: offer ? offer.action ?? offer.label : "none" }).catch(() => {});
          if (offer) taken = { title: open.title, buttons: (open.buttons ?? []).map((b) => b.label) };
        } else if ((await ctx.engineLog()).slice(mark).some((l) => /: miss|action resolved/.test(l))) {
          await h.pause(2500);
          const last = await ctx.call("list-dialogs", { dialogsOnly: true, waitMs: 800 }).catch(() => null);
          if (!(last?.windows ?? []).length) break;
        }
      }
      await running;
      await h.pause(2000);
      const lines = (await ctx.engineLog()).slice(mark).map((l) => l.replace(/^dnd5e-combat \| /, "").slice(0, 150));
      if (taken) return { taken, tries: n + 1, lowered: lines.some((l) => /Astromancy.*-[1-4] to the attack roll/i.test(l)),
        lines: lines.filter((l) => /attack|reaction|Astromancy|miss|hit|AC/i.test(l)) };
    }
    return null;
  };

  await refill();
  const before = await charges();
  const own = await struck(bearer);
  h.log(`the bearer is hit: ${JSON.stringify(own)?.slice(0, 900)}`);
  const between = await charges();
  await refill();
  const fresh = await charges();
  const other = await struck(ally);
  h.log(`its ally is hit: ${JSON.stringify(other)?.slice(0, 900)}`);
  const after = await charges();
  h.log(`charges spent: ${JSON.stringify([before, between, fresh, after])}`);
  h.expect(!!own?.lowered, "check 1: hit by a foe in sight, the bearer is offered the archive and the roll loses a d4");
  h.expect(!!other?.lowered, "check 2: when an ally is hit by that foe, the bearer is offered the same and the roll loses a d4");
  h.expect(between.spent === before.spent + 1 && after.spent === fresh.spent + 1, "check 3: each use spends one charge");
});
