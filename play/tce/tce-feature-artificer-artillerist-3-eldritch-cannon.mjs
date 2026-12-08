// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./tce-feature-artificer-artillerist-3-eldritch-cannon.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.dnd-tashas-cauldron.tcoe-character-options.Item.tcoeartEldritchC";
const CREATE = "2DWqY1agE0hbnZlD";
// Artificer levels for the run (the class item the played Forge of the Artificer scenario of this feature uses): the
// cannon's hit points come from them.
const CLASS = "Compendium.dnd-forge-artificer.options.Item.efaArtificer0000";

// covers: the created cannon is placed outside the turn order, is removed when damage drops it to 0 hit points, and a new
// one is gone after an hour of world time. Without the rule it would enter the turn order and stay at 0 or after the hour.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const maker = await h.caster();
  const foe = await h.target("mmBanditCaptain0");
  if (!maker || !foe) { h.expect(false, "the creatures could not be placed"); return; }
  await ctx.ensureItem(maker, CLASS, { system: { levels: 5 } });
  const itemId = await h.give(maker, ITEM);
  await h.pause(800);
  const grid = await ctx.gridSize();
  const p = await ctx.position(maker);
  const summoned = [];
  const live = async () => (await ctx.call("list-scene-objects", { type: "Token" })).objects.Token.map((t) => t.id);
  // Afterwards: the world's clock back where it was, the cannons this run placed removed, then the creatures it imported.
  const t0 = (await ctx.engine("advanceTime", { seconds: 0 })).worldTime;
  const actorsBefore = await h.script("return game.actors.map((a) => a.id);");
  ctx.restore(async () => {
    const now = (await ctx.engine("advanceTime", { seconds: 0 })).worldTime;
    if (now !== t0) await ctx.engine("advanceTime", { seconds: t0 - now });
    const left = await live();
    for (const id of summoned) {
      if (left.includes(id)) await ctx.call("delete-scene-object", { type: "Token", objectId: id }).catch(() => {});
    }
    await h.script(`const before = new Set(${JSON.stringify(actorsBefore)});
      for (const a of game.actors.filter((x) => !before.has(x.id) && !x.getActiveTokens().length)) await a.delete();
      return true;`);
  });
  await h.combat(maker, foe);
  await h.pause(800);
  // Squares straight below the maker (the other tokens stand to its right).
  const at = (dy) => ({ tokenId: maker.id, itemId, activityId: CREATE, x: p.x, y: p.y + dy * grid });

  // 1. Created: on the scene, and not in the combat's turn order.
  const first = (await ctx.engine("summonAt", at(2))).tokens?.[0];
  if (!first) { h.expect(false, "the cannon could not be created"); return; }
  summoned.push(first.id);
  await h.pause(2500);
  const turns = await h.script("return (game.combat?.turns ?? []).map((c) => c.tokenId);");
  h.expect((await live()).includes(first.id) && !turns.includes(first.id),
    "check 1: the cannon is on the scene and takes no place in the turn order");

  // 2. Damage applied through the game system, as an attack would: at 0 hit points the cannon is removed.
  const hit = await h.script(`const a = ${h.actorOf(first)}; const before = a?.system.attributes.hp.value ?? null;
    await a?.applyDamage([{ value: 999, type: "force" }]); return { before };`);
  h.log(`the cannon's hit points before the damage: ${hit?.before}`);
  const destroyed = await h.until(async () => !(await live()).includes(first.id), 16);
  h.expect(hit?.before > 0 && destroyed, "check 2: reduced to 0 hit points, the cannon is removed");

  // 3. A new cannon, then an hour and a second of world time: it is gone.
  const second = (await ctx.engine("summonAt", at(3))).tokens?.[0];
  if (second) summoned.push(second.id);
  await h.pause(2000);
  const there = !!second && (await live()).includes(second.id);
  await ctx.engine("advanceTime", { seconds: 3601 });
  const expired = await h.until(async () => !(await live()).includes(second?.id), 16);
  h.expect(there && expired, "check 3: a new cannon is there, and gone once an hour has passed");
});
