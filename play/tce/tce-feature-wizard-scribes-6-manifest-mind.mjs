// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./tce-feature-wizard-scribes-6-manifest-mind.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.dnd-tashas-cauldron.tcoe-character-options.Item.tcoescrManifestM";
const SUMMON = "z8V819e5ZyxOaucG";
// A wizard spell with a 60-foot range and a saving throw (Mind Sliver).
const SPELL = "Compendium.dnd-players-handbook.spells.Item.phbsplMindSliver";
const FOE = "mmBanditCaptain0";
// Every token of the scene (position), the scene rectangle and the grid size.
const SNAPSHOT = `const s = canvas.scene; const r = s.dimensions.sceneRect;
  return { grid: s.grid.size, rect: { x: r.x, y: r.y, width: r.width, height: r.height },
    tokens: s.tokens.contents.map((t) => ({ id: t.id, x: t._source.x, y: t._source.y })) };`;

// covers: a foe 100 feet from the wizard is out of the spell's 60-foot range; with the spectral mind placed 45 feet
// from that foe, the range is also measured from the mind and no range issue is raised; with the mind gone, it is again.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const caster = await h.caster();
  const foe = await h.target(FOE);
  if (!caster || !foe) { h.expect(false, "the creatures could not be placed"); return; }
  const featId = await h.give(caster, ITEM);
  const spellId = await h.give(caster, SPELL, { spell: true });
  await h.pause(800);

  const home = await ctx.position(foe);
  ctx.restore(async () => {
    await ctx.call("move-token", { tokenId: foe.id, x: home.x, y: home.y, elevation: home.elevation ?? 0 }).catch(() => {});
  });
  const summoned = [];
  const live = async () => (await ctx.call("list-scene-objects", { type: "Token" })).objects.Token.map((t) => t.id);
  // The summon imports its creature into the world. Afterwards: the tokens this run summoned go first, then the creatures
  // it imported.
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

  // A row and a side of the wizard with room for the mind 11 squares off and the foe 20 squares off, both squares free.
  const snap = await h.script(SNAPSHOT);
  const p = await ctx.position(caster);
  const g = snap.grid;
  const free = (x, y) => x >= snap.rect.x && x + g <= snap.rect.x + snap.rect.width
    && y >= snap.rect.y && y + g <= snap.rect.y + snap.rect.height
    && !snap.tokens.some((t) => t.id !== foe.id && Math.abs(t.x - x) < g && Math.abs(t.y - y) < g);
  let lane = null;
  for (const dy of [0, 1, -1, 2, -2, 3, -3]) {
    for (const dx of [1, -1]) {
      const mind = { x: p.x + dx * 11 * g, y: p.y + dy * g };
      const far = { x: p.x + dx * 20 * g, y: p.y + dy * g };
      if (free(mind.x, mind.y) && free(far.x, far.y)) { lane = { mind, far }; break; }
    }
    if (lane) break;
  }
  if (!lane) { h.expect(false, "no free lane of 20 squares beside the wizard"); return; }
  await ctx.call("move-token", { tokenId: foe.id, x: lane.far.x, y: lane.far.y, elevation: p.elevation ?? 0 });
  await h.pause(1200);

  const check = () => ctx.engine("rangeCheck", { tokenId: caster.id, itemId: spellId, targetIds: [foe.id], activityType: "save" });
  const outOfRange = (r) => Array.isArray(r) && r.some((x) => x.issue === "outOfRange");

  const before = await check();
  h.log(`foe 20 squares off, no mind: ${JSON.stringify(before)}`);
  h.expect(outOfRange(before), "check 1: without the mind, the foe 100 feet away is out of the spell's range");

  const mind = (await ctx.engine("summonAt", { tokenId: caster.id, itemId: featId, activityId: SUMMON, x: lane.mind.x, y: lane.mind.y }))?.tokens?.[0];
  if (mind) summoned.push(mind.id);
  await h.pause(2500);
  h.expect(!!mind && (await live()).includes(mind.id), "check 2: the spectral mind is on the scene");
  if (!mind) return;

  const near = await check();
  h.log(`mind 9 squares from the foe: ${JSON.stringify(near)}`);
  h.expect(Array.isArray(near) && near.length === 0, "check 3: with the mind 45 feet from the foe, the spell raises no range issue");

  await ctx.call("delete-scene-object", { type: "Token", objectId: mind.id }).catch(() => {});
  await h.pause(1500);
  const after = await check();
  h.log(`mind gone: ${JSON.stringify(after)}`);
  h.expect(outOfRange(after), "check 4: with the mind gone, the foe is out of range again");
});
