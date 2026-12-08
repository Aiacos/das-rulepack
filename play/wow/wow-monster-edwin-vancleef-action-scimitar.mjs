// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import(
  "./wow-monster-edwin-vancleef-action-scimitar.json", { with: { type: "json" } })).default;
// VanCleef placed from his compendium actor (a full uuid: a bare id would be looked up in the Monster Manual); the scimitar is
// his own embedded item (...Actor.wowEdwinVanCle0Y.Item.6fnpyLXhRlTFWHfA), used on the placed actor.
const CREATURE = "Compendium.dnd-world-warcraft.actors.Actor.wowEdwinVanCle0Y";
const ITEM = "6fnpyLXhRlTFWHfA";
const ATTACK = "rIDolnETa6V80INe";
const FOE = "mmBanditCaptain0";
// Under the foe's maximum: hit points set above it are cut at the next damage, and the cut reads as damage.
const HP = 40;

// covers: a hit and a failed Constitution save leave one wound; a second hit and failed save on the wounded foe add none and
// leave the first untouched; at the start of the foe's turn the wound costs it 2d6 hit points. Hits and failed saves come
// from repeating the attack (h.useUntil) until they happen.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const cast = await h.cast({ creature: CREATURE }, { near: "Lanceur", disposition: 1 });
  const vancleef = cast?.creature ?? null;
  const foes = vancleef ? await h.cast({ foe: FOE }, { near: "Cible", disposition: -1 }) : null;
  const foe = foes?.foe ?? null;
  if (!vancleef || !foe) { h.expect(false, "the creatures could not be placed"); return; }
  await h.pause(1000);

  // The foe on a free square beside VanCleef, with no wall in between (the scimitar's reach).
  const at = await ctx.position(vancleef);
  const spot = await h.script(`const g = canvas.scene.grid.size;
    const me = canvas.scene.tokens.get(${JSON.stringify(vancleef.id)});
    const from = { x: ${Number(at.x)}, y: ${Number(at.y)} }; const mw = me.width ?? 1;
    const t = canvas.scene.tokens.get(${JSON.stringify(foe.id)}); const w = t.width ?? 1;
    const rest = canvas.scene.tokens.contents.filter((o) => o.id !== t.id);
    const mid = (p, n) => ({ x: p.x + n * g / 2, y: p.y + n * g / 2 });
    for (let dx = -w; dx <= mw; dx++) for (let dy = -w; dy <= mw; dy++) {
      if (dx > -w && dx < mw && dy > -w && dy < mw) continue;
      const c = { x: from.x + dx * g, y: from.y + dy * g };
      if (c.x < 0 || c.y < 0 || c.x + w * g > canvas.dimensions.width || c.y + w * g > canvas.dimensions.height) continue;
      if (rest.some((o) => o._source.x < c.x + w * g && c.x < o._source.x + (o.width ?? 1) * g
        && o._source.y < c.y + w * g && c.y < o._source.y + (o.height ?? 1) * g)) continue;
      if (["move", "sight"].some((type) => CONFIG.Canvas.polygonBackends[type]
        .testCollision(mid(from, mw), mid(c, w), { type, mode: "any" }))) continue;
      return c;
    }
    return null;`);
  if (!spot) { h.expect(false, "no free square beside VanCleef"); return; }
  await ctx.call("move-token", { tokenId: foe.id, x: spot.x, y: spot.y, elevation: at.elevation ?? 0 });
  await h.pause(800);

  // A combat with VanCleef first: the foe's turn start comes with the next turn.
  if (!(await h.combat(vancleef, foe))) return;
  await h.pause(800);

  // The wounds on the foe, read on the live actor: the runner's own effect list does not carry the item in `origin` on
  // dnd5e 6.1, so a count made from it reads 0 while the wound is there.
  const count = async () => (await h.script(`return ${h.actorOf(foe)}.effects
    .filter((e) => !e.disabled && String(e.origin ?? "").includes(${JSON.stringify(`Item.${ITEM}`)})).length;`)) ?? 0;
  // One hit followed by a failed save on the foe; the wounds new on it afterwards.
  const struck = async () => {
    const had = await count();
    const done = await h.useUntil("failedSave", { caster: vancleef, itemId: ITEM, activityId: ATTACK, targets: [foe],
      consume: false }, foe);
    await h.pause(2500);
    return { failed: !!done, wounds: (await count()) - had };
  };

  // A first hit and failed save: one wound.
  const first = await struck();
  h.log(`first: ${JSON.stringify(first)}`);
  h.expect(first.failed && first.wounds === 1, "check 1: a hit and a failed save leave one wound on the foe");

  // A second hit and failed save on the wounded foe: no second wound, and the first one is not written again (dnd5e rewrites
  // an effect that is already there under the same id: when it was last written tells the two apart).
  const written = () => h.script(`return ${h.actorOf(foe)}.effects
    .filter((e) => String(e.origin ?? "").includes(${JSON.stringify(`Item.${ITEM}`)}))
    .map((e) => e._stats?.modifiedTime ?? null);`);
  const before = await written();
  const again = await struck();
  const after = await written();
  const untouched = before.length === 1 && JSON.stringify(before) === JSON.stringify(after);
  h.log(`again: ${JSON.stringify(again)}, wounds on it ${after.length}, the wound written again: ${!untouched}`);
  h.expect(again.failed && again.wounds === 0 && untouched,
    "check 2: a foe that already has the wound gets no second one on another failed save");

  // The foe's turn starts: the wound costs it 2d6 hit points.
  await h.setHp(foe, HP);
  await h.pause(800);
  if (!(await h.nextTurn())) return;
  await h.until(async () => (await h.hp(foe)) < HP, 16);
  await h.pause(1500);
  const hp = await h.hp(foe);
  h.log(`start of the foe's turn: ${HP} -> ${hp}`);
  h.expect(HP - hp >= 2 && HP - hp <= 12, `check 3: at the start of its turn the wounded foe loses 2d6 hit points (${HP} -> ${hp})`);
  h.expect((await count()) === 1, "check 4: the wound is still on the foe after its turn starts");
});
