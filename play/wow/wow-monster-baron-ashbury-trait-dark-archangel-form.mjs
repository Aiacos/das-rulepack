// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./wow-monster-baron-ashbury-trait-dark-archangel-form.json", { with: { type: "json" } })).default;
// The monster is placed from its compendium actor; the trait is its own embedded item (the id at the end of the item uuid).
const ACTOR = "Compendium.dnd-world-warcraft.actors.Actor.wowBaronAshburhC";
const ITEM = "QpSYmN7FV9oID94K";
// The figure the book gives for the reset, which the rule reaches through the sheet's hit point maximum.
const RESET = 82;

// covers: a drop to 0 makes the engine ask; yes spends the use and the baron stands at his full 82; a second drop asks nothing.
export default handWritten(json, async (h) => {
  const cast = await h.cast({ Ashbury: ACTOR }, { near: "Lanceur", disposition: -1 });
  const baron = cast?.Ashbury;
  if (!baron) { h.expect(false, "the creature could not be placed"); return; }
  await h.pause(1000);
  const actor = h.actorOf(baron);
  const spent = () => h.script(`return ${actor}?.items.get(${JSON.stringify(ITEM)})?.system.uses.spent ?? null;`);
  // Fix (wow-fix lot 4): the placed token's maximum was 88, not the stat block's 82 (11d8 + 33: inferred rolled on placement), so
  // "82 and his full maximum" could not both hold. The stat block's maximum is written on the placed token for the run (put back
  // after), so the check still asks for the book's figure and for the full maximum.
  const maxWas = Number(await h.script(`return ${actor}?.system.attributes.hp.max ?? null;`));
  if (maxWas !== RESET) {
    h.ctx.restore(() => h.script(`await ${actor}?.update({ "system.attributes.hp.max": ${maxWas} }); return true;`).catch(() => {}));
    await h.script(`await ${actor}?.update({ "system.attributes.hp.max": ${RESET}, "system.attributes.hp.value": ${RESET} }); return true;`);
    await h.pause(800);
  }
  const top = Number(await h.script(`return ${actor}?.system.attributes.hp.max ?? null;`));
  h.log(`maximum ${top} (placed with ${maxWas}), uses spent before ${await spent()}`);
  if (top !== RESET) { h.expect(false, `the stat block's maximum ${RESET} could not be set on the placed token`); return; }

  // A drop to 0 through the actor's own update, as damage at the table makes it (the engine's drop-to-0 moment reads it).
  await h.hpThroughActor(baron, 0);
  h.expect(await h.answer(0, 30), "check 1: at 0 Hit Points the engine asks whether the trait is used");

  let hp = 0;
  for (let k = 0; k < 24 && !(hp > 0); k++) { await h.pause(500); hp = await h.hp(baron); }
  await h.pause(3000);
  hp = await h.hp(baron);
  const statuses = await h.script(`return [...(${actor}?.statuses ?? [])].sort().join(",");`);
  h.log(`hit points after the trait ${hp}, uses spent ${await spent()}, statuses: ${statuses}`);
  h.expect(hp === RESET && hp === top && (await spent()) === 1 && !/\bdead\b/.test(String(statuses)),
    "check 2: the use is spent and the baron stands again at 82, his full maximum, not dead");

  // Second drop: the use is gone, nothing is asked and he stays down.
  await h.hpThroughActor(baron, 0);
  const again = await h.answer(0, 12);
  h.expect(!again && (await h.hp(baron)) === 0, "check 3: with the use spent, a second drop asks nothing and he stays at 0");
});
