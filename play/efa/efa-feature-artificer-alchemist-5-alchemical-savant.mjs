// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./efa-feature-artificer-alchemist-5-alchemical-savant.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.dnd-forge-artificer.options.Item.efaalcAlchemical";
const FIRE_BOLT = "Compendium.dnd-players-handbook.spells.Item.phbsplFireBolt00";
const BOLT_ATTACK = "23hcoYMwc0GUIB6V";
const MIND_SLIVER = "Compendium.dnd-players-handbook.spells.Item.phbsplMindSliver";
const SLIVER = "pIHrgeAoBDsA7vv8";
const ORB = "Compendium.dnd-players-handbook.spells.Item.phbsplChromaticO";
const ORB_ATTACK = "dnd5eactivity000";
const FOE = "mmBanditCaptain0";
const IDENTIFIER = "alchemical-savant";
// Intelligence 18 for the run: a modifier of 4.
const INT = 18;
const MOD = 4;

// A page script: the rolls of the damage message that follows a usage message (or the last damage message), each with its
// total, its type and the engine's bonus mark (the key of the declaration that pushed it).
const ROLLS = (usageId) => `const all = game.messages.contents.filter((x) => x.type === "damage");
  const m = all.filter((x) => x.system?.origin === ${JSON.stringify(usageId)}
    || x.flags?.dnd5e?.originatingMessage === ${JSON.stringify(usageId)}).at(-1) ?? all.at(-1);
  return (m?.rolls ?? []).map((r) => ({ total: r.total, type: r.options?.type ?? null,
    bonus: r.options?.["dnd5e-combat"]?.bonusPart ?? null }));`;

// covers: a fire cantrip that hits gets one extra fire roll equal to the Intelligence modifier; a psychic cantrip gets none;
// a spell listing several of the three types gets it once.
export default handWritten(json, async (h) => {
  const caster = await h.caster();
  const foe = await h.target(FOE);
  if (!caster || !foe) { h.expect(false, "the creatures could not be placed"); return; }
  const actor = h.actorOf(caster);
  await h.give(caster, ITEM);
  const boltId = await h.give(caster, FIRE_BOLT, { spell: true });
  const sliverId = await h.give(caster, MIND_SLIVER, { spell: true });
  const orbId = await h.give(caster, ORB, { spell: true });
  await h.pause(1000);

  // The caster's Intelligence set for the run, put back at the end.
  const was = await h.script(`return ${actor}.system.abilities.int.value;`);
  h.ctx.restore(() => h.script(`await ${actor}.update({ "system.abilities.int.value": ${Number(was) || 10} }); return true;`)
    .catch(() => {}));
  await h.script(`await ${actor}.update({ "system.abilities.int.value": ${INT} }); return true;`);
  await h.pause(500);

  const savant = (rolls) => (rolls ?? []).filter((r) => r.bonus === IDENTIFIER);

  // 1. Fire Bolt until it hits: its damage carries the feature's fire part, equal to the modifier.
  const hit = await h.useUntil("hit", { caster, itemId: boltId, activityId: BOLT_ATTACK, targets: [foe], consume: false }, foe);
  if (!hit) return;
  await h.pause(1500);
  const boltRolls = await h.script(ROLLS(hit.used.usageMessageId));
  h.log(`fire bolt rolls: ${JSON.stringify(boltRolls)}`);
  const fireParts = savant(boltRolls);
  h.expect(fireParts.length === 1 && fireParts[0].type === "fire" && fireParts[0].total === MOD,
    `check 1: the hitting fire cantrip carries one extra fire part of ${MOD} from the feature`);

  // 2. Mind Sliver until the save fails: psychic damage gets no part from the feature.
  const failed = await h.useUntil("failedSave", { caster, itemId: sliverId, activityId: SLIVER, targets: [foe], consume: false }, foe);
  if (!failed) return;
  await h.pause(1500);
  const sliverRolls = await h.script(ROLLS(failed.used.usageMessageId));
  h.log(`mind sliver rolls: ${JSON.stringify(sliverRolls)}`);
  h.expect(Array.isArray(sliverRolls) && sliverRolls.length > 0 && savant(sliverRolls).length === 0,
    "check 2: a psychic cantrip's damage gets no part from the feature");

  // 3. Chromatic Orb, whose one damage part lists acid, fire and poison among its types: one roll of the spell gets the bonus, once.
  const orb = await h.useUntil("hit", { caster, itemId: orbId, activityId: ORB_ATTACK, targets: [foe], consume: false }, foe);
  if (!orb) return;
  await h.pause(1500);
  const orbRolls = await h.script(ROLLS(orb.used.usageMessageId));
  h.log(`chromatic orb rolls: ${JSON.stringify(orbRolls)}`);
  h.expect(savant(orbRolls).length === 1 && savant(orbRolls)[0].total === MOD,
    "check 3: a spell that lists several of the three types gets the feature's part once, not once per type");
});
