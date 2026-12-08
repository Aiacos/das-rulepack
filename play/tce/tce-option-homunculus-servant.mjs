// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./tce-option-homunculus-servant.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.dnd-tashas-cauldron.tcoe-character-options.Item.tcoeHomunculusSe";
const SUMMON = "1dsQLz9ujRXjJRKQ";

// covers: summoned in a combat, the homunculus stands right after its artificer; at 0 HP it vanishes; a second one
// vanishes when the artificer dies.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const caster = await h.caster();
  const foe = await h.target("mmBanditCaptain0");
  const itemId = await h.give(caster, ITEM);
  await h.pause(800);
  const grid = await ctx.gridSize();
  const p = await ctx.position(caster);
  const summoned = [];
  const live = async () => (await ctx.call("list-scene-objects", { type: "Token" })).objects.Token.map((t) => t.id);
  // The summon imports its creature into the world. Afterwards: the tokens this run summoned go first, then the creatures
  // it imported (a restore of its own would run before the tokens are gone).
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
  await h.combat(caster, foe);
  await h.pause(800);
  const order = () => h.script("return (game.combat?.turns ?? []).map((c) => c.tokenId);");

  // First summoning, two squares below the caster (the row to the east holds the arena's own tokens).
  const at = (dy) => ({ tokenId: caster.id, itemId, activityId: SUMMON, x: p.x, y: p.y + dy * grid });
  const first = (await ctx.engine("summonAt", at(2))).tokens?.[0];
  if (!first) { h.expect(false, "the homunculus could not be summoned"); return; }
  summoned.push(first.id);
  await h.pause(2500);
  const turns = await order();
  h.log(`turn order: caster at ${turns.indexOf(caster.id)}, homunculus at ${turns.indexOf(first.id)}, foe at ${turns.indexOf(foe.id)}`);
  h.expect((await live()).includes(first.id), "check 1: the homunculus is on the scene");
  h.expect(turns.indexOf(first.id) === turns.indexOf(caster.id) + 1,
    "check 2: in the running combat it takes its turn right after its artificer");

  // Its hit points dropped to 0 through its own actor, as damage does.
  await h.script(`await canvas.scene.tokens.get(${JSON.stringify(first.id)})?.actor?.update({ "system.attributes.hp.value": 0 });
    return true;`);
  const goneAtZero = await h.until(async () => !(await live()).includes(first.id), 16);
  h.expect(goneAtZero, "check 3: at 0 hit points the homunculus vanishes");

  // A second homunculus, then the artificer marked dead (the status taken off at the end).
  const second = (await ctx.engine("summonAt", at(3))).tokens?.[0];
  if (!second) { h.expect(false, "check 4: a second homunculus could not be summoned"); return; }
  summoned.push(second.id);
  await h.pause(2500);
  if (!(await live()).includes(second.id)) { h.expect(false, "check 4: the second homunculus is not on the scene"); return; }
  await h.status(caster, "dead");
  const goneWithCaster = await h.until(async () => !(await live()).includes(second.id), 16);
  h.expect(goneWithCaster, "check 4: the homunculus vanishes when its artificer dies");
});
