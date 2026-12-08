// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./tce-feature-wizard-bladesinging-2-bladesong.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.dnd-tashas-cauldron.tcoe-character-options.Item.tcoeblaBladesong";
const INVOKE = "vwSuAkCkrrXnTIim";
const EFFECT = "Fw1uZD1bAT2jtg0r";

// covers: invoked, the song's effect is on the wizard; light armor leaves it; heavy armor ends it; invoked again,
// Incapacitated ends it.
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
  // A piece of armor made for the run, not worn (removed at the end).
  const makeArmor = async (weight, ac) => {
    const id = await h.script(`const [it] = await ${actor}.createEmbeddedDocuments("Item", [{ name: "Test Armor (bladesong ${weight})",
      type: "equipment", system: { type: { value: "${weight}" }, armor: { value: ${ac} }, equipped: false } }]); return it.id;`);
    if (id) ctx.restore(() => h.script(`await ${actor}.items.get(${JSON.stringify(id)})?.delete(); return true;`).catch(() => {}));
    return id;
  };
  const wear = (id, on) => h.script(`await ${actor}.items.get(${JSON.stringify(id)})?.update({ "system.equipped": ${on} }); return true;`);

  const first = await invoke();
  const on = await h.until(async () => (await song()).length === 1, 16);
  h.log(`effect name: ${name}, first use: ${first}, song effects: ${(await song()).length}`);
  h.expect(!!name && first && on, "check 1: the invoked song places its effect on the wizard");

  const light = await makeArmor("light", 11);
  const heavy = await makeArmor("heavy", 16);
  if (!light || !heavy) { h.expect(false, "the test armor could not be made"); return; }
  await h.pause(800);
  await wear(light, true);
  const offByLight = await h.until(async () => (await song()).length === 0, 8);
  h.expect(on && !offByLight, "check 2: light armor put on leaves the song running");

  await wear(light, false);
  await h.pause(800);
  await wear(heavy, true);
  const offByHeavy = await h.until(async () => (await song()).length === 0, 16);
  h.expect(on && offByHeavy, "check 3: putting on heavy armor ends the song");

  // The armor taken off again, the song invoked once more, then the wizard made Incapacitated.
  await wear(heavy, false);
  await h.pause(800);
  const second = await invoke();
  const again = await h.until(async () => (await song()).length === 1, 16);
  if (!(second && again)) { h.expect(false, "check 4: the song could not be invoked a second time"); return; }
  await h.status(bearer, "incapacitated");
  const offByStatus = await h.until(async () => (await song()).length === 0, 16);
  h.expect(offByStatus, "check 4: the song ends once the wizard is Incapacitated");
});
