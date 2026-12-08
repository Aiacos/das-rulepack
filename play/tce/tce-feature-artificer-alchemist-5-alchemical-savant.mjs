// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./tce-feature-artificer-alchemist-5-alchemical-savant.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.dnd-tashas-cauldron.tcoe-character-options.Item.tcoealcAlchemica";
// The spells and activities the played Forge of the Artificer scenario of this feature uses.
const FIRE_BOLT = "Compendium.dnd-players-handbook.spells.Item.phbsplFireBolt00";
const BOLT_ATTACK = "23hcoYMwc0GUIB6V";
const ORB = "Compendium.dnd-players-handbook.spells.Item.phbsplChromaticO";
const ORB_ATTACK = "dnd5eactivity000";
const FOE = "mmBanditCaptain0";
// The engine marks a bonus part with the key of its declaration: the identifier the rule is registered under (this one, or
// its edition-scoped form).
const IDENTIFIER = "alchemical-savant";
// Intelligence 18 for the run: a modifier of 4.
const INT = 18;
const MOD = 4;

// A page script: the rolls of the damage message that follows a usage message (or the last damage message), each with its
// total, its type and the engine's bonus mark.
const ROLLS = (usageId) => `const all = game.messages.contents.filter((x) => x.type === "damage");
  const m = all.filter((x) => x.system?.origin === ${JSON.stringify(usageId)}
    || x.flags?.dnd5e?.originatingMessage === ${JSON.stringify(usageId)}).at(-1) ?? all.at(-1);
  return (m?.rolls ?? []).map((r) => ({ total: r.total, type: r.options?.type ?? null,
    bonus: r.options?.["dnd5e-combat"]?.bonusPart ?? null }));`;

// covers: a fire cantrip filed as an Artificer spell that hits gets one extra fire part equal to the Intelligence modifier;
// the same cantrip filed as a Wizard spell gets none; a spell listing several of the types gets the part once.
export default handWritten(json, async (h) => {
  const caster = await h.caster();
  const foe = await h.target(FOE);
  if (!caster || !foe) { h.expect(false, "the creatures could not be placed"); return; }
  const actor = h.actorOf(caster);
  await h.give(caster, ITEM);
  const boltId = await h.give(caster, FIRE_BOLT, { spell: true });
  const orbId = await h.give(caster, ORB, { spell: true });
  await h.pause(1000);

  // The caster's Intelligence set for the run, put back at the end.
  const was = await h.script(`return ${actor}.system.abilities.int.value;`);
  h.ctx.restore(() => h.script(`await ${actor}.update({ "system.abilities.int.value": ${Number(was) || 10} }); return true;`)
    .catch(() => {}));
  await h.script(`await ${actor}.update({ "system.abilities.int.value": ${INT} }); return true;`);

  // Each spell's class for the run, put back at the end.
  for (const id of [boltId, orbId]) {
    const old = await h.script(`return ${actor}.items.get(${JSON.stringify(id)})?.system.sourceClass ?? "";`);
    h.ctx.restore(() => h.script(`await ${actor}.items.get(${JSON.stringify(id)})?.update({ "system.sourceClass":
      ${JSON.stringify(String(old ?? ""))} }); return true;`).catch(() => {}));
  }
  const fileAs = (id, cls) => h.script(`await ${actor}.items.get(${JSON.stringify(id)})?.update({ "system.sourceClass":
    ${JSON.stringify(cls)} }); return true;`);
  await h.pause(500);

  const savant = (rolls) => (rolls ?? []).filter((r) => String(r.bonus ?? "").endsWith(IDENTIFIER));

  // 1. Fire Bolt filed as an Artificer spell, until it hits: one fire part from the feature, equal to the modifier.
  await fileAs(boltId, "artificer");
  await h.pause(500);
  const hit = await h.useUntil("hit", { caster, itemId: boltId, activityId: BOLT_ATTACK, targets: [foe], consume: false }, foe);
  if (!hit) return;
  await h.pause(1500);
  const artificerRolls = await h.script(ROLLS(hit.used.usageMessageId));
  h.log(`fire bolt as an Artificer spell: ${JSON.stringify(artificerRolls)}`);
  const parts = savant(artificerRolls);
  h.expect(parts.length === 1 && parts[0].type === "fire" && parts[0].total === MOD,
    `check 1: a hitting fire cantrip filed as an Artificer spell carries one extra fire part of ${MOD}`);

  // 2. The same cantrip filed as a Wizard spell: no part from the feature.
  await fileAs(boltId, "wizard");
  await h.pause(500);
  const wizardHit = await h.useUntil("hit", { caster, itemId: boltId, activityId: BOLT_ATTACK, targets: [foe], consume: false }, foe);
  if (!wizardHit) return;
  await h.pause(1500);
  const wizardRolls = await h.script(ROLLS(wizardHit.used.usageMessageId));
  h.log(`fire bolt as a Wizard spell: ${JSON.stringify(wizardRolls)}`);
  h.expect(Array.isArray(wizardRolls) && wizardRolls.length > 0 && savant(wizardRolls).length === 0,
    "check 2: the same cantrip filed as a Wizard spell gets no part from the feature");

  // 3. Chromatic Orb filed as an Artificer spell (its damage lists acid, fire and poison among its types): the part comes once.
  await fileAs(orbId, "artificer");
  await h.pause(500);
  const orb = await h.useUntil("hit", { caster, itemId: orbId, activityId: ORB_ATTACK, targets: [foe], consume: false }, foe);
  if (!orb) return;
  await h.pause(1500);
  const orbRolls = await h.script(ROLLS(orb.used.usageMessageId));
  h.log(`chromatic orb rolls: ${JSON.stringify(orbRolls)}`);
  h.expect(savant(orbRolls).length === 1 && savant(orbRolls)[0].total === MOD,
    "check 3: a spell listing several of the types gets the feature's part once, not once per type");
});
