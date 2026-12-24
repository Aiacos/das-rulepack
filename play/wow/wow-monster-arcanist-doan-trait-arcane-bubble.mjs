// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./wow-monster-arcanist-doan-trait-arcane-bubble.json", { with: { type: "json" } })).default;
// The monster is placed from its compendium actor; the trait is its own embedded item (the id at the end of the item uuid).
const ACTOR = "Compendium.dnd-world-warcraft.actors.Actor.wowArcanistDoa7u";
const ITEM = "bECWUZZ1orj4JE6O";
// The book's figure for the reset is 165, the statblock's maximum; a placed token may roll another maximum, and the rule
// reaches the sheet's own, so the check reads that.

// covers: damage drops the mage to 0; the engine asks, yes spends the use, he stands at his full 165 with both effects; a second drop asks nothing.
export default handWritten(json, async (h) => {
  const cast = await h.cast({ Doan: ACTOR }, { near: "Lanceur", disposition: -1 });
  const doan = cast?.Doan;
  if (!doan) { h.expect(false, "the creature could not be placed"); return; }
  await h.pause(1000);
  const actor = h.actorOf(doan);
  const spent = () => h.script(`return ${actor}?.items.get(${JSON.stringify(ITEM)})?.system.uses.spent ?? null;`);
  const top = Number(await h.script(`return ${actor}?.system.attributes.hp.max ?? null;`));
  const names = (await h.script(`const item = ${actor}?.items.get(${JSON.stringify(ITEM)});
    return item ? item.effects.map((e) => e.name) : null;`)) ?? [];
  const legres = () => h.script(`const r = ${actor}?.system.resources?.legres; return r ? { value: r.value, max: r.max, spent: r.spent ?? null } : null;`);
  h.log(`maximum ${top}, trait effects: ${names.join(" / ")}, legendary resistance before: ${JSON.stringify(await legres())}`);

  // A drop to 0 through the actor's own update, as damage at the table makes it (the engine's drop-to-0 moment reads it).
  const placed = await h.fresh(doan);
  await h.hpThroughActor(doan, 0);
  h.expect(await h.answer(0, 30), "check 1: at 0 Hit Points the engine asks whether the trait is used");

  let hp = 0;
  for (let k = 0; k < 24 && !(hp > 0); k++) { await h.pause(500); hp = await h.hp(doan); }
  await h.pause(3000);
  hp = await h.hp(doan);
  const statuses = await h.script(`return [...(${actor}?.statuses ?? [])].sort().join(",");`);
  h.log(`hit points after the trait ${hp}, uses spent ${await spent()}, statuses: ${statuses}, legendary resistance after: ${JSON.stringify(await legres())}`);
  h.expect(hp === top && (await spent()) === 1 && !/\bdead\b/.test(String(statuses)),
    "check 2: the use is spent and the mage stands again at his full maximum, not dead");

  const fresh = (await placed()).map((e) => e.name);
  h.log(`effects placed on him: ${fresh.join(" / ")}`);
  h.expect(names.length === 2 && names.every((n) => fresh.includes(n)),
    "check 3: the trait's immunity and one-hour tracker effects are on the mage");

  // Second drop (written through the actor: the immunity just placed would stop real damage): the use is gone, nothing is
  // asked and he stays down.
  await h.hpThroughActor(doan, 0);
  const again = await h.answer(0, 12);
  h.expect(!again && (await h.hp(doan)) === 0, "check 4: with the use spent, a second drop asks nothing and he stays at 0");
});
