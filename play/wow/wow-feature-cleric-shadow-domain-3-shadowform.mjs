// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./wow-feature-cleric-shadow-domain-3-shadowform.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.dnd-world-warcraft.classes.Item.wowclcShadowform";
const TAKE_FORM = "MrAY43TiyDzODsk5";
const PROFILE = "Gemt5d1rTz1gQvG7";

// covers: the form's enchantment (a profile of the feature itself) is on after the use, and off once the cleric is Incapacitated.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const cleric = await h.caster();
  const actor = h.actorOf(cleric);
  const itemId = await h.give(cleric, ITEM);
  await h.pause(800);
  // The engine switches the feature's own profile on in place and marks it (the profile id, under the system's flags); it
  // switches it off by storing it disabled and taking the mark away. The STORED state is read: the prepared `disabled` of
  // a profile of the item stays false either way.
  const formOn = async () => h.script(`const e = ${actor}?.items.get(${JSON.stringify(itemId)})?.effects.get(${JSON.stringify(PROFILE)});
    return e ? (!e._source.disabled && !!e.flags?.dnd5e?.enchantmentProfile) : null;`);
  const before = await formOn();
  // The enchant activity targets the feature itself. dnd5e's window names the profile; without the window the use names it
  // itself (ctx.use cannot), and Channel Divinity is not paid.
  await h.script(`const act = ${actor}.items.get(${JSON.stringify(itemId)}).system.activities.get(${JSON.stringify(TAKE_FORM)});
    await act.use({ consume: false, enchantmentProfile: ${JSON.stringify(PROFILE)}, "dnd5e-combat": { confirmed: true } }, { configure: false });
    return true;`);
  const on = await h.until(async () => (await formOn()) === true, 16);
  h.log(`profile before the use: ${before}, after: ${await formOn()}`);
  h.expect(before === false && on, "check 1: taking on the form switches the feature's enchantment on");

  // The cleric made Incapacitated: the rule switches the form off (without it, the profile stays on for its minute).
  await h.status(cleric, "incapacitated");
  const off = await h.until(async () => (await formOn()) === false, 16);
  h.log(`profile after Incapacitated: ${await formOn()}`);
  h.expect(on && off, "check 2: the form ends once the cleric is Incapacitated");
});
