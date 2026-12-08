// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./tce-feature-fighter-psi-warrior-15-bulwark-of-force.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.dnd-tashas-cauldron.tcoe-character-options.Item.tcoepsiBulwarkOf";
const ACTIVITY = "njh6PiuGpf9VWNeR";

// covers: the item's half cover lands on the chosen creature; that creature becoming Incapacitated leaves it, the giver
// becoming Incapacitated removes it.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const caster = await h.caster();
  const target = await h.target("mmBanditCaptain0");
  if (!caster || !target) { h.expect(false, "the creatures could not be placed"); return; }
  const itemId = await h.give(caster, ITEM);
  await h.pause(800);
  // The effect the use places is read among the effects new on the target, by the item's own status.
  const placed = await h.fresh(target);
  const covered = async () => (await placed()).some((e) => (e.statuses ?? []).includes("coverHalf"));
  // A utility activity with nothing to resolve: used, then read on the actors.
  await ctx.use({ tokenId: caster.id, itemId, activityId: ACTIVITY, targetTokenIds: [target.id], consume: false });
  h.expect(await h.until(covered, 16), "check 1: the item's half cover effect is on the chosen creature after the use");

  // The shielded creature itself Incapacitated: the rule names the giver only, so the cover stays.
  await ctx.call("set-status", { tokenId: target.id, statusId: "incapacitated", active: true });
  ctx.restore(() => ctx.call("set-status", { tokenId: target.id, statusId: "incapacitated", active: false }).catch(() => {}));
  await h.pause(3000);
  const kept = await covered();
  await ctx.call("set-status", { tokenId: target.id, statusId: "incapacitated", active: false });
  await h.pause(1000);
  h.expect(kept, "check 2: the cover stays when the shielded creature, not its giver, is Incapacitated");

  // The giver becomes Incapacitated: the rule ends the cover it gave.
  await ctx.call("set-status", { tokenId: caster.id, statusId: "incapacitated", active: true });
  ctx.restore(() => ctx.call("set-status", { tokenId: caster.id, statusId: "incapacitated", active: false }).catch(() => {}));
  const gone = await h.until(async () => !(await covered()), 16);
  h.expect(gone, "check 3: the cover is gone once its giver is Incapacitated");
});
