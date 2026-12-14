// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./wow-species-tauren-highmountain-tauren.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.dnd-world-warcraft.origins.Item.wowsptHighmouTau";
const MOVE = "P4phBA7a93gt7XKG";
// A Medium creature, cast hostile beside the caster (the activity's range is the caster itself).
const TARGET = "mmBanditCaptain0";

// covers: in combat, on the caster's turn, the trait's save is forced to fail on one Medium creature: it takes the caster's
// Proficiency Bonus plus Strength modifier in bludgeoning damage and falls Prone, and the caster's turn is freed from
// Opportunity Attacks. Without the rule the item deals no damage, places no Prone and frees nothing.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const caster = await h.caster();
  const target = caster ? await h.target(TARGET, "Lanceur") : null;
  if (!caster || !target) { h.expect(false, "the creatures could not be placed"); return; }
  const itemId = await h.give(caster, ITEM);
  await h.pause(1500);
  const actor = h.actorOf(caster);
  const parts = await h.script(`return ${actor}.items.get(${JSON.stringify(itemId)})?.system.activities
    .get(${JSON.stringify(MOVE)})?.damage?.parts?.map((p) => ({ bonus: p.bonus, types: [...(p.types ?? [])] })) ?? null;`);
  const expected = await h.script(`const a = ${actor}; return (Number(a?.system.attributes.prof) || 0)
    + (Number(a?.system.abilities.str.mod) || 0);`);
  h.log(`trait ${itemId} lent; its damage parts ${JSON.stringify(parts)}; expected damage ${expected}`);

  if (!(await h.combat(caster, target))) return;
  const budget = () => ctx.engine("budget", { tokenId: caster.id }).catch(() => null);
  const freeBefore = (await budget())?.disengaged;
  // Fix (wow-fix lot 4): the Bandit Captain's maximum is below 100, so dnd5e clamps the write; the damage is measured from the hit
  // points actually held before the use, not from the number written.
  await h.setHp(target, 30);
  await h.pause(500);
  const hpBefore = Number(await h.hp(target));
  const fresh = await h.fresh(target);

  // The target's save forced to a natural 1: one use, nothing left to chance.
  await ctx.engine("rigD20", { face: 1, count: 1 });
  const done = await h.use({ caster, itemId, activityId: MOVE, targets: [target] });
  const outcome = done.outcome(target);
  h.log(`outcome on the target: ${outcome}`);
  h.expect(outcome === "failedSave", "check 1: the forced natural 1 is a failed Strength save");

  await h.pause(1500);
  const hp = await h.hp(target);
  h.log(`target hit points ${hpBefore} -> ${hp} (expected ${hpBefore - Number(expected)})`);
  h.expect(Number(expected) > 0 && hpBefore > Number(expected) && hp === hpBefore - Number(expected),
    "check 2: the failed save deals Proficiency Bonus plus Strength modifier");

  const prone = await h.hasStatus(target, "prone");
  h.log(`target prone: ${prone}; new effects ${JSON.stringify((await fresh()).map((e) => e.statuses ?? []))}`);
  h.expect(prone, "check 3: the failed save leaves the target Prone");

  let freeAfter = (await budget())?.disengaged;
  for (let k = 0; k < 6 && freeAfter !== true; k++) { await h.pause(500); freeAfter = (await budget())?.disengaged; }
  h.log(`caster's turn freed from Opportunity Attacks: ${freeBefore} -> ${freeAfter}`);
  h.expect(freeBefore !== true && freeAfter === true,
    "check 4: the use frees the caster's turn from Opportunity Attacks");
});
