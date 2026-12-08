// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import(
  "./wow-monster-nightmare-corrupted-green-dragon-legendary-dream-banishment.json", { with: { type: "json" } })).default;
// The dragon is placed from its compendium actor (actorUuid); the feature is its own embedded item (the id at the end of the
// item uuid Compendium.dnd-world-warcraft.actors.Actor.wowDragonNightbH.Item.xN5dSw3vx1VdDt85), used on the placed actor.
const CREATURE = "Compendium.dnd-world-warcraft.actors.Actor.wowDragonNightbH";
const ITEM = "xN5dSw3vx1VdDt85";
const ACTIVITY = "gdr7uHcSfGVCJwOq";
const FOE = "mmBanditCaptain0";

// covers: the legendary save, used on the foe's turn until the foe fails it, hides the foe's token and combatant; when the
// dragon's next turn starts the foe is visible again on the square it left.
export default handWritten(json, async (h) => {
  const cast = await h.cast({ dragon: CREATURE }, { near: "Lanceur", disposition: -1 });
  const dragon = cast?.dragon;
  const others = dragon ? await h.cast({ foe: FOE }, { near: "Cible", disposition: 1 }) : null;
  const foe = others?.foe;
  if (!dragon || !foe) { h.expect(false, "the creatures could not be placed"); return; }
  await h.pause(1000);
  // The dragon first in initiative; the legendary use comes on the foe's turn, as at the table.
  if (!(await h.combat(dragon, foe))) return;
  const turnOf = () => h.script("return game.combat?.combatant?.tokenId ?? null;");
  for (let k = 0; k < 2 && (await turnOf()) !== foe.id; k++) await h.nextTurn();
  if ((await turnOf()) !== foe.id) { h.expect(false, "the turn never came to the foe"); return; }

  const home = await h.ctx.position(foe);
  const seen = () => h.script(`const t = canvas.scene.tokens.get(${JSON.stringify(foe.id)});
    const c = game.combat?.combatants.find((x) => x.tokenId === t.id);
    return { hidden: t.hidden === true, combatantHidden: c?.hidden === true, x: t._source.x, y: t._source.y };`);

  // The foe fails the save: token and combatant are hidden (the item alone only sets Incapacitated).
  const use = { caster: dragon, itemId: ITEM, activityId: ACTIVITY, targets: [foe], consume: false };
  const failed = await h.useUntil("failedSave", use, foe);
  if (!failed) return;   // fewer checks than declared: the stamp is withheld
  const gone = await h.until(async () => (await seen()).hidden, 10);
  const away = await seen();
  h.log(`after the failed save: ${JSON.stringify(away)}, Incapacitated ${await h.hasStatus(foe, "incapacitated")}`);
  h.expect(gone && away.combatantHidden, "check 1: the foe that failed the save is taken off the battlefield");
  if (!gone) return;

  // The dragon's next turn starts: the effect ends and the foe stands again where it was.
  await h.nextTurn();
  const now = await turnOf();
  const back = await h.until(async () => !(await seen()).hidden, 12);
  const after = await seen();
  h.log(`turn now: ${now} (dragon ${dragon.id}); foe ${JSON.stringify(after)} (it stood at ${home.x},${home.y})`);
  h.expect(now === dragon.id && back && !after.combatantHidden && after.x === home.x && after.y === home.y,
    "check 2: at the dragon's next turn start the foe is back on the square it left");
});
