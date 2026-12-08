// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./tce-feature-ranger-swarmkeeper-7-writhing-tide.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.dnd-tashas-cauldron.tcoe-character-options.Item.tcoeswaWrithingT";
const LIFT = "0KqHywdWh9AWhnto";
const EFFECT = "nuKY2GI4TvwN7lFO";

// covers: used, the lifting effect is on the ranger; made Incapacitated, the effect ends (its data alone keeps it a minute).
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const ranger = await h.caster();
  const actor = h.actorOf(ranger);
  const itemId = await h.give(ranger, ITEM);
  await h.pause(800);
  // The name of the item's own effect, read from the lent item: the copy the activity places carries it.
  const name = await h.script(`return ${actor}.items.get(${JSON.stringify(itemId)})?.effects.get(${JSON.stringify(EFFECT)})?.name ?? null;`);
  const placed = await h.fresh(ranger);
  const lifted = async () => (await placed()).filter((e) => e.name === name
    || String(e?.origin ?? "").includes(`Item.${itemId}`));

  // A utility activity with nothing to resolve: used, without spending a use, and read on the actor.
  const used = await ctx.use({ tokenId: ranger.id, itemId, activityId: LIFT, targetTokenIds: [], consume: false });
  const on = await h.until(async () => (await lifted()).length === 1, 16);
  h.log(`effect name: ${name}, use: ${JSON.stringify(used)?.slice(0, 200)}, lifting effects: ${(await lifted()).length}`);
  h.expect(!!name && on, "check 1: the bonus action places the lifting effect on the ranger");
  if (!on) return;

  await h.status(ranger, "incapacitated");
  const off = await h.until(async () => (await lifted()).length === 0, 16);
  h.expect(off, "check 2: the lifting effect ends once the ranger is Incapacitated");
});
