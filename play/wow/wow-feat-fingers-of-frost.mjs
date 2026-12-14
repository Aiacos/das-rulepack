// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./wow-feat-fingers-of-frost.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.dnd-world-warcraft.feats.Item.wowftFingersFros";
// A single-target cold cantrip with an attack roll, from the official Player's Handbook module.
const RAY = "Compendium.dnd-players-handbook.spells.Item.phbsplRayofFrost";
const RAY_ATTACK = "VQQgdw0BEVD6wapC";
const FOE = "mmBanditCaptain0";

// covers: a foe given cold resistance takes half of 10 cold damage applied directly, but the full rolled cold damage of a Ray
// of Frost cast by the feat's bearer (without the rule it would take half).
export default handWritten(json, async (h) => {
  const caster = await h.caster();
  const foe = await h.target(FOE);
  if (!caster || !foe) { h.expect(false, "the creatures could not be placed"); return; }
  const foeActor = h.actorOf(foe);

  await h.give(caster, ITEM);
  const rayId = await h.give(caster, RAY, { spell: true });

  // The foe resists cold for the run (its own list put back at the end).
  const own = (await h.script(`return [...(${foeActor}?.system.traits.dr.value ?? [])];`)) ?? [];
  h.ctx.restore(() => h.script(`await ${foeActor}?.update({ "system.traits.dr.value": ${JSON.stringify(own)} }); return true;`)
    .catch(() => {}));
  await h.script(`await ${foeActor}.update({ "system.traits.dr.value": ${JSON.stringify([...new Set([...own, "cold"])])} });
    return true;`);
  await h.pause(1000);

  // 1. The resistance holds: 10 cold damage applied by dnd5e itself takes off 5.
  await h.setHp(foe, 40);
  await h.pause(500);
  const left = await h.script(`await ${foeActor}.applyDamage([{ value: 10, type: "cold", properties: new Set() }]);
    return ${foeActor}.system.attributes.hp.value;`);
  h.log(`foe resistances ${JSON.stringify([...own, "cold"])}; hit points from 40 after 10 cold applied directly: ${left}`);
  h.expect(left === 35, "check 1: the foe resists cold (10 cold applied directly takes off 5)");

  // 2. A Ray of Frost by the bearer that hits: the whole cold roll is applied, resistance set aside.
  const done = await h.useUntil("hit", { caster, itemId: rayId, activityId: RAY_ATTACK, targets: [foe] }, foe);
  if (!done) return;
  await h.pause(1500);
  const damages = done.resolution?.damageRoll?.damages ?? [];
  const cold = damages.filter((d) => d?.type === "cold").reduce((s, d) => s + (Number(d.value) || 0), 0);
  const applied = done.of(foe)?.damage?.applied;
  h.log(`Ray of Frost hit: cold rolled ${cold}, applied ${applied ?? "none"} (half would be ${Math.floor(cold / 2)})`);
  h.expect(cold > 0 && applied === cold, "check 2: the bearer's cold spell deals its full damage to the cold-resistant foe");
});
