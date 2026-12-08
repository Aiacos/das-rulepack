// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import(
  "./wow-monster-baron-silverlaine-legendary-odos-blinding-shadows.json", { with: { type: "json" } })).default;
// The baron placed from his compendium actor (actorUuid); the feature is his own embedded item (the id at the end of the item
// uuid), used on the placed actor.
const CREATURE = "Compendium.dnd-world-warcraft.actors.Actor.wowBaronSilverTi";
const ITEM = "lsj5VcvkX5og6qge";
const ACTIVITY = "FMyBw1jnWFyh9ldh";
const FOE = "mmBanditCaptain0";
// covers: the legendary save is used on the foe's turn until the foe fails it; the foe is then Blinded (the item's data places
// nothing: its effect id is missing), still Blinded when the baron's next turn starts, and no longer once that turn has ended.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const cast = await h.cast({ baron: CREATURE }, { near: "Lanceur", disposition: -1 });
  const baron = cast?.baron;
  const others = baron ? await h.cast({ foe: FOE }, { near: "Cible", disposition: 1 }) : null;
  const foe = others?.foe;
  if (!baron || !foe) { h.expect(false, "the creatures could not be placed"); return; }
  await h.pause(1000);
  // The baron acts first; the legendary action is taken at the end of the foe's turn, as the table would.
  if (!(await h.combat(baron, foe))) return;
  const turnOf = () => h.script("return game.combat?.combatant?.tokenId ?? null;");
  for (let k = 0; k < 2 && (await turnOf()) !== foe.id; k++) await h.nextTurn();
  if ((await turnOf()) !== foe.id) { h.expect(false, "the turn never came to the foe"); return; }

  const use = { caster: baron, itemId: ITEM, activityId: ACTIVITY, targets: [foe], consume: false };
  const done = await h.useUntil("failedSave", use, foe);
  if (!done) return;   // fewer checks than declared: the stamp is withheld
  await h.pause(2500);
  const blinded = await h.hasStatus(foe, "blinded");
  h.log(`after the failed save: blinded ${blinded}, hit points ${await h.hp(foe)}`);
  h.expect(blinded, "check 1: the foe that failed the save is Blinded");

  // The baron's next turn starts: the condition holds until that turn ends.
  await h.nextTurn();
  h.log(`turn now: ${await turnOf()} (baron ${baron.id})`);
  h.expect((await turnOf()) === baron.id && (await h.hasStatus(foe, "blinded")),
    "check 2: the foe is still Blinded when the baron's next turn starts");

  // The baron's turn ends: the condition is gone.
  await h.nextTurn();
  await h.pause(1500);
  const left = await h.until(async () => !(await h.hasStatus(foe, "blinded")), 8);
  h.expect(left, "check 3: the Blinded condition ends when the baron's next turn ends");
});
