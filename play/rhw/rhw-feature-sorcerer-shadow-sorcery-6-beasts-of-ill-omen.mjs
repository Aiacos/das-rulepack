// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./rhw-feature-sorcerer-shadow-sorcery-6-beasts-of-ill-omen.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.dnd-ravenloft-horrors-within.options.Item.rhwSSBeastsofIjA";
const MODIFIED = "LyDz2GnFxHEO20Wc";
// A creature of the world, used only when the cached spell's summon profile names one the world cannot resolve.
const FALLBACK_ID = "mmBandit00000000";

// A page script: the spell dnd5e cached on the sheet for the feature's "Modified Summon" cast activity, with its summon activity.
const CACHED = (tokenId, featureId) => `const actor = canvas.scene.tokens.get(${JSON.stringify(tokenId)})?.actor;
  const tail = ${JSON.stringify(`Item.${featureId}.Activity.${MODIFIED}`)};
  const copy = actor?.items.find((i) => String(i.getFlag("dnd5e", "cachedFor") ?? "").endsWith(tail));
  const summon = copy?.system.activities.find((a) => a.type === "summon");
  return copy && summon ? { id: copy.id, name: copy.name, summon: summon.id } : null;`;
// A page script: free squares around the token (no token on them, no wall or sight blocker between), nearest first.
const FREE = (tokenId) => `const g = canvas.scene.grid.size; const t = canvas.scene.tokens.get(${JSON.stringify(tokenId)});
  const at = { x: t._source.x, y: t._source.y };
  const rest = canvas.scene.tokens.contents.filter((o) => o.id !== t.id);
  const centre = (p) => ({ x: p.x + g / 2, y: p.y + g / 2 });
  const taken = (c) => rest.some((o) => Math.abs(o._source.x - c.x) < g && Math.abs(o._source.y - c.y) < g);
  const out = [];
  for (const [dx, dy] of [[0, 2], [0, -2], [-1, 2], [-1, -2], [1, 2], [1, -2], [0, 3], [0, -3]]) {
    const c = { x: at.x + dx * g, y: at.y + dy * g };
    if (c.x < 0 || c.y < 0 || c.x >= canvas.dimensions.width || c.y >= canvas.dimensions.height) continue;
    if (taken(c)) continue;
    if (["move", "sight"].some((type) => CONFIG.Canvas.polygonBackends[type]
      .testCollision(centre(at), centre(c), { type, mode: "any" }))) continue;
    out.push(c);
  }
  return out;`;

// covers: two beasts summoned in turn through the feature's no-concentration casting: the second one's arrival removes the
// first from the scene.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const sorcerer = await h.caster();
  if (!sorcerer) { h.expect(false, "the caster could not be found"); return; }
  const featureId = await h.give(sorcerer, ITEM);

  // dnd5e caches the spell of a cast activity on the sheet when the feature arrives.
  let cached = null;
  await h.until(async () => { cached = await h.script(CACHED(sorcerer.id, featureId)); return !!cached; }, 16);
  h.log(`cached spell: ${JSON.stringify(cached)}`);
  if (!cached) { h.expect(false, "dnd5e cached no spell for the Modified Summon activity: nothing could be checked"); return; }

  // The summon profile: pointed at a creature of the world on this lent sheet only when the one it names cannot be resolved.
  const profile = await h.script(`const item = ${h.actorOf(sorcerer)}?.items.get(${JSON.stringify(cached.id)});
    const a = item?.system.activities.get(${JSON.stringify(cached.summon)});
    if (!a) return { found: false };
    const first = a.profiles?.[0] ?? null;
    let resolved = (a.summon?.mode === "cr") || (first?.uuid ? !!(await fromUuid(first.uuid).catch(() => null)) : false);
    if (!resolved) {
      const mm = game.packs.get("dnd-monster-manual.actors");
      let uuid = mm?.index?.has(${JSON.stringify(FALLBACK_ID)}) ? "Compendium.dnd-monster-manual.actors.Actor." + ${JSON.stringify(FALLBACK_ID)} : null;
      if (!uuid) {
        const srd = game.packs.get("dnd5e.actors24");
        const e = srd ? (await srd.getIndex()).find((x) => x.name === "Bandit") : null;
        uuid = e ? (e.uuid ?? "Compendium.dnd5e.actors24.Actor." + e._id) : null;
      }
      if (!uuid) return { found: true, resolved: false };
      const profiles = item.toObject().system.activities[${JSON.stringify(cached.summon)}].profiles ?? [];
      if (profiles.length) profiles[0].uuid = uuid;
      else profiles.push({ _id: foundry.utils.randomID(), count: "1", name: "", uuid });
      await item.update({ ["system.activities." + ${JSON.stringify(cached.summon)} + ".profiles"]: profiles });
      resolved = true;
    }
    return { found: true, resolved, mode: a.summon?.mode ?? "" };`);
  h.log(`summon profile: ${JSON.stringify(profile)}`);
  if (!profile?.found || !profile.resolved) { h.expect(false, "the cached spell has no usable summon profile"); return; }

  const squares = await h.script(FREE(sorcerer.id));
  if (!Array.isArray(squares) || squares.length < 2) { h.expect(false, "fewer than two free squares near the caster"); return; }

  // The summoned tokens go first afterwards, then the creatures the summons imported into the world.
  const live = async () => (await ctx.call("list-scene-objects", { type: "Token" })).objects.Token.map((t) => t.id);
  const summoned = [];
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

  // First casting through the Modified Summon activity's cached spell.
  const first = (await ctx.engine("summonAt", { tokenId: sorcerer.id, itemId: cached.id, activityId: cached.summon,
    x: squares[0].x, y: squares[0].y })).tokens?.[0];
  if (first) summoned.push(first.id);
  await h.pause(2500);
  h.expect(!!first && (await live()).includes(first.id), "check 1: the first beast is on the scene");
  if (!first) return;

  // Second casting through the same activity: without the rule both beasts stay, with it the first one is dismissed.
  const second = (await ctx.engine("summonAt", { tokenId: sorcerer.id, itemId: cached.id, activityId: cached.summon,
    x: squares[1].x, y: squares[1].y })).tokens?.[0];
  if (second) summoned.push(second.id);
  await h.pause(1500);
  h.expect(!!second && (await live()).includes(second.id), "check 2: the second beast is on the scene");
  const gone = await h.until(async () => !(await live()).includes(first.id), 16);
  h.expect(gone, "check 3: casting the modified spell again removes the first beast from the scene");
});
