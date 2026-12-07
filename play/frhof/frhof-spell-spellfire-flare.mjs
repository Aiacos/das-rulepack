// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./frhof-spell-spellfire-flare.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.dnd-heroes-faerun.options.Item.hofSpellfireFlar";
const CAST = "pjEOS1VqrlZbZ1Oe";
const FOE = "mmBanditCaptain0";
// The control: an attack cantrip that ignores no cover.
const PLAIN = "Compendium.dnd-players-handbook.spells.Item.phbsplFireBolt00";
const PLAIN_CAST = "23hcoYMwc0GUIB6V";

// covers: a foe set behind Three-Quarters Cover by its condition; the flare's attack is judged against its AC without the +5.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const caster = await h.caster();
  const foe = await h.target(FOE);
  if (!caster || !foe) { h.expect(false, "the creatures could not be placed"); return; }
  const plainId = await h.give(caster, PLAIN, { spell: true });
  await h.setHp(foe, 100);
  await h.pause(1000);

  // A cover module of the world (Simple Cover 5e) recalculates cover at every attack and takes a hand-set cover condition off:
  // its own "library mode" setting silences it for the run, and is put back.
  const quiet = await h.script(`if (!game.modules.get("simplecover5e")?.active) return null;
    const was = game.settings.get("simplecover5e", "libraryMode"); await game.settings.set("simplecover5e", "libraryMode", true); return { was };`);
  if (quiet) ctx.restore(() => h.script(`await game.settings.set("simplecover5e", "libraryMode", ${JSON.stringify(!!quiet.was)}); return true;`).catch(() => {}));

  // The cover is stated by the condition on the foe (the engine then reads no wall or body), so the play does not hang on
  // where the tokens stand. dnd5e adds the condition's +5 to the foe's sheet AC.
  await h.status(foe, "coverThreeQuarters");
  await h.pause(800);
  const sheet = () => h.script(`const a = ${h.actorOf(foe)}; return { ac: a.system.attributes.ac.value, cover: a.system.attributes.ac.cover ?? null, statuses: [...a.statuses] };`);
  const before = await sheet();
  h.log(`sheet with the condition: ${JSON.stringify(before)}`);
  h.expect(before?.statuses?.includes("coverThreeQuarters") && before.cover === 5,
    "check 1: the foe carries the Three-Quarters Cover condition, its +5 in the sheet AC");
  if (before?.cover !== 5) return;

  // The control first, the caster not yet holding the flare: an attack that ignores no cover is judged against the sheet AC, +5
  // included. What is checked is the AC each verdict uses, not whether the roll hits, so one use of each is enough.
  const control = (await h.use({ caster, itemId: plainId, activityId: PLAIN_CAST, targets: [foe] })).of(foe);
  const itemId = await h.give(caster, ITEM, { spell: true });
  await h.pause(1000);
  const again = await sheet();
  const at = (await h.use({ caster, itemId, activityId: CAST, targets: [foe] })).of(foe);
  h.log(`control: verdict AC ${control?.ac}, cover ${JSON.stringify(control?.cover ?? null)}; sheet before the flare: ${JSON.stringify(again)}`);
  h.log(`flare: verdict AC ${at?.ac}, cover ${JSON.stringify(at?.cover ?? null)}`);
  h.expect(control?.ac === Number(before.ac) && control?.cover?.degree === "threeQuarters",
    "check 2: an attack that ignores no cover is judged with the Three-Quarters Cover, against the whole sheet AC");
  h.expect(!!at && again?.cover === 5 && Number.isFinite(at.ac) && at.ac === Number(again.ac) - 5
    && at.cover?.degree !== "threeQuarters" && at.cover?.degree !== "total",
    "check 3: the flare is judged without that cover, against the sheet AC less the condition's +5");
});
