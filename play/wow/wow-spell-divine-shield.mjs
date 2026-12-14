// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./wow-spell-divine-shield.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.dnd-world-warcraft.spells.Item.wowsplDivineShie";
const CAST = "ZFyH7GSRQsUkqcEK";
const EFFECT = "prqz4LWX3sjAVFhk";
// Another spell of the book, lent only as the magical origin of the test's slowing effect (it has no Speed rule of its own).
const OTHER = "Compendium.dnd-world-warcraft.spells.Item.wowsplDemonSpike";

// covers: unshielded, a magical effect taking 10 feet off the walking Speed lowers it; shielded, the same effect placed
// afterwards arrives without its Speed change and the walking Speed stays as it was.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const caster = await h.caster();
  if (!caster) { h.expect(false, "the caster could not be found"); return; }
  const actor = h.actorOf(caster);
  const itemId = await h.give(caster, ITEM, { spell: true });
  const otherId = await h.give(caster, OTHER, { spell: true });
  await h.pause(1000);

  const walk = async () => Number(await h.script(`return ${actor}?.system?.attributes?.movement?.walk ?? null;`));
  // A magical slowing effect for the test, its origin the other lent spell (a spell: magical): -10 feet of walking Speed. Returns
  // { id, kept } — kept: the Speed changes the effect still carries once created.
  const SLOW = `const a = ${actor}; const item = a.items.get(${JSON.stringify(otherId)});
    const [e] = await a.createEmbeddedDocuments("ActiveEffect", [{ name: "rulepack slow (divine shield)", img: "icons/svg/downgrade.svg",
      origin: item.uuid, transfer: false, disabled: false,
      system: { changes: [{ key: "system.attributes.movement.walk", type: "add", value: "-10" }] } }]);
    const changes = e?.system?.changes ?? e?.changes ?? [];
    return { id: e?.id ?? null, kept: changes.filter((c) => String(c.key).startsWith("system.attributes.movement.")).length };`;
  const remove = (id) => h.script(`await ${actor}?.deleteEmbeddedDocuments("ActiveEffect", [${JSON.stringify(id)}]); return true;`);
  const made = [];
  ctx.restore(async () => {
    const ids = made.filter(Boolean);
    if (ids.length) {
      await h.script(`const a = ${actor}; const ids = ${JSON.stringify(ids)}.filter((i) => a?.effects.has(i));
        if (ids.length) await a.deleteEmbeddedDocuments("ActiveEffect", ids); return true;`).catch(() => null);
    }
  });

  // The name of the item's own effect, read on the lent item: the copy the cast places carries it.
  const name = await h.script(`return ${actor}.items.get(${JSON.stringify(itemId)})?.effects.get(${JSON.stringify(EFFECT)})?.name ?? null;`);
  const placed = await h.fresh(caster);
  const shield = async () => (await placed()).filter((e) => (e.name === name) || String(e?.origin ?? "").includes(`Item.${itemId}`))
    .filter((e) => !String(e.name ?? "").startsWith("rulepack slow"));
  ctx.restore(async () => {
    const ids = (await shield().catch(() => [])).map((e) => e?._id ?? e?.id).filter(Boolean);
    if (ids.length) await h.script(`await ${actor}?.deleteEmbeddedDocuments("ActiveEffect", ${JSON.stringify(ids)}); return true;`).catch(() => null);
  });

  // Unshielded: the slowing effect lowers the walking Speed by 10 feet.
  const base = await walk();
  const first = await h.script(SLOW);
  made.push(first?.id);
  await h.pause(800);
  const slowed = await walk();
  h.log(`unshielded: walk ${base} -> ${slowed}, speed changes kept ${first?.kept}`);
  h.expect(Number.isFinite(base) && slowed === base - 10 && first?.kept === 1,
    "check 1: without the shield, the magical slowing effect takes 10 feet off the walking Speed");
  if (first?.id) await remove(first.id);
  await h.pause(800);

  // The cast: a utility activity on the caster itself, nothing to resolve; its effect is read on the caster.
  const used = await ctx.use({ tokenId: caster.id, itemId, activityId: CAST, targetTokenIds: [], consume: false });
  if (used?.usageMessageId) await ctx.settle(used.usageMessageId).catch(() => null);
  const on = await h.until(async () => (await shield()).length === 1, 16);
  h.log(`effect name ${name}, use ${used?.used !== false && !!used?.usageMessageId}, shield effects ${(await shield()).length}`);
  h.expect(on, "check 2: the cast places the shield's effect on the caster");
  if (!on) return;

  // Shielded: the same slowing effect arrives without its Speed change.
  const before = await walk();
  const second = await h.script(SLOW);
  made.push(second?.id);
  await h.pause(800);
  const after = await walk();
  h.log(`shielded: walk ${before} -> ${after}, speed changes kept ${second?.kept}`);
  h.expect(!!second?.id && second.kept === 0 && after === before && before === base,
    "check 3: shielded, the magical slowing effect leaves the walking Speed untouched");
});
