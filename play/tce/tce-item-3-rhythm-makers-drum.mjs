// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./tce-item-3-rhythm-makers-drum.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.dnd-tashas-cauldron.tcoe-magic-items.Item.tcoeRhythmP30000";
const EFFECT = "y7TgdqtXJ5zppR54";
const KEYS = ["system.bonuses.spell.dc", "system.bonuses.rsak.attack", "system.bonuses.msak.attack"];

// covers: lent to the caster, the drum's carried effect is rewritten from +1 to +3 on its three changes, and wearing it
// (equipped and attuned) raises the caster's spell save DC by 3 over the drum set aside. Without the rule both read +1.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const bearer = await h.caster();
  const actor = h.actorOf(bearer);
  const itemId = await h.give(bearer, ITEM);
  const item = `${actor}?.items.get(${JSON.stringify(itemId)})`;
  // The effect as stored on the lent copy, and the caster's spell save DC as dnd5e prepares it.
  const read = () => h.script(`const i = ${item}; const e = i?.effects.get(${JSON.stringify(EFFECT)});
    const src = e?._source ?? {}; const list = src.system?.changes ?? src.changes ?? [];
    return { values: ${JSON.stringify(KEYS)}.map((k) => list.find((c) => c.key === k)?.value ?? null),
      dc: ${actor}?.system.attributes.spell.dc ?? null, attunement: i?.system.attunement ?? null };`);
  const wear = (on) => h.script(`await ${item}?.update({ "system.equipped": ${on === true}, "system.attuned": ${on === true} });
    return true;`);
  ctx.restore(() => wear(false).catch(() => {}));

  // The data fix is written by the game master's client just after the item is created.
  await h.until(async () => ((await read())?.values ?? []).every((v) => Number(v) === 3), 16);
  const fixed = await read();
  h.log(`drum effect values: ${JSON.stringify(fixed?.values)}, attunement: ${fixed?.attunement}`);
  h.expect((fixed?.values ?? []).length === 3 && fixed.values.every((v) => Number(v) === 3),
    "check 1: the drum's carried effect adds 3, not 1, to spell DCs and spell attacks");

  await wear(false);
  await h.pause(1000);
  const off = Number((await read())?.dc);
  await wear(true);
  await h.until(async () => Number((await read())?.dc) !== off, 12);
  const on = Number((await read())?.dc);
  h.log(`spell save DC: drum set aside ${off}, drum worn ${on}`);
  h.expect(Number.isFinite(off) && Number.isFinite(on) && on - off === 3,
    "check 2: wearing the drum raises the caster's spell save DC by 3");
});
