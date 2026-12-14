// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./wow-feature-monk-warrior-of-mystic-brews-3-drunken-technique.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.dnd-world-warcraft.classes.Item.wowmnkDrunkeTech";
const SWAY = "QcKrOvOHp2tHYsp7";
const EFFECT = "pUNElObXZsCxFNdS";
const FOE = "mmBanditCaptain0";

// covers: used on the monk's turn, the speed effect is on the monk; one turn on, it has ended.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const monk = await h.caster();
  const foe = await h.target(FOE);
  if (!monk || !foe) { h.expect(false, "the creatures could not be placed"); return; }
  const actor = h.actorOf(monk);
  const itemId = await h.give(monk, ITEM);
  await h.pause(800);
  const name = await h.script(`return ${actor}.items.get(${JSON.stringify(itemId)})?.effects.get(${JSON.stringify(EFFECT)})?.name ?? null;`);
  // The combat first: the engine notes the turn an effect is placed in only while a combat runs (the monk acts first).
  if (!(await h.combat(monk, foe))) return;
  await h.pause(800);
  const placed = await h.fresh(monk);
  const sway = async () => (await placed()).filter((e) => e.name === name || String(e?.origin ?? "").includes(`Item.${itemId}`));
  // A utility activity with nothing to resolve: used through ctx.use, its result read on the monk.
  const used = await ctx.use({ tokenId: monk.id, itemId, activityId: SWAY, targetTokenIds: [], consume: false });
  if (used?.usageMessageId) await ctx.settle(used.usageMessageId).catch(() => null);
  const on = await h.until(async () => (await sway()).length === 1, 16);
  h.log(`effect name: ${name}, effects of the technique on the monk: ${(await sway()).length}`);
  h.expect(!!name && on, "check 1: the technique places its speed effect on the monk");

  // The monk's turn ends: the rule removes the effect (the item's effect alone has no duration that would end it).
  await h.nextTurn();
  const off = await h.until(async () => (await sway()).length === 0, 16);
  h.expect(on && off, "check 2: the speed effect is gone once the turn it was placed in ends");
});
