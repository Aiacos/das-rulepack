// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./frhof-feature-wizard-bladesinger-3-bladesong.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.dnd-heroes-faerun.options.Item.hofBldBladesong0";
const INVOKE = "ZRx69wF5iJCuT7TG";
const EFFECT = "gN3MtriIRf3KApfA";

// covers: invoked, the song's effect is on the wizard; light armor put on ends it; invoked again, Incapacitated ends it.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const bearer = await h.caster();
  const actor = h.actorOf(bearer);
  const itemId = await h.give(bearer, ITEM);
  await h.pause(800);
  // The name of the item's own effect, read from the lent item: the copy the activity places carries it.
  const name = await h.script(`return ${actor}.items.get(${JSON.stringify(itemId)})?.effects.get(${JSON.stringify(EFFECT)})?.name ?? null;`);
  const placed = await h.fresh(bearer);
  const song = async () => (await placed()).filter((e) => e.name === name
    || String(e?.origin ?? "").includes(`Item.${itemId}`));
  // Each use of the activity, without spending a use of the item (the runner settles it).
  const invoke = async () => {
    const used = await ctx.use({ tokenId: bearer.id, itemId, activityId: INVOKE, targetTokenIds: [], consume: false });
    if (used?.usageMessageId) await ctx.settle(used.usageMessageId).catch(() => null);
    return used?.used !== false && !!used?.usageMessageId;
  };

  const first = await invoke();
  const on = await h.until(async () => (await song()).length === 1, 16);
  h.log(`effect name: ${name}, first use: ${first}, song effects: ${(await song()).length}`);
  h.expect(!!name && first && on, "check 1: the invoked song places its effect on the wizard");

  // Light armor made for the run, not worn, then put on (removed at the end).
  const armor = await h.script(`const [it] = await ${actor}.createEmbeddedDocuments("Item", [{ name: "Test Armor (bladesong)",
    type: "equipment", system: { type: { value: "light" }, armor: { value: 11 }, equipped: false } }]); return it.id;`);
  if (!armor) { h.expect(false, "the test armor could not be made"); return; }
  ctx.restore(() => h.script(`await ${actor}.items.get(${JSON.stringify(armor)})?.delete(); return true;`).catch(() => {}));
  await h.pause(800);
  await h.script(`await ${actor}.items.get(${JSON.stringify(armor)})?.update({ "system.equipped": true }); return true;`);
  const offByArmor = await h.until(async () => (await song()).length === 0, 16);
  h.expect(on && offByArmor, "check 2: putting on light armor ends the song");

  // The armor taken off again, the song invoked once more, then the wizard made Incapacitated.
  await h.script(`await ${actor}.items.get(${JSON.stringify(armor)})?.update({ "system.equipped": false }); return true;`);
  await h.pause(800);
  const second = await invoke();
  const again = await h.until(async () => (await song()).length === 1, 16);
  if (!(second && again)) { h.expect(false, "check 3: the song could not be invoked a second time"); return; }
  await h.status(bearer, "incapacitated");
  const offByStatus = await h.until(async () => (await song()).length === 0, 16);
  h.expect(offByStatus, "check 3: the song ends once the wizard is Incapacitated");
});
