// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./wow-monster-felhound-bonus-drink-magic.json", { with: { type: "json" } })).default;
// The monster is placed from its actor (Compendium.dnd-world-warcraft.actors.Actor.wowFelhoundNi2CR); the feature is its own
// embedded item (Compendium.dnd-world-warcraft.actors.Actor.wowFelhoundNi2CR.Item.ZeD9oOEpevkIRFBq).
const CREATURE = "Compendium.dnd-world-warcraft.actors.Actor.wowFelhoundNi2CR";
const ITEM = "ZeD9oOEpevkIRFBq";
const DRINK = "LJLo5kLoE8zUZFCR";
const MARK = "wow-felhound-drink-magic";
const FOE = "mmBanditCaptain0";
// A cantrip lent to the foe, so that it has a spell to try.
const FIRE_BOLT = "Compendium.dnd-players-handbook.spells.Item.phbsplFireBolt00";
const BOLT_ATTACK = "23hcoYMwc0GUIB6V";

// covers: a foe that fails its save carries the rule's mark; on its own turn its cantrip is stopped by the engine's
// no-spells warning; the mark is gone once the felhound's next turn starts. Without the rule no mark is placed.
export default handWritten(json, async (h) => {
  const cast = await h.cast({ creature: CREATURE }, { near: "Lanceur", disposition: -1 });
  const felhound = cast?.creature;
  const foe = felhound ? await h.target(FOE) : null;
  if (!felhound || !foe) { h.expect(false, "the creatures could not be placed"); return; }
  const boltId = await h.give(foe, FIRE_BOLT, { spell: true });
  await h.pause(1000);
  // A combat with the felhound first: its bonus action, then the foe's own turn.
  if (!(await h.combat(felhound, foe))) return;
  await h.pause(800);

  // The engine's mark of the rule, read on the foe's own actor.
  const marks = async () => Number(await h.script(`return (${h.actorOf(foe)}?.effects ?? [])
    .filter((e) => !e.disabled && e.getFlag("dnd5e-combat", "mark") === ${JSON.stringify(MARK)}).length;`)) || 0;

  // The felhound's feature used on the foe, repeated until the foe fails its save.
  const done = await h.useUntil("failedSave", { caster: felhound, itemId: ITEM, activityId: DRINK, targets: [foe],
    consume: false }, foe);
  const on = !!done && (await h.until(async () => (await marks()) === 1, 8));
  h.expect(on, "check 1: the foe fails its save and carries the rule's mark");
  if (!on) return;
  await h.setHp(foe, 100);

  // The foe's own turn: it tries its cantrip at the felhound, as a player would; the engine's no-spells warning stops it.
  if (!(await h.nextTurn())) return;
  await h.pause(1000);
  const during = await marks();
  await h.script(`canvas.tokens.setTargets([${JSON.stringify(felhound.id)}]); return true;`);
  await h.playerUse({ caster: foe, itemId: boltId, activityId: BOLT_ATTACK });
  const warned = await h.warned("noSpells");
  await h.script("canvas.tokens.setTargets([]); return true;");
  h.log(`mark during the foe's turn: ${during}; no-spells warning seen: ${warned}`);
  h.expect(during === 1 && warned, "check 2: while it carries the mark, the foe's cast is stopped by the engine's no-spells warning");

  // The felhound's next turn: the mark is gone.
  if (!(await h.nextTurn())) return;
  const gone = await h.until(async () => (await marks()) === 0, 10);
  h.log(`mark gone at the felhound's turn: ${gone}`);
  h.expect(gone, "check 3: the mark ends when the felhound starts its next turn");
});
