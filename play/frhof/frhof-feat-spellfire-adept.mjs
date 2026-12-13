// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./frhof-feat-spellfire-adept.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.dnd-heroes-faerun.options.Item.hofSpellfireAdep";
// Two cantrips of the Player's Handbook lent to the caster: a radiant one with a save, a fire one with an attack roll.
const FLAME = "Compendium.dnd-players-handbook.spells.Item.phbsplSacredFlam";
const BOLT = "Compendium.dnd-players-handbook.spells.Item.phbsplFireBolt00";
const FOE = "mmBanditCaptain0";

// covers: a foe made to resist radiant and fire takes half of a radiant cantrip before the feat is held and all of it after;
// a fire cantrip that hits is still halved with the feat held.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const caster = await h.caster();
  const foe = await h.target(FOE);
  if (!caster || !foe) { h.expect(false, "the creatures could not be placed"); return; }
  const foeActor = h.actorOf(foe);

  // The foe is given Resistance to radiant and fire for the run (put back at the end).
  const was = (await h.script(`return [...(${foeActor}?.system.traits.dr.value ?? [])];`)) ?? [];
  ctx.restore(() => h.script(`await ${foeActor}?.update({ "system.traits.dr.value": ${JSON.stringify(was)} }); return true;`).catch(() => {}));
  const wanted = [...new Set([...was, "radiant", "fire"])];
  await h.script(`await ${foeActor}?.update({ "system.traits.dr.value": ${JSON.stringify(wanted)} }); return true;`);
  const resists = await h.until(async () => {
    const now = (await h.script(`return [...(${foeActor}?.system.traits.dr.value ?? [])];`)) ?? [];
    return now.includes("radiant") && now.includes("fire");
  }, 10);
  if (!resists) { h.expect(false, "the foe could not be made to resist radiant and fire"); return; }

  const flameId = await h.give(caster, FLAME, { spell: true });
  const boltId = await h.give(caster, BOLT, { spell: true });
  await h.pause(1000);
  const activityOf = (itemId, type) => h.script(`const it = ${h.actorOf(caster)}?.items.get(${JSON.stringify(itemId)});
    return (it?.system.activities ?? []).find((a) => a.type === ${JSON.stringify(type)})?.id ?? null;`);
  const flameActivity = await activityOf(flameId, "save");
  const boltActivity = await activityOf(boltId, "attack");
  if (!flameActivity || !boltActivity) { h.expect(false, "the cantrips' activities could not be read"); return; }

  // One landed use: the damage rolled (the damage cards since the usage card) and the damage the engine applied to the foe.
  const landed = async (itemId, activityId, roll) => {
    const done = await h.useUntil(roll, { caster, itemId, activityId, targets: [foe], consume: false }, foe);
    if (!done) return null;
    await h.pause(1500);
    const cards = (await ctx.messagesSince(done.used.usageMessageId)).filter((m) => m.type === "damage");
    const rolled = cards.flatMap((m) => m.rolls ?? []).reduce((t, r) => t + (Number(r.total) || 0), 0);
    return { rolled, applied: Number(done.of(foe)?.damage?.applied ?? 0) };
  };

  // Control, before the feat: the radiant cantrip's damage is halved by the foe's resistance.
  const before = await landed(flameId, flameActivity, "failedSave");
  h.log(`radiant, without the feat: ${JSON.stringify(before)}`);
  if (!before) return;
  h.expect(before.rolled > 0 && before.applied === Math.floor(before.rolled / 2),
    "check 1: without the feat the foe's Resistance halves the radiant damage");

  // The feat held: the same cantrip deals all its damage.
  await h.give(caster, ITEM);
  await h.pause(1000);
  const after = await landed(flameId, flameActivity, "failedSave");
  h.log(`radiant, with the feat: ${JSON.stringify(after)}`);
  if (!after) return;
  h.expect(after.rolled > 0 && after.applied === after.rolled,
    "check 2: with the feat held the radiant damage ignores the foe's Resistance");

  // Another type is not concerned: a fire cantrip that hits is still halved.
  const fire = await landed(boltId, boltActivity, "hit");
  h.log(`fire, with the feat: ${JSON.stringify(fire)}`);
  if (!fire) return;
  h.expect(fire.rolled > 0 && fire.applied === Math.floor(fire.rolled / 2),
    "check 3: with the feat held fire damage is still halved by the foe's Resistance");
});
