// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./tce-feature-warlock-genie-14-limited-wish.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.dnd-tashas-cauldron.tcoe-character-options.Item.tcoegenLimitedWi";
const WISH = "dnd5eactivity000";
// A level 6 spell cast with an action (Chain Lightning, its save activity), lent as a prepared spell that needs a slot.
const SIXTH = "Compendium.dnd-players-handbook.spells.Item.phbsplChainLight";
const SIXTH_ACTIVITY = "3bSNutM8zsXK1UgP";
const FOE = "mmBanditCaptain0";

// covers: the feature used holds a free cast on the warlock; a level 6 spell cast next takes it (the hold is cleared) and
// leaves the warlock's one level 6 slot unspent.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const caster = await h.caster();
  const foe = await h.target(FOE);
  if (!caster || !foe) { h.expect(false, "the creatures could not be placed"); return; }
  const actor = h.actorOf(caster);
  const featId = await h.give(caster, ITEM);
  const spellId = await h.give(caster, SIXTH);
  await h.setHp(foe, 100);
  await h.pause(1000);
  // One level 6 slot for the run (the caster's spell slots are put back by the lending helper).
  await h.script(`await ${actor}.update({ "system.spells.spell6.override": 1, "system.spells.spell6.value": 1 }); return true;`);
  // Whatever the run leaves of the engine's hold is taken away at the end.
  ctx.restore(() => h.script(`await ${actor}?.unsetFlag("dnd5e-combat", "freeCast"); return true;`).catch(() => {}));
  await h.script(`await ${actor}?.unsetFlag("dnd5e-combat", "freeCast"); return true;`);
  await h.pause(800);

  const held = () => h.script(`return ${actor}?.getFlag("dnd5e-combat", "freeCast")?.item ?? null;`);
  const slot = () => h.script(`return ${actor}?.system.spells.spell6?.value ?? null;`);

  // A utility use with nothing to resolve: read on the actor, not settled.
  const wished = await ctx.use({ tokenId: caster.id, itemId: featId, activityId: WISH, targetTokenIds: [] });
  const holding = await h.until(async () => (await held()) === featId, 16);
  h.log(`feature used: ${JSON.stringify(wished)?.slice(0, 200)}, hold: ${await held()}`);
  h.expect(wished?.used !== false && holding, "check 1: using the feature leaves a free cast held on the warlock, named after it");
  if (!holding) return;

  const before = await slot();
  const cast = await ctx.use({ tokenId: caster.id, itemId: spellId, activityId: SIXTH_ACTIVITY, targetTokenIds: [foe.id] });
  if (cast?.usageMessageId) await ctx.settle(cast.usageMessageId).catch(() => null);
  const cleared = await h.until(async () => (await held()) === null, 16);
  await h.pause(1000);
  const after = await slot();
  h.log(`level 6 spell cast: ${JSON.stringify(cast)?.slice(0, 200)}, hold: ${await held()}, slot ${before} -> ${after}`);
  h.expect(cast?.used !== false && !!cast?.usageMessageId && cleared,
    "check 2: the level 6 spell cast next takes the free cast, and the hold is cleared");
  h.expect(Number(before) === 1 && Number(after) === 1, "check 3: that spell leaves the warlock's level 6 slot unspent");
});
