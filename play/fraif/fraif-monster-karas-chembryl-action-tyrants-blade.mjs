// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./fraif-monster-karas-chembryl-action-tyrants-blade.json", { with: { type: "json" } })).default;
// The monster is placed from its compendium actor (outside the Monster Manual: found by its uuid, then its id); the blade is
// its own embedded item, the id at the end of the item uuid
// (Compendium.dnd-adventures-faerun.actors.Actor.aifKarasChembryl.Item.3wOC5dZIMHbtFVVv).
const ACTOR_UUID = "Compendium.dnd-adventures-faerun.actors.Actor.aifKarasChembryl";
const ACTOR_ID = "aifKarasChembryl";
const ITEM = "3wOC5dZIMHbtFVVv";
const ATTACK = "88FoWZzbnxmZUlw4";
const FOE = "mmBanditCaptain0";

// covers: a plain hit on a foe without fear places the fear effect and adds no psychic damage; a hit on a foe already
// Frightened adds the psychic damage to the roll and places no second fear effect. Hits come from repeating the attack
// (h.useUntil; a critical is not taken). Without the rule the item places fear on both hits and never adds psychic damage.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const cast = await h.cast({ creature: [ACTOR_UUID, ACTOR_ID] }, { near: "Lanceur", disposition: -1 });
  const creature = cast?.creature;
  const others = creature ? await h.cast({ foe: FOE }, { near: "Cible", disposition: 1 }) : null;
  const foe = others?.foe;
  if (!creature || !foe) { h.expect(false, "the creatures could not be placed"); return; }
  await h.pause(1000);
  // The foe stands within the blade's reach: a free square touching the creature, with no wall in between.
  const at = await ctx.position(creature);
  const spot = await h.script(`const g = canvas.scene.grid.size;
    const me = canvas.scene.tokens.get(${JSON.stringify(creature.id)});
    const from = { x: ${Number(at.x)}, y: ${Number(at.y)} }; const mw = me.width ?? 1;
    const t = canvas.scene.tokens.get(${JSON.stringify(foe.id)}); const w = t.width ?? 1;
    const rest = canvas.scene.tokens.contents.filter((o) => o.id !== t.id);
    const mid = (p, n) => ({ x: p.x + n * g / 2, y: p.y + n * g / 2 });
    const spots = [];
    for (let dx = -w; dx <= mw; dx++) for (let dy = -w; dy <= mw; dy++) {
      if (dx > -w && dx < mw && dy > -w && dy < mw) continue;
      spots.push({ x: from.x + dx * g, y: from.y + dy * g });
    }
    for (const c of spots) {
      if (rest.some((o) => o._source.x < c.x + w * g && c.x < o._source.x + (o.width ?? 1) * g
        && o._source.y < c.y + w * g && c.y < o._source.y + (o.height ?? 1) * g)) continue;
      if (["move", "sight"].some((type) => CONFIG.Canvas.polygonBackends[type]
        .testCollision(mid(from, mw), mid(c, w), { type, mode: "any" }))) continue;
      return c;
    }
    return null;`);
  if (!spot) { h.expect(false, "no free square beside the creature"); return; }
  await ctx.call("move-token", { tokenId: foe.id, x: spot.x, y: spot.y, elevation: at.elevation ?? 0 });
  await h.pause(800);

  if (!(await h.combat(creature, foe))) return;

  const frightened = (effects) => effects.filter((e) => (e.statuses ?? []).includes("frightened"));
  // The damage types the hit's roll carried: the resolution's damage roll, else the damage messages since the use.
  const typesOf = async (done) => {
    const messages = (await ctx.messagesSince(done.used.usageMessageId)).filter((m) => m.type === "damage");
    return [...new Set([...(done.resolution?.damageRoll?.damages ?? []).map((d) => d?.type),
      ...messages.flatMap((m) => m.rolls ?? []).map((x) => x?.options?.type)].filter((x) => typeof x === "string" && x))];
  };
  // One non-critical hit on the foe; the fear effects new on it afterwards and the damage types rolled.
  const strike = async () => {
    const placed = await h.fresh(foe);
    const done = await h.useUntil("hit", { caster: creature, itemId: ITEM, activityId: ATTACK, targets: [foe], consume: false }, foe);
    if (!done) return null;
    await h.pause(2500);
    return { fears: frightened(await placed()).length, types: await typesOf(done) };
  };

  // 1-2. The foe is not Frightened: the hit places fear and rolls no psychic damage.
  h.log(`before: frightened ${await h.hasStatus(foe, "frightened")}`);
  const first = await strike();
  if (!first) return;
  h.log(`first hit: ${JSON.stringify(first)}`);
  h.expect(!first.types.includes("psychic"), "check 1: a hit on a foe without fear rolls no psychic damage");
  h.expect(first.fears === 1, "check 2: a hit on a foe without fear places the fear effect");

  // 3-4. The foe is Frightened now (from that hit, or set for the run if it is gone): the hit rolls psychic damage and places
  // no second fear effect.
  if (!(await h.hasStatus(foe, "frightened"))) await h.status(foe, "frightened");
  await h.pause(800);
  const second = await strike();
  if (!second) return;
  h.log(`second hit: ${JSON.stringify(second)}`);
  h.expect(second.types.includes("psychic"), "check 3: a hit on a Frightened foe adds psychic damage to the roll");
  h.expect(second.fears === 0, "check 4: a hit on a Frightened foe places no fear effect again");
});
