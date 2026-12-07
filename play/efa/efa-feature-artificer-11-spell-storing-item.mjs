// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./efa-feature-artificer-11-spell-storing-item.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.dnd-forge-artificer.options.Item.efaSpellStoringI";
const CAST = "366lWSoyJhOQVMR1";
const FORMULA = "2 * @abilities.int.mod";

// covers: lent to the caster, the cast activity's use maximum is rewritten to twice the Intelligence modifier.
export default handWritten(json, async (h) => {
  const bearer = await h.caster();
  const actor = h.actorOf(bearer);
  const itemId = await h.give(bearer, ITEM);
  // The activity as the caster's sheet holds it: its source maximum, the prepared one, and the caster's Intelligence modifier.
  const read = () => h.script(`const a = ${actor}?.items.get(${JSON.stringify(itemId)})?.system.activities.get(${JSON.stringify(CAST)});
    return { source: a?._source?.uses?.max ?? null, max: a?.uses?.max ?? null, mod: ${actor}?.system.abilities.int.mod ?? null };`);
  // The data fix is written by the game master's client just after the item is created.
  await h.until(async () => (await read())?.source === FORMULA, 16);
  const seen = await read();
  h.log(`cast activity uses: source ${seen?.source}, prepared ${seen?.max}, Intelligence modifier ${seen?.mod}`);
  h.expect(seen?.source === FORMULA, "check 1: the stored-spell cast activity's use maximum is the Intelligence formula, not ten");
  const mod = Number(seen?.mod);
  const max = Number(seen?.max);
  h.expect(Number.isFinite(mod) && (max === 2 * mod || max === Math.max(0, 2 * mod)),
    "check 2: the prepared maximum is twice the caster's Intelligence modifier");
});
