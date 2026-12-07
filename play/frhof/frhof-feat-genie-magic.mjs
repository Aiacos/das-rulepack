// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./frhof-feat-genie-magic.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.dnd-heroes-faerun.options.Item.hofGenieMagic000";
const WISH = "ZR8HE1j8bA1IO8JV";
// A level 1 spell of the Sorcerer list cast with an action (its first activity), and a cantrip (Mind Sliver, its save activity).
const LEVEL_ONE = "Compendium.dnd-players-handbook.spells.Item.phbsplMagicMissi";
const CANTRIP = "Compendium.dnd-players-handbook.spells.Item.phbsplMindSliver";
const CANTRIP_ACTIVITY = "pIHrgeAoBDsA7vv8";
const FOE = "mmBanditCaptain0";

// covers: Wish Magic used holds a free cast on the actor (the engine's freeCast flag, set by the rule only); a cantrip cast next
// leaves it held (level 0 is not taken); a level 1 spell cast after takes it, and the hold is cleared.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const caster = await h.caster();
  const foe = await h.target(FOE);
  if (!caster || !foe) { h.expect(false, "the creatures could not be placed"); return; }
  const actor = h.actorOf(caster);
  const featId = await h.give(caster, ITEM);
  const missileId = await h.give(caster, LEVEL_ONE, { spell: true });
  const sliverId = await h.give(caster, CANTRIP, { spell: true });
  await h.setHp(foe, 100);
  await h.pause(1000);
  // Whatever the run leaves of the engine's hold is taken away at the end.
  ctx.restore(() => h.script(`await ${actor}?.unsetFlag("dnd5e-combat", "freeCast"); return true;`).catch(() => {}));
  await h.script(`await ${actor}?.unsetFlag("dnd5e-combat", "freeCast"); return true;`);

  const held = () => h.script(`return ${actor}?.getFlag("dnd5e-combat", "freeCast")?.item ?? null;`);
  const useOnce = async (itemId, activityId, targets) => {
    const used = await ctx.use({ tokenId: caster.id, itemId, ...(activityId ? { activityId } : {}),
      targetTokenIds: targets.map((t) => t.id) });
    if (used?.usageMessageId) await ctx.settle(used.usageMessageId).catch(() => null);
    return used?.used !== false && !!used?.usageMessageId;
  };

  const wished = await useOnce(featId, WISH, []);
  const holding = await h.until(async () => (await held()) === featId, 16);
  h.log(`wish magic used: ${wished}, hold: ${await held()}`);
  h.expect(wished && holding, "check 1: using Wish Magic leaves a free cast held on the actor, named after the feat");
  if (!holding) return;

  const sliver = await useOnce(sliverId, CANTRIP_ACTIVITY, [foe]);
  await h.pause(1500);
  const still = await held();
  h.log(`cantrip cast: ${sliver}, hold after it: ${still}`);
  h.expect(sliver && still === featId, "check 2: a cantrip cast next does not take the held free cast");

  const missile = await useOnce(missileId, null, [foe]);
  const cleared = await h.until(async () => (await held()) === null, 16);
  h.log(`level 1 spell cast: ${missile}, hold after it: ${await held()}`);
  h.expect(missile && cleared, "check 3: the level 1 spell cast after takes the free cast, and the hold is cleared");
});
