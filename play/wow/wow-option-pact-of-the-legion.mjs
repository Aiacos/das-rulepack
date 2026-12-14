// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./wow-option-pact-of-the-legion.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.dnd-world-warcraft.classes.Item.wowinvPactLegion";
const SUMMON = "m7OR6fyM9MrmRGf6";

// covers: the pact lent to the caster, its Fel Imp is summoned during a running combat; the engine takes the imp for a familiar
// and puts it in the combat with an Initiative of its own. Without the rule the summon has no combat rule: the imp stays out of
// the combat and is no familiar to the engine.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const caster = await h.caster();
  const foe = await h.target("mmBanditCaptain0");
  if (!caster || !foe) { h.expect(false, "the creatures could not be placed"); return; }
  const itemId = await h.give(caster, ITEM);
  await h.pause(800);
  const grid = await ctx.gridSize();
  const p = await ctx.position(caster);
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
  // A combat with fixed initiatives: the caster at 20, the foe at 10.
  if (!(await h.combat(caster, foe))) return;
  await h.pause(800);

  // The imp summoned two squares below the caster (the row to the east holds the arena's own tokens).
  const imp = (await ctx.engine("summonAt", { tokenId: caster.id, itemId, activityId: SUMMON, x: p.x, y: p.y + 2 * grid })).tokens?.[0];
  if (!imp) { h.expect(false, "the Fel Imp could not be summoned"); return; }
  summoned.push(imp.id);
  await h.pause(3000);
  h.expect((await live()).includes(imp.id), "check 1: the Fel Imp is on the scene");
  const fam = await ctx.engine("familiar", { tokenId: imp.id });
  h.log(`familiar: ${JSON.stringify(fam)}`);
  h.expect(fam?.familiar === true, "check 2: the engine takes the imp for the caster's familiar");
  const joined = await h.until(async () => (await h.script(`const c = game.combat?.combatants.find((x) => x.tokenId === ${JSON.stringify(imp.id)});
    return c ? Number.isFinite(c.initiative) : false;`)) === true, 16);
  h.expect(joined, "check 3: the imp joins the running combat with an Initiative of its own");
});
