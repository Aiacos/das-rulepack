// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./efa-feature-artificer-battle-smith-15-improved-defender.json", { with: { type: "json" } })).default;
const OPTIONS = "Compendium.dnd-forge-artificer.options.Item";
// Fifteen artificer levels for the run: the feature's damage activity is shown from 15th level on.
const CLASS = `${OPTIONS}.efaArtificer0000`;
const STEEL = `${OPTIONS}.efabatSteelDefen`;
const SUMMON = "aEZfDItSfjH7OXac";
const ITEM = `${OPTIONS}.efabatImprovedDe`;
const FOE = "mmBanditCaptain0";
const SCIMITAR = { itemId: "w3cX0piuU875Hc2M", activityId: "YOx3cikY6oPu6Ojh" };
const OFFER = /Improved Deflection|Improved Defender/i;

// A free square touching every token named (one square away at most, diagonals included), with no wall from any of them.
const TOUCHING = (ids, me) => `const g = canvas.scene.grid.size; const ids = ${JSON.stringify(ids)};
  const near = ids.map((id) => canvas.scene.tokens.get(id)).filter(Boolean);
  if (near.length !== ids.length) return null;
  const rest = canvas.scene.tokens.contents.filter((o) => o.id !== ${JSON.stringify(me)} && !ids.includes(o.id));
  const centre = (p) => ({ x: p.x + g / 2, y: p.y + g / 2 });
  const a = near[0]._source;
  for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) {
    const c = { x: a.x + dx * g, y: a.y + dy * g };
    if (c.x < 0 || c.y < 0) continue;
    if (near.some((t) => t._source.x === c.x && t._source.y === c.y)) continue;
    if (!near.every((t) => Math.max(Math.abs(t._source.x - c.x), Math.abs(t._source.y - c.y)) <= g)) continue;
    if (rest.some((o) => o._source.x < c.x + g && c.x < o._source.x + (o.width ?? 1) * g
      && o._source.y < c.y + g && c.y < o._source.y + (o.height ?? 1) * g)) continue;
    if (near.some((t) => ["move", "sight"].some((type) => CONFIG.Canvas.polygonBackends[type]
      .testCollision(centre(t._source), centre(c), { type, mode: "any" })))) continue;
    return c;
  }
  return null;`;

