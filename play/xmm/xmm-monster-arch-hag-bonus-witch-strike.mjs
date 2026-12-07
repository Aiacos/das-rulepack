// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import(
  "./xmm-monster-arch-hag-bonus-witch-strike.json", { with: { type: "json" } })).default;
// The hag placed from its compendium actor (its id, as the played monster scenarios do); the feature is its own embedded item
// (the id at the end of the item uuid), used on the placed actor.
const CREATURE = "mmArchhag0000000";
const ITEM = "mmWitchStrike000";
const ACTIVITY = "H15XAJ5lhXfk1d4v";
// The hag's own curse, placed by the activity the played Tongue Twister scenario uses (no save).
const CURSE = { itemId: "mmTongueTwister0", activityId: "oh2fNjf38LSUS6Pd" };
const FOE = "mmBanditCaptain0";
// covers: a creature without any of the hag's curses is left unaffected by the strike; a creature carrying her Tongue Twister
// curse takes the lightning. The damage activity has no roll to miss. Without the rule both would take the damage.

export default handWritten(json, async (h) => {
  const cast = await h.cast({ creature: CREATURE }, { near: "Lanceur", disposition: -1 });
  const creature = cast?.creature;
  const others = creature ? await h.cast({ cursed: FOE, clean: FOE }, { near: "Cible", disposition: 1 }) : null;
  const { cursed, clean } = others ?? {};
  if (!creature || !cursed || !clean) { h.expect(false, "the creatures could not be placed"); return; }
  await h.pause(1000);

  // One foe receives the hag's curse.
  await h.use({ caster: creature, ...CURSE, targets: [cursed], consume: false });
  const marked = await h.until(async () => (await h.effectsFrom(cursed, CURSE.itemId)).length === 1, 12);
  const cleanMarked = (await h.effectsFrom(clean, CURSE.itemId)).length;
  h.log(`curse: on the cursed foe ${marked}, on the other ${cleanMarked}`);
  h.expect(marked && cleanMarked === 0, "check 1: one foe carries the hag's curse, the other none");
  if (!marked) return;

  // The foe without a curse: the strike leaves it unaffected.
  // 20: under the foe's maximum, so a reading is never the cut the engine makes to hit points set above it.
  await h.setHp(clean, 20);
  const no = await h.use({ caster: creature, itemId: ITEM, activityId: ACTIVITY, targets: [clean], consume: false });
  await h.pause(2500);
  const spared = no.of(clean);
  h.log(`uncursed foe: unaffected ${JSON.stringify(spared?.unaffected ?? null)}, hit points ${await h.hp(clean)}`);
  h.expect(!!spared?.unaffected && (await h.hp(clean)) === 20, "check 2: a foe with none of the hag's curses is left unaffected");

  // The cursed foe: it takes the lightning.
  await h.setHp(cursed, 20);
  await h.use({ caster: creature, itemId: ITEM, activityId: ACTIVITY, targets: [cursed], consume: false, rollDamage: true });
  await h.pause(2500);
  const hp = await h.hp(cursed);
  h.log(`cursed foe: hit points ${hp}`);
  h.expect(hp < 20, "check 3: the cursed foe takes the strike's damage");
});
