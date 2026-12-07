// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./xge-spell-life-transference.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.world.ddb-base-world-ddb-spells.Item.ddbLifeTransf14I";
const CAST = "utilityLifeTrans";
const CUSHION = 40;

// covers: the cast rolls a 4d8 toll on the caster and takes all of it, although the caster resists necrotic damage.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const caster = await h.caster();
  if (!caster) { h.expect(false, "the caster could not be found"); return; }
  const actor = h.actorOf(caster);
  const itemId = await h.give(caster, ITEM, { spell: true });
  await h.pause(800);

  // The caster's hit points and resistances as they are, put back at the end.
  const was = await h.script(`const a = ${actor}; return { value: a.system.attributes.hp.value, temp: a.system.attributes.hp.temp ?? 0,
    dr: Array.from(a.system.traits.dr.value ?? []) };`);
  if (!was) { h.expect(false, "the caster's sheet could not be read"); return; }
  ctx.restore(() => h.script(`await ${actor}.update({ "system.attributes.hp.temp": ${Number(was.temp) || 0},
    "system.traits.dr.value": ${JSON.stringify(was.dr)} }); return true;`).catch(() => {}));
  await h.setHp(caster, was.value);
  // Necrotic resistance, and a temporary cushion above the largest toll, so the caster never drops to 0.
  const dr = [...new Set([...was.dr, "necrotic"])];
  await h.script(`await ${actor}.update({ "system.attributes.hp.temp": ${CUSHION}, "system.traits.dr.value": ${JSON.stringify(dr)} });
    return true;`);
  await h.pause(800);
  const pool = () => h.script(`const hp = ${actor}.system.attributes.hp; return (hp.value ?? 0) + (hp.temp ?? 0);`);
  const before = await pool();

  // The cost card the engine posts for this lent item.
  const CARD = `const ms = game.messages.contents.filter((m) => {
      const c = m.flags?.["dnd5e-combat"]?.hpCost; return !!c && String(c.item ?? "").endsWith("Item." + ${JSON.stringify(itemId)}); });
    const m = ms.at(-1); const r = m?.rolls?.[0];
    return m ? { n: ms.length, total: r?.total ?? null, dice: (r?.dice ?? []).map((d) => [d.number, d.faces]) } : { n: 0 };`;

  const used = await ctx.use({ tokenId: caster.id, itemId, activityId: CAST, targetTokenIds: [] });
  if (used?.used === false || !used?.usageMessageId) {
    throw new Error(`the use of activity ${CAST} was refused (${used?.reason ?? used?.error ?? "no usage message"})`);
  }
  await h.until(async () => (await h.script(CARD))?.n >= 1 && (await pool()) < before, 24);
  await h.pause(1000);
  const card = await h.script(CARD);
  const after = await pool();
  h.log(`cost card: ${JSON.stringify(card)}, hit points with temporary: ${before} -> ${after}`);
  const total = Number(card?.total);
  h.expect(card?.n === 1 && JSON.stringify(card.dice) === JSON.stringify([[4, 8]]) && total >= 4 && total <= 32,
    "check 1: casting rolls one 4d8 toll on the caster");
  h.expect(Number.isFinite(total) && before - after === total,
    "check 2: the caster loses the whole toll, its necrotic resistance ignored");
});
