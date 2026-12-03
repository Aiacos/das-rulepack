// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./xge-spell-enemies-abound.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.world.ddb-base-world-ddb-spells.Item.ddbEnemieAboun14";
const ACTIVITY = "saveEnemieAbound";
// The animated armor's sheet lists Frightened among its condition immunities; the bandit captain's lists none.
const ARMOR = "mmAnimatedArmor0";
const CAPTAIN = "mmBanditCaptain0";

// covers: an animated armor (immune to Frightened) is spared with no save; a bandit captain rolls its Intelligence save.
export default handWritten(json, async (h) => {
  const caster = await h.caster();
  const cast = await h.cast({ armor: ARMOR, captain: CAPTAIN }, { near: "Cible", disposition: -1 });
  const { armor, captain } = cast ?? {};
  if (!caster || !armor || !captain) { h.expect(false, "the creatures could not be placed"); return; }
  const itemId = await h.give(caster, ITEM, { spell: true });
  await h.pause(1000);

  // The armor: left unaffected by the rule, no saving throw rolled. Without the rule the engine finds nothing to spare it
  // (the item has no effect whose statuses it could be immune to), and it would roll like any creature.
  {
    const done = await h.use({ caster, itemId, activityId: ACTIVITY, targets: [armor] });
    const r = done.of(armor);
    h.log(`armor: unaffected ${JSON.stringify(r?.unaffected ?? null)}, save ${JSON.stringify(r?.save?.total ?? null)},`
      + ` outcome ${done.outcome(armor) ?? "none"}`);
    h.expect(!!r && !!r.unaffected && (r?.save?.total ?? null) === null && done.outcome(armor) === null,
      "check 1: the creature immune to Frightened is spared and rolls no save");
  }

  // The captain: an ordinary creature, its save rolled (either outcome is fine).
  {
    const done = await h.use({ caster, itemId, activityId: ACTIVITY, targets: [captain] });
    const r = done.of(captain);
    h.log(`captain: unaffected ${JSON.stringify(r?.unaffected ?? null)}, save ${JSON.stringify(r?.save?.total ?? null)},`
      + ` outcome ${done.outcome(captain) ?? "none"}`);
    h.expect(!!r && !r.unaffected && Number.isFinite(r?.save?.total) && !!done.outcome(captain),
      "check 2: a creature without that immunity rolls its saving throw");
  }
});
