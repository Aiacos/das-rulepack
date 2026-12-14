// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./wow-spell-freezing-trap.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.dnd-world-warcraft.spells.Item.wowsplFreeziTrap";
const CAST = "BY85qy399dVl0FqR";
const DETONATE = "qjNZXNuEYVm0x6nP";
const FOE = "mmBanditCaptain0";

// covers: the cast starts concentration; Detonate on a foe that fails its save leaves it Restrained and ends the concentration;
// the foe then losing hit points removes the Restrained.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const caster = await h.caster();
  const foe = await h.target(FOE);
  if (!caster || !foe) { h.expect(false, "the creatures could not be placed"); return; }
  const itemId = await h.give(caster, ITEM, { spell: true });
  await h.pause(1000);
  const isConcentration = (e) => (e.statuses ?? []).includes("concentrating") || /concentr/i.test(e.name ?? "");
  const restrainedIn = (effects) => effects.some((e) => (e.statuses ?? []).includes("restrained"));

  // The trap is laid (a utility with nothing to resolve: used, then read on the caster).
  const onCaster = await h.fresh(caster);
  const laid = await ctx.use({ tokenId: caster.id, itemId, activityId: CAST, targetTokenIds: [] });
  const concentrating = await h.until(async () => (await onCaster()).some(isConcentration), 16);
  h.log(`cast: ${laid?.used !== false ? "used" : "refused"}, concentrating ${concentrating}`);
  h.expect(concentrating, "check 1: laying the trap starts the caster's concentration on it");
  if (!concentrating) return;

  // Detonate on the foe until it fails the Constitution save.
  const onFoe = await h.fresh(foe);
  const blast = await h.useUntil("failedSave", { caster, itemId, activityId: DETONATE, targets: [foe] }, foe);
  if (!blast) return;
  const restrained = await h.until(async () => restrainedIn(await onFoe()), 16);
  const ended = await h.until(async () => !(await onCaster()).some(isConcentration), 16);
  h.log(`detonate: foe restrained ${restrained}, concentration ended ${ended}`);
  h.expect(restrained && ended, "check 2: Detonate leaves the foe Restrained and ends the caster's concentration on the trap");
  if (!restrained) return;

  // The foe takes 5 damage through dnd5e's own applyDamage: the engine answers the dnd5e.damageActor hook, not a bare write.
  // Fix (wow-fix lot 4): the Bandit Captain's maximum is below 90, so writing 90 was clamped by dnd5e and no hit point was lost
  // (no dnd5e.damageActor, so the trigger had nothing to answer). The loss is now taken from the hit points it really holds.
  const hpNow = Number(await h.hp(foe));
  await h.script(`await ${h.actorOf(foe)}.applyDamage([{ value: 5, type: "bludgeoning" }]); return true;`);
  const hpAfter = Number(await h.hp(foe));
  const freed = await h.until(async () => !restrainedIn(await onFoe()), 16);
  h.log(`after the foe lost hit points (${hpNow} -> ${hpAfter}): restrained ${!freed}`);
  h.expect(hpAfter < hpNow && freed, "check 3: losing hit points removes the trap's Restrained from the foe");
});
