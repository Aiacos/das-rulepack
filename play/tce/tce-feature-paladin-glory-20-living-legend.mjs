// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./tce-feature-paladin-glory-20-living-legend.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.dnd-tashas-cauldron.tcoe-character-options.Item.tcoegloLivingLeg";
const USE = "guG5RFpCa7Uc0t7q";
const EFFECT = "U3fCZBYRT5ED425i";
const KEY = "system.abilities.cha.check.roll.mode";

// covers: used, the feature's one-minute effect lands on the paladin carrying the Charisma check Advantage change, and the
// paladin's prepared Charisma check roll mode rises by one.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const bearer = await h.caster();
  if (!bearer) { h.expect(false, "the caster could not be found"); return; }
  const actor = h.actorOf(bearer);
  const itemId = await h.give(bearer, ITEM);
  await h.pause(800);
  // The name of the item's own effect, read from the lent item: the copy the activity places carries it.
  const name = await h.script(`return ${actor}.items.get(${JSON.stringify(itemId)})?.effects.get(${JSON.stringify(EFFECT)})?.name ?? null;`);
  const mode = async () => Number(await h.script(`return ${actor}?.system?.abilities?.cha?.check?.roll?.mode ?? 0;`)) || 0;
  const before = await mode();
  const placed = await h.fresh(bearer);
  const legend = async () => (await placed()).filter((e) => e.name === name || String(e?.origin ?? "").includes(`Item.${itemId}`));
  // The copies placed on the paladin are taken off at the end of the run.
  const doc = await h.documentOf(bearer);
  ctx.restore(async () => {
    for (const e of await legend()) {
      await ctx.call("remove-embedded-effect", { ...doc.target, effectId: e._id ?? e.id }).catch(() => {});
    }
  });

  // A utility use on the paladin itself (no use of the item spent): nothing to resolve, read on the actor afterwards.
  const used = await ctx.use({ tokenId: bearer.id, itemId, activityId: USE, targetTokenIds: [], consume: false });
  if (used?.usageMessageId) await ctx.settle(used.usageMessageId).catch(() => null);
  const on = await h.until(async () => (await legend()).length === 1, 16);
  h.log(`effect name: ${name}, used: ${used?.used !== false}, effects: ${(await legend()).length}`);
  h.expect(!!name && on, "check 1: the feature's effect is on the paladin");
  if (!on) return;

  // The change the rule adds to the placed copy (the item's own effect has none).
  const [copy] = await legend();
  const changes = await h.script(`const e = ${actor}?.effects.get(${JSON.stringify(copy._id ?? copy.id)});
    return Array.from(e?.system?.changes ?? e?.changes ?? []).map((c) => ({ key: c.key, value: String(c.value) }));`);
  h.log(`changes on the copy: ${JSON.stringify(changes)}`);
  h.expect(Array.isArray(changes) && changes.some((c) => c.key === KEY && c.value === "1"),
    "check 2: the placed effect carries Advantage on Charisma checks");

  const raised = await h.until(async () => (await mode()) === before + 1, 8);
  h.log(`Charisma check roll mode: before ${before}, after ${await mode()}`);
  h.expect(raised, "check 3: the paladin's Charisma checks are made with Advantage");
});
