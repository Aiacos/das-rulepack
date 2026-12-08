// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./xdmg-item-dark-shard-amulet.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.dnd-dungeon-masters-guide.equipment.Item.dmgDarkShardAmul";
// A temporary wearer: its long rest touches nothing of the arena's own caster.
const WEARER = "mmBerserker00000";

// covers: the lent amulet carries a long-rest recovery for its one use; spent, the use comes back on the wearer's long rest.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const cast = await h.cast({ wearer: WEARER }, { near: "Cible lointaine", disposition: 1 });
  const wearer = cast?.wearer;
  if (!wearer) { h.expect(false, "the wearer could not be placed"); return; }
  const itemId = await h.give(wearer, ITEM);
  const uses = () => h.script(`const i = ${h.actorOf(wearer)}?.items.get(${JSON.stringify(itemId)});
    return i ? { spent: Number(i.system.uses?.spent) || 0, max: Number(i.system.uses?.max) || 0,
      recovery: (i.system.uses?.recovery ?? []).map((r) => ({ period: r.period, type: r.type })) } : null;`);
  // The engine corrects the item's data on its creation (the active game master): wait for the long-rest recovery.
  const fixed = await h.until(async () => ((await uses())?.recovery ?? []).some((r) => r.period === "lr"), 16);
  const lent = await uses();
  h.log(`lent amulet uses: ${JSON.stringify(lent)}`);
  h.expect(fixed && lent?.max === 1 && lent.recovery.length === 1 && lent.recovery[0].period === "lr"
    && lent.recovery[0].type === "recoverAll", "check 1: the amulet's one use recovers in full on a long rest");

  // The use is spent (the Unknown Spell attempt), then the wearer finishes a long rest (no new day: dawn plays no part).
  await h.script(`await ${h.actorOf(wearer)}.items.get(${JSON.stringify(itemId)}).update({ "system.uses.spent": 1 }); return true;`);
  const spent = await uses();
  await ctx.engine("longRest", { tokenId: wearer.id });
  const back = await h.until(async () => (await uses())?.spent === 0, 12);
  const after = await uses();
  h.log(`spent ${spent?.spent} -> after the long rest ${after?.spent}`);
  h.expect(spent?.spent === 1 && back && after?.spent === 0, "check 2: the spent use is back after the wearer's long rest");
});
