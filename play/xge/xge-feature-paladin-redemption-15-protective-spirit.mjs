// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./xge-feature-paladin-redemption-15-protective-spirit.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.world.ddb-base-world-ddb-classes.Item.ZNMUAGgAtjhMp3Ww";
// One paladin level for the run, so that the heal's formula has a paladin level to read (as Undying Sentinel's scenario).
const CLASS = "Compendium.dnd-players-handbook.classes.Item.phbpdnPaladin000";
const FOE = "mmBanditCaptain0";

// covers: low on hit points, the bearer heals by itself as its turn ends; above half, or Incapacitated, it does not.
export default handWritten(json, async (h) => {
  const caster = await h.caster();
  const foe = await h.target(FOE);
  if (!caster || !foe) { h.expect(false, "the creatures could not be placed"); return; }
  const actor = h.actorOf(caster);
  await h.give(caster, CLASS);
  await h.give(caster, ITEM);
  await h.pause(1000);
  const level = Number(await h.script(`return ${actor}?.getRollData()?.classes?.paladin?.levels ?? 0;`)) || 0;
  const max = Number(await h.script(`const hp = ${actor}?.system.attributes.hp; return hp?.effectiveMax ?? hp?.max ?? 0;`)) || 0;
  if (!(level >= 1) || !(max >= 6)) { h.expect(false, `no paladin level (${level}) or too few hit points (${max})`); return; }
  if (!(await h.combat(caster, foe))) return;

  // Check 1: at 1 hit point, the caster's own turn ends: the item's heal plays on the caster.
  await h.setHp(caster, 1);
  await h.nextTurn();
  await h.until(async () => (await h.hp(caster)) > 1, 16);
  const healed = (await h.hp(caster)) - 1;
  h.log(`paladin level ${level}, max ${max}: at 1 hit point, the turn's end gives ${healed}`);
  h.expect(healed >= 1 + Math.floor(level / 2) && healed <= 6 + Math.ceil(level / 2),
    "check 1: below half its hit points, the bearer regains the heal's roll as its turn ends");

  // Check 2: above half its hit points (and below its maximum), the end of its turn gives nothing.
  const above = Math.min(max - 1, Math.floor(max / 2) + 1);
  if (!(await h.casterTurn(caster))) { h.expect(false, "check 2: the caster's turn never came back"); return; }
  await h.setHp(caster, above);
  await h.nextTurn();
  await h.pause(4000);
  const kept = await h.hp(caster);
  h.log(`above half: ${above} -> ${kept}`);
  h.expect(kept === above, "check 2: above half its hit points, the bearer regains nothing as its turn ends");

  // Check 3: low again but Incapacitated, the end of its turn gives nothing.
  if (!(await h.casterTurn(caster))) { h.expect(false, "check 3: the caster's turn never came back"); return; }
  await h.setHp(caster, 1);
  await h.status(caster, "incapacitated");
  await h.pause(1000);
  await h.nextTurn();
  await h.pause(4000);
  const still = await h.hp(caster);
  h.log(`incapacitated at 1 hit point: 1 -> ${still}`);
  h.expect(still === 1, "check 3: an Incapacitated bearer regains nothing as its turn ends");
});
