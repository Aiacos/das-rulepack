// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./xmm-monster-goblin-hexer-reaction-jinx.json", { with: { type: "json" } })).default;
// The monster is placed from its compendium actor; the reaction is its own embedded item, read on the placed actor by its id
// (Compendium.dnd-monster-manual.actors.Actor.mmGoblinHexer000.Item.mmJinx0000000000).
const CREATURE = "Compendium.dnd-monster-manual.actors.Actor.mmGoblinHexer000";
const ITEM = "mmJinx0000000000";
const ACTIVITY = "02KFzL9fElzyHOIT";
const FOE = "mmBanditCaptain0";
const SCIMITAR = { itemId: "w3cX0piuU875Hc2M", activityId: "YOx3cikY6oPu6Ojh" };
const OFFER = /Jinx/i;
// A page script: a free square touching a token's footprint (any size), clear of other tokens, walls and sight blockers.
const BESIDE = (id, me) => `const g = canvas.scene.grid.size; const t = canvas.scene.tokens.get(${JSON.stringify(id)});
  const at = { x: t._source.x, y: t._source.y }; const n = Math.max(1, Math.round(t.width ?? 1));
  const rest = canvas.scene.tokens.contents.filter((o) => o.id !== ${JSON.stringify(me)} && o.id !== t.id);
  const centre = (p) => ({ x: p.x + g / 2, y: p.y + g / 2 });
  const ring = [];
  for (let i = -1; i <= n; i++) for (let j = -1; j <= n; j++) if (i === -1 || j === -1 || i === n || j === n) ring.push([i, j]);
  for (const [dx, dy] of ring) {
    const c = { x: at.x + dx * g, y: at.y + dy * g };
    if (c.x < canvas.scene.dimensions.sceneRect.x || c.y < canvas.scene.dimensions.sceneRect.y) continue;
    if (rest.some((o) => o._source.x < c.x + g && c.x < o._source.x + (o.width ?? 1) * g
      && o._source.y < c.y + g && c.y < o._source.y + (o.height ?? 1) * g)) continue;
    const near = { x: at.x + Math.min(Math.max(dx, 0), n - 1) * g, y: at.y + Math.min(Math.max(dy, 0), n - 1) * g };
    if (["move", "sight"].some((type) => CONFIG.Canvas.polygonBackends[type]
      .testCollision(centre(near), centre(c), { type, mode: "any" }))) continue;
    return c;
  }
  return null;`;

// covers: a foe's scimitar hits the hexer, which sees it; the hexer is offered the reaction and takes it, the foe rolls a
// Wisdom save, and when that save fails the hit becomes a miss: the hexer loses no hit points. The d20s are random: the swing
// is repeated until a hit opens the window and the save fails.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const cast = await h.cast({ creature: CREATURE }, { near: "Cible lointaine", disposition: 1 });
  const creature = cast?.creature;
  const others = creature ? await h.cast({ foe: FOE }, { near: "Lanceur", disposition: -1 }) : null;
  const foe = others?.foe;
  if (!creature || !foe) { h.expect(false, "the creatures could not be placed"); return; }
  await h.pause(1000);
  const carries = await h.script(`const i = ${h.actorOf(creature)}?.items.get(${JSON.stringify(ITEM)});
    return !!i?.system.activities.get(${JSON.stringify(ACTIVITY)});`);
  if (!carries) { h.expect(false, "the placed monster does not carry its own item"); return; }
  const spot = await h.script(BESIDE(creature.id, foe.id));
  if (!spot) { h.expect(false, "no free square beside the monster"); return; }
  await ctx.call("move-token", { tokenId: foe.id, x: spot.x, y: spot.y, elevation: 0 });
  await h.pause(1000);
  // Everyone is asked for their reaction during the run, then the setting is put back.
  const asked = await ctx.engine("setting", { key: "reactionPrompts", value: "ask" });
  ctx.restore(() => ctx.engine("setting", { key: "reactionPrompts", value: asked?.before ?? "level" }).catch(() => {}));
  const maxOf = (token) => h.script(`return ${h.actorOf(token)}.system.attributes.hp.max;`);

  let offered = null;
  let jinxed = null;
  for (let n = 0; n < 40 && !jinxed; n++) {
    await h.setHp(creature, await maxOf(creature));
    const before = await h.hp(creature);
    const mark = (await ctx.engineLog()).length;
    // The scenario tool silences every reaction by default: this use lets them open.
    const running = ctx.use({ tokenId: foe.id, ...SCIMITAR, targetTokenIds: [creature.id], consume: false,
      usageConfig: { "dnd5e-combat": { autoReact: false } } }).catch((e) => ({ error: e.message }));
    let taken = false;
    for (const stop = Date.now() + 30000; Date.now() < stop;) {
      const r = await ctx.call("list-dialogs", { dialogsOnly: true, waitMs: 800 }).catch(() => null);
      const open = (r?.windows ?? [])[0] ?? null;
      if (open) {
        const offer = taken ? null : (open.buttons ?? []).find((b) => OFFER.test(b.label ?? "")) ?? null;
        if (offer) taken = true;
        await ctx.call("answer-dialog", { id: open.id, button: offer ? offer.action ?? offer.label : "none" }).catch(() => {});
      } else if ((await ctx.engineLog()).slice(mark).some((l) => /: miss|action resolved/.test(l))) {
        await h.pause(2500);
        const last = await ctx.call("list-dialogs", { dialogsOnly: true, waitMs: 800 }).catch(() => null);
        if (!(last?.windows ?? []).length) break;
      }
    }
    await running;
    await h.pause(2500);
    if (!taken) continue;
    const lines = (await ctx.engineLog()).slice(mark).map((l) => l.replace(/^dnd5e-combat \| /, "").slice(0, 160));
    // The engine's own lines: the window opened on the hit, the attacker's saving throw, and what it made of the attack.
    const run = { tries: n + 1, lost: before - (await h.hp(creature)),
      window: lines.some((l) => /is hit: reaction window \(Jinx/.test(l)),
      saved: lines.some((l) => /saving throw \d+ -> /.test(l)),
      misses: lines.some((l) => /saving throw \d+ -> the attack misses/.test(l)),
      lines: lines.filter((l) => /reaction|reacts|Jinx|miss|save|hit/i.test(l)) };
    h.log(`the reaction taken: ${JSON.stringify(run)?.slice(0, 1000)}`);
    offered ??= run;
    if (run.misses) jinxed = run;
  }
  h.expect(!!offered?.window && !!offered?.saved,
    "check 1: hit by a foe it sees, the hexer is offered the reaction and the foe rolls a save");
  h.expect(!!jinxed && jinxed.lost === 0, "check 2: on a failed save the hit becomes a miss and the hexer loses no hit points");
});
