// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import(
  "./rhw-monster-inquisitor-of-the-sword-trait-metabolic-control.json", { with: { type: "json" } })).default;
// The monster is placed from its actor (Compendium.dnd-ravenloft-horrors-within.actors.Actor.rhwSwordInquisit); the trait is its
// own embedded item (Compendium.dnd-ravenloft-horrors-within.actors.Actor.rhwSwordInquisit.Item.RanU7yDrlCTfn6Go).
const CREATURE = "Compendium.dnd-ravenloft-horrors-within.actors.Actor.rhwSwordInquisit";
const OTHER = "mmBanditCaptain0";
const LOW = 20;
const HEAL = 10;

// covers: at the start of the inquisitor's turn, wounded and carrying two conditions, it regains 10 hit points and sheds one of
// the two (the first in the rule's order), the other staying. The item's data alone heals nobody and ends nothing.
export default handWritten(json, async (h) => {
  const cast = await h.cast({ creature: CREATURE }, { near: "Lanceur", disposition: -1 });
  const inquisitor = cast?.creature;
  const other = inquisitor ? await h.target(OTHER) : null;
  if (!inquisitor || !other) { h.expect(false, "the creatures could not be placed"); return; }
  await h.pause(1000);
  // A combat with the other creature first: the inquisitor's turn start comes with the next turn.
  if (!(await h.combat(other, inquisitor))) return;
  await h.pause(800);

  // Wounded, Restrained and Poisoned, during the other creature's turn.
  await h.setHp(inquisitor, LOW);
  await h.status(inquisitor, "restrained");
  await h.status(inquisitor, "poisoned");
  await h.pause(800);
  const had = { restrained: await h.hasStatus(inquisitor, "restrained"), poisoned: await h.hasStatus(inquisitor, "poisoned") };
  h.log(`before: hp ${await h.hp(inquisitor)}, ${JSON.stringify(had)}`);

  // The inquisitor's turn starts.
  if (!(await h.nextTurn())) return;
  await h.until(async () => (await h.hp(inquisitor)) !== LOW, 16);
  await h.pause(1500);
  const hp = await h.hp(inquisitor);
  const now = { restrained: await h.hasStatus(inquisitor, "restrained"), poisoned: await h.hasStatus(inquisitor, "poisoned") };
  h.log(`after the turn start: hp ${hp}, ${JSON.stringify(now)}`);
  h.expect(hp === LOW + HEAL, `check 1: the inquisitor regains ${HEAL} hit points at the start of its turn (${LOW} -> ${hp})`);
  h.expect(had.restrained && !now.restrained, "check 2: one condition it carried (Restrained) is gone");
  h.expect(had.poisoned && now.poisoned, "check 3: only one condition ends: Poisoned is still there");
});
