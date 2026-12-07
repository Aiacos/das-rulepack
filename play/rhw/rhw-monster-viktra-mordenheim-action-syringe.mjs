// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import(
  "./rhw-monster-viktra-mordenheim-action-syringe.json", { with: { type: "json" } })).default;
// The monster placed from its compendium actor; the feature is its own embedded item
// (Compendium.dnd-ravenloft-horrors-within.actors.Actor.rhwViktraMordenh.Item.c90Cl09SbCpES3bd).
const ACTOR_UUID = "Compendium.dnd-ravenloft-horrors-within.actors.Actor.rhwViktraMordenh";
const CREATURE = "rhwViktraMordenh";
const ITEM = "c90Cl09SbCpES3bd";
// The serum activity whose effect is the healing block, and that effect.
const SERUM = "aOHKLsuRRxGnBozA";
const EFFECT = "Ozopxf6OO4DyLdBk";
const OTHER = "mmBanditCaptain0";

// Healing given as a spell or a potion gives it: through the game system's own damage application, which the engine watches.
const heal = (h, token, value) => h.script(`const a = ${h.actorOf(token)};
  await a.applyDamage([{ value: ${Number(value)}, type: "healing" }]); return true;`);

// covers: the serum's effect, which the item places without any change of its own, keeps its bearer from regaining hit points
// under the rule; another creature healed the same way regains them. Without the rule the bearer heals like the other one.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const cast = await h.cast({ creature: [ACTOR_UUID, CREATURE] }, { near: "Lanceur", disposition: -1 });
  const creature = cast?.creature;
  const others = creature ? await h.cast({ target: OTHER, other: OTHER }, { near: "Cible", disposition: -1 }) : null;
  const { target, other } = others ?? {};
  if (!creature || !target || !other) { h.expect(false, "the creatures could not be placed"); return; }
  await h.pause(1000);
  // The target stands beside the creature (the syringe reaches 5 feet), on a free square with no wall in between.
  const at = await ctx.position(creature);
  const spot = await h.script(`const g = canvas.scene.grid.size; const at = { x: ${Number(at.x)}, y: ${Number(at.y)} };
    const rest = canvas.scene.tokens.contents.filter((t) => t.id !== ${JSON.stringify(target.id)});
    const centre = (p) => ({ x: p.x + g / 2, y: p.y + g / 2 });
    const steps = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]];
    for (const [dx, dy] of steps) {
      const c = { x: at.x + dx * g, y: at.y + dy * g };
      if (rest.some((o) => o._source.x < c.x + g && c.x < o._source.x + (o.width ?? 1) * g
        && o._source.y < c.y + g && c.y < o._source.y + (o.height ?? 1) * g)) continue;
      if (["move", "sight"].some((type) => CONFIG.Canvas.polygonBackends[type]
        .testCollision(centre(at), centre(c), { type, mode: "any" }))) continue;
      return c;
    }
    return null;`);
  if (!spot) { h.expect(false, "no free square beside the creature"); return; }
  await ctx.call("move-token", { tokenId: target.id, x: spot.x, y: spot.y, elevation: at.elevation ?? 0 });
  await h.pause(800);

  // The serum's effect, told by its name on the creature's own item.
  const name = await h.script(`const item = ${h.actorOf(creature)}?.items.get(${JSON.stringify(ITEM)});
    return item?.effects.get(${JSON.stringify(EFFECT)})?.name ?? null;`);
  const placed = await h.fresh(target);
  const blocked = async () => (await placed()).find((e) => e.name === name) ?? null;
  await h.setHp(target, 100);
  await h.use({ caster: creature, itemId: ITEM, activityId: SERUM, targets: [target], consume: false, rollDamage: true });
  const on = !!name && (await h.until(async () => !!(await blocked()), 12));
  h.log(`serum effect ${name}: on the target ${on}`);
  h.expect(on, "check 1: the serum's effect is on the target");
  if (!on) return;

  // Both creatures at the same hit points, both healed by 10 the same way.
  // 20, under every creature's maximum here: a heal that reaches the maximum is cut, and the two readings would differ for that.
  await h.setHp(target, 20);
  await h.setHp(other, 20);
  await h.pause(800);
  await heal(h, target, 10);
  await heal(h, other, 10);
  await h.pause(1500);
  const got = { target: await h.hp(target), other: await h.hp(other) };
  h.log(`healed 10 from 20: target ${got.target}, other creature ${got.other}`);
  h.expect(got.target === 20, "check 2: the bearer of the serum's effect regains no hit points");
  h.expect(got.other === 30, "check 3: another creature healed the same way regains them");
});
