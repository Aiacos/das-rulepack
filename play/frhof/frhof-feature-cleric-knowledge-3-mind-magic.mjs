// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./frhof-feature-cleric-knowledge-3-mind-magic.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.dnd-heroes-faerun.options.Item.hofKdoMindMagic0";
const MANIFEST = "Ts5TP2YdViveWsE5";
// A level 2 Divination spell on the caster alone, no concentration (it stands for a Divination spell of the domain list).
const SPELL = "Compendium.dnd-players-handbook.spells.Item.phbsplSeeInvisib";
const SPELL_ACTIVITY = "dnd5eactivity000";

// covers: the feature used holds a free cast on the cleric; a level 2 Divination spell prepared with slots, cast next, spends no
// slot, and the hold is cleared.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const cleric = await h.caster();
  if (!cleric) { h.expect(false, "the caster could not be found"); return; }
  const actor = h.actorOf(cleric);
  const featId = await h.give(cleric, ITEM);
  const spellId = await h.give(cleric, SPELL, { spell: true });
  await h.pause(800);
  // Whatever the run leaves of the engine's hold is taken away at the end.
  ctx.restore(() => h.script(`await ${actor}?.unsetFlag("dnd5e-combat", "freeCast"); return true;`).catch(() => {}));
  await h.script(`await ${actor}?.unsetFlag("dnd5e-combat", "freeCast"); return true;`);

  // The lent spell made a prepared spell cast with slots, and one level 2 slot left, none of any other level (the caster's slots
  // are put back by the lending).
  await h.script(`await ${actor}.items.get(${JSON.stringify(spellId)})?.update({ "system.method": "spell", "system.prepared": 1 });
    return true;`);
  const levels = {};
  for (let n = 1; n <= 9; n++) {
    levels[`system.spells.spell${n}.override`] = n === 2 ? 1 : 0;
    levels[`system.spells.spell${n}.value`] = n === 2 ? 1 : 0;
  }
  await h.script(`await ${actor}.update(${JSON.stringify(levels)}); return true;`);
  await h.pause(800);
  const slot = () => h.script(`return Number(${actor}.system.spells.spell2?.value) || 0;`);
  const held = () => h.script(`return ${actor}?.getFlag("dnd5e-combat", "freeCast")?.item ?? null;`);
  const useOnce = async (itemId, activityId, extra = {}) => {
    const used = await ctx.use({ tokenId: cleric.id, itemId, activityId, targetTokenIds: [], ...extra });
    if (used?.usageMessageId) await ctx.settle(used.usageMessageId).catch(() => null);
    return used?.used !== false && !!used?.usageMessageId;
  };

  // The feature's activity (its Channel Divinity cost not spent: the caster may have no such pool).
  const manifested = await useOnce(featId, MANIFEST, { consume: false });
  const holding = await h.until(async () => (await held()) === featId, 16);
  h.log(`feature used: ${manifested}, hold: ${await held()}`);
  h.expect(manifested && holding, "check 1: using the feature leaves a free cast held on the cleric, named after the feature");
  if (!holding) return;

  const before = await slot();
  const cast = await useOnce(spellId, SPELL_ACTIVITY);
  const cleared = await h.until(async () => (await held()) === null, 16);
  await h.pause(1000);
  const after = await slot();
  h.log(`spell cast: ${cast}, level 2 slots ${before} -> ${after}, hold after: ${await held()}`);
  h.expect(cast && before === 1 && after === 1, "check 2: the Divination spell cast next spends no spell slot");
  h.expect(cast && cleared, "check 3: the cast takes the held free cast, and the hold is cleared");
});
