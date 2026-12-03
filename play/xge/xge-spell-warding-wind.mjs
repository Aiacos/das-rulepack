// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./xge-spell-warding-wind.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.world.ddb-base-world-ddb-spells.Item.ddbWardinWind14I";
const CAST = "utilityWardiWind";
const FOE = "mmBandit00000000";

// A page script: the first weapon of the token's actor whose attack is a ranged one (the Bandit's light crossbow), or null.
const RANGED = (tokenId) => `const actor = canvas.scene.tokens.get(${JSON.stringify(tokenId)})?.actor;
  const w = (actor?.items ?? []).find((i) => (i.type === "weapon")
    && i.system.activities.some((a) => (a.type === "attack") && (a.attack?.type?.value === "ranged")));
  return w ? { id: w.id, name: w.name } : null;`;
// A page script: a copy of that weapon on the caster's actor, for the caster's own shot out of the wind.
const LEND = (fromId, toId, itemId) => `const from = canvas.scene.tokens.get(${JSON.stringify(fromId)})?.actor;
  const to = canvas.scene.tokens.get(${JSON.stringify(toId)})?.actor;
  const src = from?.items.get(${JSON.stringify(itemId)});
  if (!src || !to) return null;
  const data = src.toObject(); delete data._id;
  const [made] = await to.createEmbeddedDocuments("Item", [data]);
  return made?.id ?? null;`;
const DROP = (toId, itemId) => `const to = canvas.scene.tokens.get(${JSON.stringify(toId)})?.actor;
  await to?.items.get(${JSON.stringify(itemId)})?.delete(); return true;`;
// A page script: the caster's concentration on the spell ended (its concentration effect removed).
const END = (toId, itemId) => `const actor = canvas.scene.tokens.get(${JSON.stringify(toId)})?.actor;
  const item = actor?.items.get(${JSON.stringify(itemId)});
  const held = (actor?.effects ?? []).filter((e) => e.statuses?.has("concentrating")
    && [e.origin, e.system?.origin?.item, e.system?.origin?.activity].some((u) => typeof u === "string" && item && u.startsWith(item.uuid)));
  for (const e of held) await e.delete();
  return held.length;`;
const NAME = (toId, itemId) => `return canvas.scene.tokens.get(${JSON.stringify(toId)})?.actor?.items.get(${JSON.stringify(itemId)})?.name ?? null;`;

// covers: with the wind held, a crossbow shot into it at the caster from 30 feet and the caster's shot out of it both get
// the wind's disadvantage; a shooter 10 feet away, inside the wind, does not; once concentration ends, neither does the far one.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const caster = await h.caster();
  const foe = await h.target(FOE);
  if (!caster || !foe) { h.expect(false, "the creatures could not be placed"); return; }
  const itemId = await h.give(caster, ITEM, { spell: true });
  const spellName = await h.script(NAME(caster.id, itemId));
  const grid = await ctx.gridSize();
  const home = await ctx.position(foe);
  const spot = await ctx.position(caster);
  ctx.restore(async () => {
    await ctx.call("move-token", { tokenId: foe.id, x: home.x, y: home.y, elevation: home.elevation ?? 0 }).catch(() => {});
  });

  const bow = await h.script(RANGED(foe.id));
  if (!bow) { h.expect(false, `the ${FOE} carries no ranged weapon: nothing could be checked`); return; }
  const lent = await h.script(LEND(foe.id, caster.id, bow.id));
  if (!lent) { h.expect(false, "the ranged weapon could not be handed to the caster"); return; }
  ctx.restore(() => h.script(DROP(caster.id, lent)).catch(() => null));

  // The wind is raised: the use is settled, and whatever zone the item's own data lays is removed after the run.
  const cast = await h.use({ caster, itemId, activityId: CAST, targets: [] });
  if (cast.used?.regionId) {
    ctx.restore(() => ctx.call("delete-scene-object", { type: "Region", objectId: cast.used.regionId }).catch(() => {}));
  }
  const holding = await h.until(async () => (await h.effectsFrom(caster, itemId)).length > 0, 12);
  h.log(`cast: concentration ${holding ? "held" : "missing"}; weapon ${bow.name}; spell "${spellName}"`);
  if (!holding) { h.expect(false, "the caster does not hold the spell: nothing could be checked"); return; }

  const fromWind = (r) => (r?.disadvantage ?? []).some((x) => x === `content.${spellName}`);
  const reasons = (attackerId, targetId, weapon) => ctx.engine("attackReasons", { attackerId, targetId, itemId: weapon });
  const placeFoe = async (squares) => {
    await ctx.call("move-token", { tokenId: foe.id, x: spot.x + squares * grid, y: spot.y, elevation: spot.elevation ?? 0 });
    await h.pause(1200);
  };

  // Six squares away (30 feet): outside the wind, so every crossbow shot between the two crosses it.
  await placeFoe(6);
  const inbound = await reasons(foe.id, caster.id, bow.id);
  h.log(`30 ft, shot at the caster: ${JSON.stringify(inbound?.disadvantage ?? null)}`);
  h.expect(fromWind(inbound), "check 1: a crossbow shot from 30 feet into the wind at the caster has the wind's disadvantage");
  const outbound = await reasons(caster.id, foe.id, lent);
  h.log(`30 ft, the caster's shot: ${JSON.stringify(outbound?.disadvantage ?? null)}`);
  h.expect(fromWind(outbound), "check 2: the caster's crossbow shot out of the wind at 30 feet has the wind's disadvantage");

  // Two squares away (10 feet): the shooter stands inside the wind, nothing crosses it.
  await placeFoe(2);
  const near = await reasons(foe.id, caster.id, bow.id);
  const nearOut = await reasons(caster.id, foe.id, lent);
  h.log(`10 ft: in ${JSON.stringify(near?.disadvantage ?? null)}, out ${JSON.stringify(nearOut?.disadvantage ?? null)}`);
  h.expect(!!near && !!nearOut && !fromWind(near) && !fromWind(nearOut),
    "check 3: inside the wind, 10 feet from the caster, neither shot takes the wind's disadvantage");

  // The spell ends: the far shot is plain again.
  await placeFoe(6);
  const ended = await h.script(END(caster.id, itemId));
  await h.until(async () => (await h.effectsFrom(caster, itemId)).length === 0, 12);
  const after = await reasons(foe.id, caster.id, bow.id);
  h.log(`after the end (${ended} effect(s) removed): ${JSON.stringify(after?.disadvantage ?? null)}`);
  h.expect(!!after && !fromWind(after), "check 4: once concentration on the wind ends, the 30-foot shot no longer has its disadvantage");
});
