// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./wow-feat-hot-streak.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.dnd-world-warcraft.feats.Item.wowftHotStreak00";
const FIRE_BOLT = "Compendium.dnd-players-handbook.spells.Item.phbsplFireBolt00";
const BOLT_ATTACK = "23hcoYMwc0GUIB6V";
const FOE = "mmBanditCaptain0";
// covers: the feat is lent to the caster; a foe given fire resistance is hit by Fire Bolt (repeated until it hits) and loses
// every rolled point of fire damage. Without the rule dnd5e halves the fire damage for the resistance (rounded down), so the
// hit points lost would be less than the roll.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const caster = await h.caster();
  const foe = await h.target(FOE);
  if (!caster || !foe) { h.expect(false, "the creatures could not be placed"); return; }
  const featId = await h.give(caster, ITEM);
  const boltId = await h.give(caster, FIRE_BOLT, { spell: true });
  await h.pause(1000);

  // 1. The caster holds the feat.
  const held = await h.script(`return !!${h.actorOf(caster)}?.items?.get(${JSON.stringify(featId)});`);
  h.expect(held === true, "check 1: the caster holds the lent feat");
  if (held !== true) return;

  // 2. The foe resists fire for the run (its resistances and hit points put back at the end).
  const actor = h.actorOf(foe);
  const was = await h.script(`const a = ${actor};
    return { dr: Array.from(a?.system?.traits?.dr?.value ?? []), max: a?.system?.attributes?.hp?.max ?? null, value: a?.system?.attributes?.hp?.value ?? null };`);
  if (!Array.isArray(was?.dr)) { h.expect(false, "the foe's sheet could not be read"); return; }
  ctx.restore(() => h.script(`await ${actor}.update({ "system.traits.dr.value": ${JSON.stringify(was.dr)},
    ${was.max == null ? "" : `"system.attributes.hp.max": ${Number(was.max)},`} ${was.value == null ? "" : `"system.attributes.hp.value": ${Number(was.value)}`} }); return true;`).catch(() => {}));
  await h.script(`await ${actor}.update({ "system.traits.dr.value": ${JSON.stringify([...new Set([...was.dr, "fire"])])} }); return true;`);
  await h.pause(800);
  const resists = await h.script(`return Array.from(${actor}?.system?.traits?.dr?.value ?? []);`);
  h.expect(Array.isArray(resists) && resists.includes("fire"), "check 2: the foe resists fire damage");

  // 3. Fire Bolt until it hits; every rolled point of fire damage is taken. The foe's maximum is raised to 100 for the run, so
  // that hit points lost equal the damage applied.
  await h.script(`await ${actor}.update({ "system.attributes.hp.max": 100, "system.attributes.hp.value": 100 }); return true;`);
  await h.pause(500);
  const hit = await h.useUntil("hit", { caster, itemId: boltId, activityId: BOLT_ATTACK, targets: [foe], consume: false }, foe);
  if (!hit) return;
  await h.pause(1500);
  const cards = (await ctx.messagesSince(hit.used.usageMessageId)).filter((m) => m.type === "damage");
  const rolled = cards.flatMap((m) => m.rolls ?? []).reduce((sum, r) => sum + (Number(r.total) || 0), 0);
  const applied = hit.of(foe)?.damage?.applied;
  const left = await h.hp(foe);
  const hpNow = typeof left === "number" ? left : Number(left?.value);
  h.log(`hit: rolled ${rolled}, applied ${applied ?? "none"}, hit points ${hpNow}`);
  h.expect(rolled >= 1 && applied === rolled && 100 - hpNow === rolled,
    "check 3: the spell's fire damage lands in full on a foe that resists fire");
});
