// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import(
  "./fraif-monster-cultist-of-bane-trait-determined-survivor.json", { with: { type: "json" } })).default;
// The monster is placed from its actor; the trait is its own embedded item
// (Compendium.dnd-adventures-faerun.actors.Actor.aifCultistofBane.Item.aWOJR6VNvZoKnQiZ): nothing is lent.
const CULTIST = "Compendium.dnd-adventures-faerun.actors.Actor.aifCultistofBane";
const OTHER = "mmBanditCaptain0";
const HEAL = 10;

// covers: at its turn start, a Bloodied cultist regains 10 hit points; above half its hit points, a later turn start heals
// nothing. The item's data alone plays no heal at all.
export default handWritten(json, async (h) => {
  const cast = await h.cast({ creature: CULTIST }, { near: "Lanceur", disposition: -1 });
  const cultist = cast?.creature;
  const other = cultist ? await h.target(OTHER) : null;
  if (!cultist || !other) { h.expect(false, "the creatures could not be placed"); return; }
  await h.pause(1000);
  const max = Number(await h.script(`const hp = ${h.actorOf(cultist)}.system.attributes.hp; return hp.effectiveMax ?? hp.max;`)) || 0;
  const half = Math.floor(max / 2);
  const low = Math.max(1, half - 2 * HEAL);
  const healthy = Math.min(max - 1, half + 5);
  h.log(`cultist hit points: max ${max}, bloodied at ${half} or fewer; low ${low}, healthy ${healthy}`);
  // A combat with the other creature first: the cultist's turn start comes with the next turn.
  if (!(await h.combat(other, cultist))) return;
  await h.pause(800);

  // Bloodied, during the other creature's turn; then the cultist's turn starts.
  await h.setHp(cultist, low);
  await h.pause(800);
  if (!(await h.nextTurn())) return;
  await h.until(async () => (await h.hp(cultist)) !== low, 16);
  await h.pause(1500);
  const healed = await h.hp(cultist);
  h.log(`bloodied turn start: ${low} -> ${healed}`);
  h.expect(healed === low + HEAL, `check 1: Bloodied at its turn start, the cultist regains ${HEAL} hit points (${low} -> ${healed})`);

  // Above half its hit points, through the other creature's turn to the cultist's next turn start.
  await h.setHp(cultist, healthy);
  await h.pause(800);
  if (!(await h.nextTurn())) return;
  if (!(await h.nextTurn())) return;
  await h.pause(4000);
  const kept = await h.hp(cultist);
  h.log(`healthy turn start: ${healthy} -> ${kept}`);
  h.expect(healthy > half && kept === healthy, `check 2: not Bloodied, its turn start heals nothing (${healthy} -> ${kept})`);
});
