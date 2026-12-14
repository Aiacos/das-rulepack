// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import(
  "./wow-monster-prince-tortheldrin-trait-fel-metamorphosis.json", { with: { type: "json" } })).default;
// The monster is placed from its compendium actor (a full uuid: a bare 16-character id would be looked up in the Monster
// Manual); the trait is its own embedded item (...Actor.wowPrinceTorthmG.Item.MlxCbFdmq2NYnElm), read on the placed actor.
const CREATURE = "Compendium.dnd-world-warcraft.actors.Actor.wowPrinceTorthmG";
const ITEM = "MlxCbFdmq2NYnElm";
const EFFECT = "TiXcs0qXSTpBQNoM";
const OTHER = "mmBanditCaptain0";
// Under his maximum (hit points set above it are cut at the next damage); the hit is far more than this, far less than his
// maximum past 0 (the engine's "killed outright" line), and force, which nothing of his reduces to below this.
const HP = 20;
const HIT = 60;

// covers: a lethal hit leaves the prince at 1 HP, alive, under a Fel Form copy (Large, Fiend), the trait's use spent; a second
// lethal hit, with no use left, drops him to 0.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const cast = await h.cast({ prince: CREATURE }, { near: "Lanceur", disposition: -1 });
  const prince = cast?.prince ?? null;
  const other = prince ? await h.target(OTHER) : null;
  if (!prince || !other) { h.expect(false, "the creatures could not be placed"); return; }
  await h.pause(1000);
  // A combat with the other creature first: a monster at 0 HP in combat is marked dead by the usual rules.
  await h.combat(other, prince);
  await h.pause(800);

  const actor = h.actorOf(prince);
  const item = `${actor}?.items.get(${JSON.stringify(ITEM)})`;
  const state = () => h.script(`const a = ${actor}; const i = a?.items.get(${JSON.stringify(ITEM)});
    return { hp: a?.system.attributes.hp.value ?? null, temp: a?.system.attributes.hp.temp ?? 0,
      size: a?.system.traits.size ?? null, type: a?.system.details.type?.value ?? null,
      spent: Number(i?.system.uses?.spent) || 0, form: i?.effects.get(${JSON.stringify(EFFECT)})?.name ?? null };`);
  // The trait's use is put back after the run.
  ctx.restore(() => h.script(`await ${item}?.update({ "system.uses.spent": 0 }); return true;`));
  await h.script(`await ${item}?.update({ "system.uses.spent": 0 });
    await ${actor}?.update({ "system.attributes.hp.temp": 0 }); return true;`);
  await h.setHp(prince, HP);
  await h.pause(800);
  const before = await state();
  h.log(`before: ${JSON.stringify(before)}`);
  const placed = await h.fresh(prince);
  const form = async () => (await placed()).filter((e) => e.name === before?.form);
  const hit = () => h.script(`await ${actor}.applyDamage([{ value: ${HIT}, type: "force" }]); return true;`);

  // First lethal hit: held at 1 HP instead of 0, not dead.
  await hit();
  await h.pause(2500);
  const after = await state();
  h.log(`after the first hit: ${JSON.stringify(after)}`);
  h.expect(after?.hp === 1, "check 1: a hit that would drop him to 0 leaves him at 1 HP");
  h.expect(!(await h.hasStatus(prince, "dead")), "check 2: he is not marked dead");

  // The item's Fel Form effect is placed on him, enabled: Large, a Fiend.
  const on = !!before?.form && (await h.until(async () => (await form()).length === 1, 12));
  h.expect(on, "check 3: an enabled copy of the trait's Fel Form effect is on him");
  const shaped = await state();
  h.log(`size ${before?.size} -> ${shaped?.size}, type ${before?.type} -> ${shaped?.type}`);
  h.expect(before?.size !== "lg" && shaped?.size === "lg" && shaped?.type === "fiend",
    "check 4: his size becomes Large and his type Fiend");
  h.expect(shaped?.spent === 1, "check 5: the trait's once-per-rest use is spent");

  // Second lethal hit, no use left: nothing holds him, he drops to 0.
  await h.setHp(prince, HP);
  await h.pause(800);
  await hit();
  await h.pause(2500);
  const last = await state();
  h.log(`after the second hit: ${JSON.stringify(last)}`);
  h.expect(last?.hp === 0, "check 6: with the use spent, the next lethal hit drops him to 0");
});
