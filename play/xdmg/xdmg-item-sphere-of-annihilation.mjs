// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./xdmg-item-sphere-of-annihilation.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.dnd-dungeon-masters-guide.equipment.Item.dmgSphereOfAnnih";
const ENTER_SAVE = "eA2EcW8p6IoxeM4n";
const FOE = "mmBanditCaptain0";

// covers: a foe that makes death saves (marked important for the run) dropped to 0 HP by the sphere's save damage is Dead,
// not merely Unconscious as the engine's 0 HP rule would leave it.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const holder = await h.caster();
  const foe = await h.target(FOE);
  if (!holder || !foe) { h.expect(false, "the creatures could not be placed"); return; }
  const itemId = await h.give(holder, ITEM);
  await h.pause(1000);

  // The foe stands on a free square beside the holder, with no wall in between.
  const at = await ctx.position(holder);
  const spot = await h.script(`const g = canvas.scene.grid.size; const at = { x: ${Number(at.x)}, y: ${Number(at.y)} };
    const me = ${JSON.stringify(foe.id)}; const rest = canvas.scene.tokens.contents.filter((o) => o.id !== me);
    const centre = (p) => ({ x: p.x + g / 2, y: p.y + g / 2 });
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) {
      const c = { x: at.x + dx * g, y: at.y + dy * g };
      if (rest.some((o) => o._source.x < c.x + (o.width ?? 1) * g && c.x < o._source.x + (o.width ?? 1) * g
        && o._source.y < c.y + (o.height ?? 1) * g && c.y < o._source.y + (o.height ?? 1) * g)) continue;
      if (["move", "sight"].some((type) => CONFIG.Canvas.polygonBackends[type]
        .testCollision(centre(at), centre(c), { type, mode: "any" }))) continue;
      return c;
    }
    return null;`);
  if (!spot) { h.expect(false, "no free square beside the holder"); return; }
  await ctx.call("move-token", { tokenId: foe.id, x: spot.x, y: spot.y, elevation: at.elevation ?? 0 });
  await h.pause(800);

  // The foe makes death saves for the run (an important NPC): at 0 HP the engine would leave it Unconscious. Its maximum is
  // raised so that the sphere's 8d10 can never kill it outright by massive damage. Everything is put back at the end.
  const actor = h.actorOf(foe);
  const was = await h.script(`const a = ${actor}; return { value: a.system.attributes.hp.value, max: a.system.attributes.hp.max,
    important: !!a.system.traits?.important };`);
  ctx.restore(() => h.script(`await ${actor}?.update({ "system.traits.important": ${was?.important === true},
    "system.attributes.hp.max": ${Number(was?.max) || 1}, "system.attributes.hp.value": ${Number(was?.value) || 1} }); return true;`)
    .catch(() => {}));
  ctx.restore(() => ctx.removeStatusEffects(foe, "unconscious").catch(() => {}));
  ctx.restore(() => ctx.removeStatusEffects(foe, "dead").catch(() => {}));
  const ready = async () => h.script(`const a = ${actor};
    await a.update({ "system.traits.important": true, "system.attributes.hp.max": 300 });
    await a.update({ "system.attributes.hp.value": 1 });
    return { value: a.system.attributes.hp.value, max: a.system.attributes.hp.max, important: !!a.system.traits?.important };`);

  // The sphere's save is used on the foe at 1 HP until its damage lands (a success may leave it untouched).
  let down = null;
  for (let n = 0; n < 20 && !down; n++) {
    const state = await ready();
    if (!(state?.important && state.max >= 300 && state.value === 1)) { h.log(`setup refused: ${JSON.stringify(state)}`); continue; }
    const used = await h.use({ caster: holder, itemId, activityId: ENTER_SAVE, targets: [foe], consume: false });
    await h.pause(2000);
    const hp = await h.hp(foe);
    h.log(`try ${n + 1}: outcome ${used.outcome(foe) ?? "none"}, hit points ${hp}`);
    if (hp === 0) down = used;
  }
  h.expect(!!down, "check 1: the sphere's save damage drops the foe to 0 hit points");
  if (!down) return;

  const dead = await h.until(async () => h.hasStatus(foe, "dead"), 12);
  h.log(`dead ${dead}, unconscious ${await h.hasStatus(foe, "unconscious")}`);
  h.expect(dead, "check 2: dropped to 0 by that damage, the foe is Dead though it makes death saves");
});
