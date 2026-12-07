// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./xge-feature-monk-kensei-11-sharpen-the-blade.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.world.ddb-base-world-ddb-classes.Item.vsvkfWZnc5nNtUke";
const ACTIVITY = "enchantShTBclass";
const PLUS_ONE = "G8eNFEeU8I36z5Mm";
const PLUS_TWO = "vE4Rujcno16aX1aw";
const BOW = "Compendium.dnd-players-handbook.equipment.Item.phbwepLongbow000";
const CLUB = "Compendium.dnd5e.equipment24.Item.phbwepClub000000";

// covers: the feature lays +1 on a longbow; used again, the longbow's enchantment ends before the +2 is laid on a club,
// which then carries it alone.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const monk = await h.caster();
  if (!monk) { h.expect(false, "the caster could not be found"); return; }
  const actor = h.actorOf(monk);
  const itemId = await h.give(monk, ITEM);
  const bowId = await h.give(monk, BOW);
  const clubId = await h.give(monk, CLUB);
  await h.pause(1000);

  // The enchantments a weapon of the monk carries (applied, enabled), and its magical bonus.
  const state = (weaponId) => h.script(`const w = ${actor}.items.get(${JSON.stringify(weaponId)});
    if (!w) return null;
    const on = w.effects.filter((e) => e.type === "enchantment" && !e.disabled && e.isAppliedEnchantment === true);
    return { bonus: w.system.magicalBonus ?? null, enchantments: on.map((e) => ({ id: e.id, name: e.name })) };`);
  const carries = async (weaponId) => ((await state(weaponId))?.enchantments ?? []).length > 0;

  // One use of the feature (a usage card: what the rule reads), then its enchantment laid on a weapon as dnd5e lays it from
  // the card (the engine's "enchant" probe; the connector's use does not lay it by itself).
  const useFeature = async () => {
    const used = await ctx.use({ tokenId: monk.id, itemId, activityId: ACTIVITY, targetTokenIds: [], consume: false });
    if (used?.used === false || !used?.usageMessageId) {
      throw new Error(`the use of activity ${ACTIVITY} was refused (${used?.reason ?? used?.error ?? "no usage message"})`);
    }
    await h.pause(1500);
    return used;
  };
  const lay = async (weaponId, profile) => {
    const r = await ctx.engine("enchant", { tokenId: monk.id, itemId, activityId: ACTIVITY, targetItemId: weaponId, profile })
      .catch((err) => ({ error: err.message }));
    h.log(`enchant ${weaponId} with ${profile}: ${JSON.stringify(r)}`);
    await h.pause(1000);
    return r;
  };

  await useFeature();
  await lay(bowId, PLUS_ONE);
  const bowFirst = await state(bowId);
  h.log(`longbow after the first use: ${JSON.stringify(bowFirst)}`);
  h.expect((bowFirst?.enchantments ?? []).length > 0 && Number(bowFirst?.bonus) === 1,
    "check 1: the first use lays the +1 enchantment on the longbow");

  // The feature used again: the longbow's enchantment ends (before anything new is laid).
  await useFeature();
  const ended = await h.until(async () => !(await carries(bowId)), 12);
  h.log(`longbow after the second use: ${JSON.stringify(await state(bowId))}`);
  h.expect(ended, "check 2: using the feature again ends the enchantment its first use laid on the longbow");

  await lay(clubId, PLUS_TWO);
  const club = await state(clubId);
  h.log(`club after the second use: ${JSON.stringify(club)}`);
  h.expect((club?.enchantments ?? []).length > 0 && Number(club?.bonus) === 2 && !(await carries(bowId)),
    "check 3: the club carries the +2 enchantment and the longbow none");
});
