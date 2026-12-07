// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./efa-monster-vulkoori-venom-priest-bonus-intensify-poison.json", { with: { type: "json" } })).default;
// The monster placed from its compendium actor; the feature is its own embedded item
// (Compendium.dnd-forge-artificer.actors.Actor.efaVulkooriVenom.Item.5huhvUyRZjuxb0LC).
const CREATURE = ["Compendium.dnd-forge-artificer.actors.Actor.efaVulkooriVenom", "efaVulkooriVenom"];
const ITEM = "5huhvUyRZjuxb0LC";
const ACTIVITY = "1cCjIGs9om9jnG1K";
const FOE = "mmBanditCaptain0";

// covers: two bandit captains, one Poisoned for the run: the area laid on the clean one leaves it unaffected and unhurt; laid on
// the Poisoned one, it takes the damage. Without the rule the clean one is hurt too.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const cast = await h.cast({ priest: CREATURE }, { near: "Lanceur", disposition: 1 });
  const priest = cast?.priest ?? null;
  const foes = priest ? await h.cast({ sick: FOE, clean: FOE }, { near: "Cible", disposition: -1 }) : null;
  const { sick, clean } = foes ?? {};
  if (!priest || !sick || !clean) { h.expect(false, "the creatures could not be placed"); return; }
  for (const t of [sick, clean]) await h.setHp(t, 100);
  await h.status(sick, "poisoned");
  await h.until(() => h.hasStatus(sick, "poisoned"), 8);
  await h.pause(1000);

  // The emanation is an area: it is laid over one foe's own squares at a time (the runner places the zone the engine would ask for).
  const useOn = async (foe) => h.use({ caster: priest, itemId: ITEM, activityId: ACTIVITY, targets: [foe], consume: false, rollDamage: true,
    area: { shape: "rectangle", ...(await ctx.box(foe)) } });

  const one = await useOn(clean);
  await h.pause(2500);
  const r1 = one.of(clean);
  const hp1 = await h.hp(clean);
  h.log(`clean foe: unaffected ${JSON.stringify(r1?.unaffected ?? null)}, hp ${hp1}`);
  h.expect(!!r1 && !!r1.unaffected && hp1 === 100, "check 1: a creature that is not Poisoned is left unaffected and unhurt");

  const two = await useOn(sick);
  const r2 = two.of(sick);
  await h.until(async () => (await h.hp(sick)) < 100, 10);
  const hp2 = await h.hp(sick);
  h.log(`poisoned foe: unaffected ${JSON.stringify(r2?.unaffected ?? null)}, hp ${hp2}`);
  h.expect(!!r2 && !r2.unaffected && hp2 < 100, "check 2: a Poisoned creature in the area takes the poison damage");
});