// covers: a foe beside the summoned defender attacks its maker; the defender takes the upgraded deflect option, the roll has
// Disadvantage, and the foe takes the feature's Force damage.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const artificer = await h.caster();
  const foe = await h.target(FOE, "Lanceur");
  if (!foe) return;
  await ctx.ensureItem(artificer, CLASS, { system: { levels: 15 } });
  const steelId = await h.give(artificer, STEEL);
  await h.give(artificer, ITEM);
  // Intelligence 16 for the run: the damage (1d4 + the modifier) is then never below 1.
  const int0 = await h.script(`return ${h.actorOf(artificer)}?.system.abilities.int.value ?? null;`);
  ctx.restore(() => h.script(`await ${h.actorOf(artificer)}?.update({ "system.abilities.int.value": ${Number(int0) || 10} }); return true;`));
  await h.script(`await ${h.actorOf(artificer)}?.update({ "system.abilities.int.value": 16 }); return true;`);
  await h.setHp(artificer, 80);
  await h.pause(1500);

  // The summon imports its creature into the world: the token goes first, then the creature, when the run ends.
  const summoned = [];
  const live = async () => (await ctx.call("list-scene-objects", { type: "Token" })).objects.Token.map((t) => t.id);
  const actorsBefore = await h.script("return game.actors.map((a) => a.id);");
  ctx.restore(async () => {
    const now = await live();
    for (const id of summoned) {
      if (now.includes(id)) await ctx.call("delete-scene-object", { type: "Token", objectId: id }).catch(() => {});
    }
    await h.script(`const before = new Set(${JSON.stringify(actorsBefore)});
      for (const a of game.actors.filter((x) => !before.has(x.id) && !x.getActiveTokens().length)) await a.delete();
      return true;`);
  });

  // The defender on a free square beside its maker, then the foe on a square beside both.
  const spot = await h.script(TOUCHING([artificer.id], foe.id));
  if (!spot) { h.expect(false, "no free square beside the artificer"); return; }
  const defender = (await ctx.engine("summonAt", { tokenId: artificer.id, itemId: steelId, activityId: SUMMON, x: spot.x, y: spot.y }))
    .tokens?.[0];
  if (!defender) { h.expect(false, "the defender could not be summoned"); return; }
  summoned.push(defender.id);
  await h.pause(2500);
  const foeAt = await h.script(TOUCHING([artificer.id, defender.id], foe.id));
  if (!foeAt) { h.expect(false, "no free square beside both the artificer and the defender"); return; }
  await ctx.call("move-token", { tokenId: foe.id, x: foeAt.x, y: foeAt.y, elevation: 0 });
  await h.pause(1500);

  // Everyone is asked for their reaction during the run, then the setting is put back.
  const asked = await ctx.engine("setting", { key: "reactionPrompts", value: "ask" });
  ctx.restore(() => ctx.engine("setting", { key: "reactionPrompts", value: asked?.before ?? "level" }).catch(() => {}));

  await h.setHp(foe, 80);
  const t0 = await h.script("return Date.now();");
  const mark = (await ctx.engineLog()).length;
  // One scimitar attack of the foe on the artificer with reaction windows open (the scenario tool silences them by default):
  // the upgraded option is taken where offered, any other window is declined.
  const running = ctx.use({ tokenId: foe.id, ...SCIMITAR, targetTokenIds: [artificer.id], consume: false,
    usageConfig: { "dnd5e-combat": { autoReact: false } } }).catch((e) => ({ error: e.message }));
  let labels = [];
  let taken = false;
  for (const stop = Date.now() + 30000; Date.now() < stop;) {
    const r = await ctx.call("list-dialogs", { dialogsOnly: true, waitMs: 800 }).catch(() => null);
    const open = (r?.windows ?? [])[0] ?? null;
    if (open) {
      const offer = (open.buttons ?? []).find((b) => OFFER.test(b.label ?? "")) ?? null;
      if (offer) labels = (open.buttons ?? []).map((b) => b.label);
      await ctx.call("answer-dialog", { id: open.id, button: offer ? (offer.action ?? offer.label) : "none" }).catch(() => {});
      if (offer) taken = true;
    } else if ((await ctx.engineLog()).slice(mark).some((l) => /: miss|: hit|action resolved/.test(l))) {
      await h.pause(3000);
      const last = await ctx.call("list-dialogs", { dialogsOnly: true, waitMs: 800 }).catch(() => null);
      if (!(last?.windows ?? []).length) break;
    }
  }
  await running;
  await h.pause(4000);
  const mode = await h.script(`const m = game.messages.contents
    .filter((x) => x.type === "attack" && x.speaker?.token === ${JSON.stringify(foe.id)}).at(-1);
    return m?.rolls?.[0]?.options?.advantageMode ?? null;`);
  const types = await h.script(`return game.messages.contents.filter((m) => m.type === "damage" && m.timestamp >= ${Number(t0) || 0})
    .flatMap((m) => (m.rolls ?? []).map((r) => r.options?.type ?? null));`);
  const foeHp = await h.hp(foe);
  const hpOf = (x) => (typeof x === "number" ? x : (x?.value ?? null));
  const lines = (await ctx.engineLog()).slice(mark).map((l) => l.replace(/^dnd5e-combat \| /, "").slice(0, 160))
    .filter((l) => /react|hit|miss|damage/i.test(l));
  h.log(`offered: [${labels.join(", ")}], taken ${taken}, attack mode ${mode}, damage types ${JSON.stringify(types)}, foe hp ${JSON.stringify(foeHp)}`);
  h.log(`engine: ${JSON.stringify(lines).slice(0, 800)}`);

  h.expect(taken, "check 1: the summoned defender is offered the upgraded deflect option of its maker's feature, and takes it");
  h.expect(mode === -1, "check 2: the foe's attack roll is made with Disadvantage");
  h.expect(hpOf(foeHp) !== null && hpOf(foeHp) < 80, "check 3: the attacking foe loses hit points");
  h.expect(Array.isArray(types) && types.includes("force"), "check 4: the feature's damage roll is Force damage");
});
