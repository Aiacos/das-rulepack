// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import(
  "./xmm-monster-revenant-bonus-vow-of-revenge.json", { with: { type: "json" } })).default;
// The monster is placed from its compendium actor (Compendium.dnd-monster-manual.actors.Actor.mmRevenant000000); the vow is its
// own embedded item, the id at the end of the item uuid (...Item.LuIttybjU4f7tGCs).
const CREATURE = "mmRevenant000000";
const ITEM = "LuIttybjU4f7tGCs";
const CURSE = "NBJRR41fIGp8FYJh";
const FIRST = "mmKnight00000000";
const SECOND = "mmOgre0000000000";

// covers: the vow used on a first foe curses it; used again on a second foe, the second is cursed and the first one's curse ends.
// The activity is a utility one: it is used with ctx.use and its outcome read on the actors, not settled.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const cast = await h.cast({ creature: CREATURE }, { near: "Lanceur", disposition: -1 });
  const revenant = cast?.creature;
  const others = revenant ? await h.cast({ first: FIRST, second: SECOND }, { near: "Cible", disposition: 1 }) : null;
  const { first, second } = others ?? {};
  if (!revenant || !first || !second) { h.expect(false, "the creatures could not be placed"); return; }
  await h.pause(1000);
  const curses = async (token, placed) => (placed ? await placed() : await h.effects(token))
    .filter((e) => !e.disabled && (e.statuses ?? []).includes("cursed"));
  const vow = async (token) => {
    const used = await ctx.use({ tokenId: revenant.id, itemId: ITEM, activityId: CURSE, targetTokenIds: [token.id],
      consume: false });
    if (used?.used === false || !used?.usageMessageId) {
      throw new Error(`the use of activity ${CURSE} was refused (${used?.reason ?? used?.error ?? "no usage message"})`);
    }
  };

  // First use: the first foe is cursed.
  const onFirst = await h.fresh(first);
  await vow(first);
  const firstCursed = await h.until(async () => (await curses(first, onFirst)).length === 1);
  const firstIds = new Set((await curses(first, onFirst)).map((e) => e._id ?? e.id));
  h.log(`first foe cursed: ${firstCursed} (${firstIds.size})`);
  h.expect(firstCursed && firstIds.size === 1, "check 1: the vow curses the first creature it is used on");

  // Second use, on another creature: it is cursed, and the first creature's curse ends.
  const onSecond = await h.fresh(second);
  await vow(second);
  const secondCursed = await h.until(async () => (await curses(second, onSecond)).length === 1);
  const firstFreed = await h.until(async () => !(await h.effects(first)).some((e) => firstIds.has(e._id ?? e.id)), 16);
  h.log(`second foe cursed: ${secondCursed}; first foe's curse gone: ${firstFreed}`);
  h.expect(secondCursed && firstFreed,
    "check 2: used on a different creature, the vow curses it and the first creature's curse ends");
});
