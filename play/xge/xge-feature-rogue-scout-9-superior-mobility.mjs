// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./xge-feature-rogue-scout-9-superior-mobility.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.world.ddb-base-world-ddb-classes.Item.DSRuaEL8Joy0DyCI";
const EFFECT = "DkiBL2gOIwzRrTb8";

// covers: the scout is set to no climbing speed and a 20 ft swimming speed, then gets the feature. Its effect is rewritten to
// the movement bonus: walking +10, swimming 20 -> 30, climbing stays 0. Without the rule the climb would read 10.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const bearer = await h.caster();
  if (!bearer) { h.expect(false, "the caster could not be found"); return; }
  const actor = h.actorOf(bearer);

  // The derived speeds (dnd5e 6: movement.speeds, older: movement.<type>) and the source ones, read on the page.
  const SPEEDS = `const m = ${actor}.system.attributes.movement; const s = m.speeds ?? m;
    return { walk: Number(s.walk) || 0, climb: Number(s.climb) || 0, swim: Number(s.swim) || 0, fly: Number(s.fly) || 0 };`;
  const source = await h.script(`const s = ${actor}._source.system.attributes.movement.speeds ?? {};
    return { climb: s.climb ?? null, swim: s.swim ?? null };`);
  if (!source) { h.expect(false, "the caster's speeds could not be read"); return; }
  ctx.restore(() => h.script(`await ${actor}.update({ "system.attributes.movement.speeds.climb": ${JSON.stringify(source.climb)},
    "system.attributes.movement.speeds.swim": ${JSON.stringify(source.swim)} }); return true;`).catch(() => {}));
  // No climbing speed, a 20 ft swimming speed, for the run.
  await h.script(`await ${actor}.update({ "system.attributes.movement.speeds.climb": 0,
    "system.attributes.movement.speeds.swim": 20 }); return true;`);
  await h.pause(800);
  const before = await h.script(SPEEDS);
  h.log(`speeds before the feature ${JSON.stringify(before)}`);

  const itemId = await h.give(bearer, ITEM);
  const CHANGES = `const e = ${actor}.items.get(${JSON.stringify(itemId)})?.effects.get(${JSON.stringify(EFFECT)});
    return e ? (e.system?.changes ?? e.changes ?? []).map((c) => c.key) : null;`;
  const rewritten = await h.until(async () => {
    const keys = await h.script(CHANGES);
    return Array.isArray(keys) && keys.length === 1 && keys[0] === "system.attributes.movement.bonus";
  }, 20);
  h.log(`effect change keys ${JSON.stringify(await h.script(CHANGES))}`);
  h.expect(rewritten, "check 1: the feature's effect carries the movement bonus alone");
  await h.pause(800);

  const after = await h.script(SPEEDS);
  h.log(`speeds with the feature ${JSON.stringify(after)}`);
  h.expect(!!before && !!after && after.walk === before.walk + 10, "check 2: the walking speed rises by 10 ft");
  h.expect(!!before && !!after && before.swim === 20 && after.swim === 30, "check 3: the existing 20 ft swimming speed rises to 30 ft");
  h.expect(!!before && !!after && before.climb === 0 && after.climb === 0, "check 4: no climbing speed is granted to a scout that has none");
});
