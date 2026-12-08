// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import(
  "./wow-monster-springvales-specter-action-screams-of-the-past.json", { with: { type: "json" } })).default;
// The monster is placed from its compendium actor (actorUuid); the action is its own embedded item (the id at the end of the
// item uuid Compendium.dnd-world-warcraft.actors.Actor.wowSpringvalesID.Item.TPZst8EbHgsBJl9i), used on the placed actor.
const CREATURE = "Compendium.dnd-world-warcraft.actors.Actor.wowSpringvalesID";
const ITEM = "TPZst8EbHgsBJl9i";
const SAVE = "HtfAC7NFLDDjODCg";
// A concentration spell lent to the arena's caster (the one the pack's boon of revelry scenario plays), cast on a bandit.
const SPELL = "Compendium.dnd-players-handbook.spells.Item.phbsplOttosIrres";
const CAST = "DonYhtwZ56TnAk3B";
const OTHER = "mmBanditCaptain0";

// covers: the caster, immune to psychic damage for the run (so no damage can ask for a concentration save), keeps its
// concentration when it succeeds on the specter's save (d20 forced to 20) and loses it when it fails (forced to 1).
// Without the rule nothing ends the concentration and check 3 fails.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const caster = await h.caster();
  const bandit = caster ? await h.target(OTHER) : null;
  const cast = bandit ? await h.cast({ specter: CREATURE }, { near: "Cible", disposition: -1 }) : null;
  const specter = cast?.specter ?? null;
  if (!caster || !bandit || !specter) { h.expect(false, "the creatures could not be placed"); return; }
  const actor = h.actorOf(caster);
  await h.setHp(caster, 100);
  await h.setHp(bandit, 100);

  // Psychic immunity for the run, put back after: the screams then deal no damage, and dnd5e asks for no concentration save.
  const was = (await h.script(`return [...(${actor}?._source?.system?.traits?.di?.value ?? [])];`)) ?? [];
  ctx.restore(() => h.script(`await ${actor}.update({ "system.traits.di.value": ${JSON.stringify(was)} }); return true;`)
    .catch(() => {}));
  await h.script(`await ${actor}.update({ "system.traits.di.value": ${JSON.stringify([...new Set([...was, "psychic"])])} });
    return true;`);
  await h.pause(1000);

  // The caster's concentration effects on the lent spell (dnd5e's flag, as the engine reads it).
  const spellId = await h.give(caster, SPELL, { spell: true });
  const CONC = `const a = ${actor};
    return (a?.effects?.contents ?? []).filter((e) => e.statuses?.has?.("concentrating")).filter((e) => {
      const d = e.getFlag("dnd5e", "item") ?? {}; return (d.id === ${JSON.stringify(spellId)}) || (d.data?._id === ${JSON.stringify(spellId)});
    }).map((e) => e.id);`;
  await h.use({ caster, itemId: spellId, activityId: CAST, targets: [bandit] });
  let conc = [];
  await h.until(async () => (conc = (await h.script(CONC)) ?? []).length > 0, 12);
  h.log(`concentration after the cast: ${JSON.stringify(conc)}`);
  h.expect(conc.length === 1, "check 1: the caster concentrates on the lent spell");
  if (conc.length !== 1) return;

  // The screams, their zone laid over the caster's own squares, the caster's d20 forced, nothing consumed.
  const scream = async (face) => {
    await ctx.engine("rigD20", { face, count: 1 });
    const done = await h.use({ caster: specter, itemId: ITEM, activityId: SAVE, targets: [caster], consume: false,
      area: { shape: "rectangle", ...(await ctx.box(caster)) } });
    await h.pause(2500);
    return done.outcome(caster);
  };

  // A success: the concentration stays.
  const saved = await scream(20);
  await h.pause(3000);
  const kept = (await h.script(CONC)) ?? [];
  h.log(`forced 20: ${saved}, concentration ${JSON.stringify(kept)}`);
  h.expect(saved === "savedSave" && kept.length === 1, "check 2: a successful save leaves the concentration in place");

  // A failure: the concentration is broken by the rule (no damage was dealt, so no concentration save explains it).
  const failed = await scream(1);
  const broken = await h.until(async () => ((await h.script(CONC)) ?? []).length === 0, 16);
  h.log(`forced 1: ${failed}, concentration broken ${broken}, hit points ${await h.hp(caster)}`);
  h.expect(failed === "failedSave" && broken, "check 3: a failed save breaks the caster's concentration");
});
