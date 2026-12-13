// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import(
  "./rhw-monster-mordenheims-monster-bonus-violent-leap.json", { with: { type: "json" } })).default;
// The monster is placed from its compendium actor; the leap is its own embedded item (the id at the end of the item uuid
// Compendium.dnd-ravenloft-horrors-within.actors.Actor.rhwMordenheimsMo.Item.18iT0VWz1L1t5frJ).
const CREATURE = ["Compendium.dnd-ravenloft-horrors-within.actors.Actor.rhwMordenheimsMo", "rhwMordenheimsMo"];
const ITEM = "18iT0VWz1L1t5frJ";
const ACTIVITY = "psGtgMiQRb04VSAx";
const FOE = "mmBanditCaptain0";
const COST = 10;

// covers: on the monster's turn, the leap's use is paid with 10 feet of the turn's movement (budget `stood`, spent movement).
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const cast = await h.cast({ monster: CREATURE }, { near: "Lanceur", disposition: -1 });
  const monster = cast?.monster ?? null;
  const other = monster ? await h.cast({ foe: FOE }, { near: "Cible", disposition: 1 }) : null;
  const foe = other?.foe ?? null;
  if (!monster || !foe) { h.expect(false, "the creatures could not be placed"); return; }
  await h.setHp(foe, 100);
  await h.pause(1000);
  if (!(await h.combat(monster, foe))) return;
  await h.pause(800);

  const budget = () => ctx.engine("budget", { tokenId: monster.id });
  const moved = async () => (await ctx.engine("movement", { tokenId: monster.id }))?.combat ?? null;
  const b0 = await budget();
  const m0 = await moved();
  const stood0 = Number(b0?.stood) || 0;
  h.log(`before the leap: budget ${JSON.stringify(b0)?.slice(0, 300)} — movement ${JSON.stringify(m0)}`);

  // The save activity on the captain (40 feet of range, the captain stands 20 feet away): settled like any use.
  await h.use({ caster: monster, itemId: ITEM, activityId: ACTIVITY, targets: [foe], consume: false });
  let b1 = null;
  await h.until(async () => ((Number((b1 = await budget())?.stood) || 0) > stood0), 16);
  const m1 = await moved();
  h.log(`after the leap: budget ${JSON.stringify(b1)?.slice(0, 300)} — movement ${JSON.stringify(m1)}`);

  h.expect(((Number(b1?.stood) || 0) - stood0) === COST && m1?.units === "ft",
    "check 1: the turn's budget records 10 feet of movement paid for the leap");
  h.expect(Number.isFinite(m0?.spent) && Number.isFinite(m1?.spent) && (m1.spent - m0.spent) === COST,
    "check 2: the movement spent this turn grows by exactly 10 feet");
});
