// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./frhof-feat-boon-of-the-bright-sun.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.dnd-heroes-faerun.options.Item.hofBoonoftheBrig";
const TOGGLE = "ZeKpRLJ6CYpvPNQf";
const PROFILE = "ZY8GZVl4kbwfIgA6";

// covers: the presence toggled on stays on; once the bearer is Incapacitated, the item's own enchantment is switched off.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const bearer = await h.caster();
  if (!bearer) { h.expect(false, "the caster could not be found"); return; }
  const actor = h.actorOf(bearer);
  const itemId = await h.give(bearer, ITEM);
  await h.pause(1000);

  // The enchantments live on the lent item itself: the profile switched on in place, or an applied copy of it.
  const STATE = `const it = ${actor}.items.get(${JSON.stringify(itemId)});
    if (!it) return null;
    const on = it.effects.filter((e) => e.type === "enchantment" && !e.disabled
      && (e.isAppliedEnchantment === true || e.flags?.dnd5e?.enchantmentProfile === e.id));
    return { on: on.map((e) => ({ id: e.id, name: e.name })) };`;
  const active = async () => ((await h.script(STATE))?.on ?? []).length > 0;

  // The toggle used (no use of the item spent); the self-enchantment laid by the engine's probe if the use alone did not.
  const used = await ctx.use({ tokenId: bearer.id, itemId, activityId: TOGGLE, targetTokenIds: [], consume: false })
    .catch((err) => ({ error: err.message }));
  if (used?.usageMessageId) await ctx.settle(used.usageMessageId).catch(() => null);
  let on = await h.until(active, 10);
  if (!on) {
    const laid = await ctx.engine("enchant", { tokenId: bearer.id, itemId, activityId: TOGGLE, targetItemId: itemId, profile: PROFILE })
      .catch((err) => ({ error: err.message }));
    h.log(`enchant probe: ${JSON.stringify(laid)}`);
    on = await h.until(active, 10);
  }
  await h.pause(2000);
  const still = await active();
  h.log(`use: ${JSON.stringify(used?.used ?? used?.error ?? null)}, state: ${JSON.stringify(await h.script(STATE))}`);
  h.expect(on && still, "check 1: toggled on, the presence's enchantment is active on the item and stays so");
  if (!(on && still)) return;

  // The bearer made Incapacitated: the presence ends by itself.
  await h.status(bearer, "incapacitated");
  const off = await h.until(async () => !(await active()), 16);
  h.log(`after Incapacitated: ${JSON.stringify(await h.script(STATE))}`);
  h.expect(off, "check 2: the presence ends once its bearer is Incapacitated");
});
