// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./rhw-monster-priest-of-osybus-bonus-soul-tattoo.json", { with: { type: "json" } })).default;
// The monster is placed from its actor, its own feature used
// (Compendium.dnd-ravenloft-horrors-within.actors.Actor.rhwPriestofOsybu.Item.KKQ4hk8IPs4riPb0).
const CREATURE = "Compendium.dnd-ravenloft-horrors-within.actors.Actor.rhwPriestofOsybu";
const ITEM = "KKQ4hk8IPs4riPb0";
const ACTIVITY = "IWPaEC4VKxXWmqDz";
const FOE = "mmBanditCaptain0";

// covers: the shadow joins right after the priest; a second use dismisses the first shadow; a shadow at 0 HP leaves;
// the priest's death takes the last one away.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const cast = await h.cast({ priest: CREATURE }, { near: "Cible lointaine", disposition: -1 });
  const priest = cast?.priest;
  const foe = priest ? await h.target(FOE) : null;
  if (!priest || !foe) { h.expect(false, "the creatures could not be placed"); return; }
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
  // A combat with the priest first, then the foe.
  await h.combat(priest, foe);
  await h.pause(800);
  const order = () => h.script("return (game.combat?.turns ?? []).map((c) => c.tokenId);");

  // A free square beside the priest, inside the scene, read again before each use (the scene changes between them).
  const freePlace = () => h.script(`const g = canvas.scene.grid.size; const t = canvas.scene.tokens.get(${JSON.stringify(priest.id)});
    const w = t.width ?? 1; const at = { x: t._source.x, y: t._source.y }; const d = canvas.dimensions;
    const rest = canvas.scene.tokens.contents;
    for (const [dx, dy] of [[0, 1], [0, -1], [1, 0], [-1, 0], [1, 1], [-1, -1], [1, -1], [-1, 1], [0, 2], [0, -2], [2, 0], [-2, 0]]) {
      const c = { x: at.x + dx * w * g, y: at.y + dy * w * g };
      if (c.x < d.sceneX || c.y < d.sceneY || c.x + g > d.sceneX + d.sceneWidth || c.y + g > d.sceneY + d.sceneHeight) continue;
      if (rest.some((o) => o._source.x < c.x + g && c.x < o._source.x + (o.width ?? 1) * g
        && o._source.y < c.y + g && c.y < o._source.y + (o.height ?? 1) * g)) continue;
      return c;
    }
    return null;`);
  const animate = async () => {
    const place = await freePlace();
    if (!place) return null;
    const made = (await ctx.engine("summonAt", { tokenId: priest.id, itemId: ITEM, activityId: ACTIVITY, x: place.x, y: place.y }))
      .tokens?.[0] ?? null;
    if (made) summoned.push(made.id);
    await h.pause(2500);
    return made;
  };
  // A lethal blow, for the shadow: its own 0 Hit Points.
  const kill = (token) => h.script(`const a = ${h.actorOf(token)};
    await a.applyDamage([{ value: a.system.attributes.hp.value + 50, type: "force" }]); return true;`, 20000);
  // The priest's death as one effect only. A kill by damage creates several effects at once, and the engine then removes
  // the summon twice in parallel and logs an error for the second removal (Darshyne/dnd5e-combat#435, 0.303.0): the
  // summon leaves either way, the console check of this scenario would not pass.
  const die = (token) => h.script(`const a = ${h.actorOf(token)};
    await a.toggleStatusEffect("dead", { active: true, overlay: true }); return true;`, 20000);

  const first = await animate();
  if (!first) { h.expect(false, "the shadow could not be animated"); return; }
  const turns = await order();
  h.log(`turn order: priest at ${turns.indexOf(priest.id)}, shadow at ${turns.indexOf(first.id)}, foe at ${turns.indexOf(foe.id)}`);
  h.expect((await live()).includes(first.id), "check 1: the shadow is on the scene");
  h.expect(turns.indexOf(first.id) === turns.indexOf(priest.id) + 1,
    "check 2: in the running combat the shadow takes its turn right after the priest");

  // The feature used again: the earlier shadow is dismissed, the new one stays.
  const second = await animate();
  if (!second) { h.expect(false, "the second shadow could not be animated"); return; }
  const replaced = await h.until(async () => { const now = await live(); return !now.includes(first.id) && now.includes(second.id); }, 12);
  h.expect(replaced, "check 3: a new use dismisses the earlier shadow and keeps the new one");

  // The shadow reduced to 0 Hit Points leaves the scene.
  await kill(second);
  const destroyed = await h.until(async () => !(await live()).includes(second.id), 12);
  h.expect(destroyed, "check 4: a shadow reduced to 0 Hit Points leaves the scene");

  // One more shadow, then the priest dies: the shadow is no longer animate.
  const third = await animate();
  if (!third) { h.expect(false, "the third shadow could not be animated"); return; }
  await die(priest);
  const gone = await h.until(async () => !(await live()).includes(third.id), 12);
  h.expect(gone, "check 5: when the priest dies the shadow leaves the scene");
});
