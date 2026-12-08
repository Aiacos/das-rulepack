// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./tce-option-mind-sharpener.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.dnd-tashas-cauldron.tcoe-character-options.Item.tcoeMindSharpene";
// The infusion's own activity and effect; its reaction is a rider, copied onto the infused item under a new id.
const ENCHANT = "z9nkkxNNJW8Y4rrf";
const PROFILE = "zH5Gl333ih7R3ILU";
const ARMOR = "Studded Leather Armor";
// A concentration spell cast at a foe, as in the pack's played Boon of Revelry scenario.
const SPELL = "Compendium.dnd-players-handbook.spells.Item.phbsplOttosIrres";
const CAST = "DonYhtwZ56TnAk3B";
const FOE = "mmBanditCaptain0";
// A Concentration save DC no Constitution save reaches: every roll against it fails, nothing left to chance.
const DC = 35;

// covers: an armor infused with Mind Sharpener; a failed Concentration save of its wearer offers the Sharpen activity; taken, one charge is spent and the spell holds; with no
// charge left, the next failed save asks nothing and the concentration ends.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const caster = await h.caster();
  const foe = await h.target(FOE);
  if (!caster || !foe) { h.expect(false, "the creatures could not be placed"); return; }
  const actor = h.actorOf(caster);
  const itemId = await h.give(caster, ITEM);
  const spellId = await h.give(caster, SPELL, { spell: true });
  await h.setHp(foe, 100);
  await h.pause(1000);

  // The caster's concentration effects on the lent spell (dnd5e's flag, as the engine reads it).
  const CONC = `const a = ${actor};
    return (a?.effects?.contents ?? []).filter((e) => e.statuses?.has?.("concentrating")).filter((e) => {
      const d = e.getFlag("dnd5e", "item") ?? {}; return (d.id === ${JSON.stringify(spellId)}) || (d.data?._id === ${JSON.stringify(spellId)});
    }).map((e) => e.id);`;
  // An armor of the system's own pack, worn by the caster and infused through dnd5e's own method.
  const armorUuid = await h.script(`const p = game.packs.get("dnd5e.items");
    return (await p.getIndex()).find((e) => e.name === ${JSON.stringify(ARMOR)})?.uuid ?? null;`);
  const armorId = armorUuid ? await h.give(caster, armorUuid) : null;
  if (!armorId) { h.expect(false, "the armor to infuse could not be lent"); return; }
  const infused = await h.script(`const a = ${actor}; const armor = a.items.get(${JSON.stringify(armorId)});
    await armor.update({ "system.equipped": true });
    const act = a.items.get(${JSON.stringify(itemId)})?.system.activities.get(${JSON.stringify(ENCHANT)});
    await act.applyEnchantment(${JSON.stringify(PROFILE)}, armor, {});
    await new Promise((r) => setTimeout(r, 2000));
    return armor.system.activities.find((x) => x.type === "utility" && x.flags?.dnd5e?.dependentOn)?.id ?? null;`);
  h.log(`armor infused, the reaction's copy on it: ${infused}`);
  h.expect(!!infused, "check 0: the infusion puts its reaction on the armor");
  if (!infused) return;
  const sharpen = `${actor}.items.get(${JSON.stringify(armorId)})?.system.activities.get(${JSON.stringify(infused)})`;
  const usesOf = () => h.script(`const u = ${sharpen}?.uses; return u ? { spent: u.spent ?? 0, max: Number(u.max) || 0 } : null;`);
  const setSpent = (n) => h.script(`const a = ${sharpen}; if (!a) return false;
    await a.update({ "uses.spent": ${Number(n)} }); return true;`);
  // One Concentration save against DC, not awaited: the engine's question comes once the failed roll is posted.
  const rollSave = () => h.script(`${actor}.rollConcentration({ target: ${DC} }, { configure: false }); return true;`);

  const cast = await h.use({ caster, itemId: spellId, activityId: CAST, targets: [foe] });
  let conc = [];
  await h.until(async () => (conc = (await h.script(CONC)) ?? []).length > 0, 12);
  h.log(`cast: foe ${cast.outcome(foe) ?? "no outcome"}, concentration ${JSON.stringify(conc)}`);
  h.expect(conc.length === 1, "check 1: the caster concentrates on the lent spell");
  if (conc.length !== 1) return;
  const held = conc[0];

  // First failed save, with every charge there: options of the question are 0 "No", 1 succeed.
  await setSpent(0);
  await h.pause(500);
  const before = await usesOf();
  await rollSave();
  const asked = await h.answer(1, 30);
  h.log(`Sharpen uses before ${JSON.stringify(before)}, question answered: ${asked}`);
  h.expect(asked, "check 2: the failed Concentration save opens the Mind Sharpener question");
  await h.until(async () => ((await usesOf())?.spent ?? 0) === 1, 16);
  await h.pause(3000);
  const after = await usesOf();
  const kept = (await h.script(CONC)) ?? [];
  h.log(`Sharpen uses after ${JSON.stringify(after)}, concentration ${JSON.stringify(kept)} (held ${held})`);
  h.expect(kept.length === 1 && kept[0] === held, "check 3: the save counts as made and the concentration stays");
  h.expect(before?.spent === 0 && after?.spent === 1, "check 4: one charge of the Sharpen activity is spent");

  // No charge left: the next failed save asks nothing and the engine ends the concentration.
  await setSpent(Number(after?.max) || 4);
  await h.pause(800);
  await rollSave();
  const askedAgain = await h.answer(1, 10);
  await h.until(async () => ((await h.script(CONC)) ?? []).length === 0, 16);
  const left = (await h.script(CONC)) ?? [];
  h.log(`with no charge: question ${askedAgain}, concentration ${JSON.stringify(left)}`);
  h.expect(!askedAgain, "check 5: with every charge spent, a failed Concentration save brings no question");
  h.expect(left.length === 0, "check 6: that failed save ends the concentration");
});
