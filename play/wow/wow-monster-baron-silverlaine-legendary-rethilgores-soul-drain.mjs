// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import(
  "./wow-monster-baron-silverlaine-legendary-rethilgores-soul-drain.json", { with: { type: "json" } })).default;
// The baron is placed from his compendium actor (actorUuid); the feature is his own embedded item (the id at the end of the
// item uuid Compendium.dnd-world-warcraft.actors.Actor.wowBaronSilverTi.Item.AvEMBS8JNvtJWPWA), used on the placed actor.
const CREATURE = "Compendium.dnd-world-warcraft.actors.Actor.wowBaronSilverTi";
const ITEM = "AvEMBS8JNvtJWPWA";
const ACTIVITY = "ft85Zm9QSaIfIl7I";
const FOE = "mmBanditCaptain0";

// covers: the legendary save, used on the foe's turn until the foe fails it, leaves the foe Restrained (the item's own data
// places nothing), still Restrained as the baron's next turn starts, and free of it once that turn has ended.
export default handWritten(json, async (h) => {
  const cast = await h.cast({ baron: CREATURE }, { near: "Lanceur", disposition: -1 });
  const baron = cast?.baron;
  const others = baron ? await h.cast({ foe: FOE }, { near: "Cible", disposition: 1 }) : null;
  const foe = others?.foe;
  if (!baron || !foe) { h.expect(false, "the creatures could not be placed"); return; }
  await h.pause(1000);
  // The baron first in initiative; the legendary use comes on the foe's turn, as at the table.
  if (!(await h.combat(baron, foe))) return;
  const turnOf = () => h.script("return game.combat?.combatant?.tokenId ?? null;");
  for (let k = 0; k < 2 && (await turnOf()) !== foe.id; k++) await h.nextTurn();
  if ((await turnOf()) !== foe.id) { h.expect(false, "the turn never came to the foe"); return; }

  const use = { caster: baron, itemId: ITEM, activityId: ACTIVITY, targets: [foe], consume: false };
  const done = await h.useUntil("failedSave", use, foe);
  if (!done) return;   // fewer checks than declared: the stamp is withheld
  await h.pause(2500);
  const held = await h.hasStatus(foe, "restrained");
  h.log(`after the failed save: restrained ${held}, hit points ${await h.hp(foe)}`);
  h.expect(held, "check 1: the foe that failed the save is Restrained");

  // The baron's next turn starts: the condition is still there.
  await h.nextTurn();
  const now = await turnOf();
  h.log(`turn now: ${now} (baron ${baron.id})`);
  h.expect(now === baron.id && (await h.hasStatus(foe, "restrained")),
    "check 2: the foe is still Restrained when the baron's next turn starts");

  // The baron's turn ends: the condition is lifted.
  await h.nextTurn();
  await h.pause(1500);
  const freed = await h.until(async () => !(await h.hasStatus(foe, "restrained")), 8);
  h.expect(freed, "check 3: the Restrained condition ends when the baron's next turn ends");
});
