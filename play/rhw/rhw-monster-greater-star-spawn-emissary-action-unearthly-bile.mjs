// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./rhw-monster-greater-star-spawn-emissary-action-unearthly-bile.json", { with: { type: "json" } })).default;
// The monster itself, placed from its compendium uuid (the runner resolves a bare id in two packs only).
const CREATURE = ["Compendium.dnd-ravenloft-horrors-within.actors.Actor.rhwGreaterStarSp", "rhwGreaterStarSp"];
const ITEM = "ObipnuT0vRiBo1lM";
const SUMMON = "wMCLP9iLyEAIsRKc";
const FOE = "mmBanditCaptain0";

// covers: the summoned mouther enters the running combat right after the emissary and takes the next turn.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const cast = await h.cast({ creature: CREATURE }, { near: "Cible lointaine", disposition: -1 });
  const emissary = cast?.creature;
  const foe = emissary ? await h.target(FOE) : null;
  if (!emissary || !foe) { h.expect(false, "the creatures could not be placed"); return; }
  await h.pause(1000);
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
  // A combat with the emissary first (initiative 20), then the foe (10).
  if (!(await h.combat(emissary, foe))) return;
  await h.pause(800);
  const order = () => h.script("return (game.combat?.turns ?? []).map((c) => c.tokenId);");

  // A free square for a Medium mouther beside the emissary, inside the scene.
  const place = await h.script(`const g = canvas.scene.grid.size; const t = canvas.scene.tokens.get(${JSON.stringify(emissary.id)});
    const w = t.width ?? 1; const hh = t.height ?? 1; const d = canvas.dimensions; const rest = canvas.scene.tokens.contents;
    const free = (c) => c.x >= d.sceneX && c.y >= d.sceneY && c.x + g <= d.sceneX + d.sceneWidth && c.y + g <= d.sceneY + d.sceneHeight
      && !rest.some((o) => o._source.x < c.x + g && c.x < o._source.x + (o.width ?? 1) * g
        && o._source.y < c.y + g && c.y < o._source.y + (o.height ?? 1) * g);
    for (let ring = 1; ring <= 4; ring++) {
      for (let i = -ring; i < w + ring; i++) {
        for (const c of [{ x: t._source.x + i * g, y: t._source.y - ring * g }, { x: t._source.x + i * g, y: t._source.y + (hh - 1 + ring) * g }]) {
          if (free(c)) return c;
        }
      }
    }
    return null;`);
  if (!place) { h.expect(false, "no free square for a mouther beside the emissary"); return; }
  const mouther = (await ctx.engine("summonAt", { tokenId: emissary.id, itemId: ITEM, activityId: SUMMON, x: place.x, y: place.y }))
    .tokens?.[0];
  if (!mouther) { h.expect(false, "the summon activity placed no creature"); return; }
  summoned.push(mouther.id);
  await h.pause(2500);
  const turns = await order();
  h.log(`turn order: emissary at ${turns.indexOf(emissary.id)}, mouther at ${turns.indexOf(mouther.id)}, foe at ${turns.indexOf(foe.id)}`);
  h.expect((await live()).includes(mouther.id), "check 1: the mouther is on the scene");
  h.expect(turns.includes(mouther.id) && turns.indexOf(mouther.id) === turns.indexOf(emissary.id) + 1,
    "check 2: in the running combat the mouther sits right after the emissary");

  // The emissary's turn ends: the mouther acts next, before the foe.
  await h.nextTurn();
  const now = await h.script("return game.combat?.combatant?.tokenId ?? null;");
  h.log(`after the emissary's turn: ${now === mouther.id ? "the mouther" : now === foe.id ? "the foe" : String(now)}`);
  h.expect(now === mouther.id, "check 3: the mouther takes the turn right after the emissary");
});
