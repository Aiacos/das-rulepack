// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import(
  "./wow-monster-red-dragonflight-dragon-legendary-renewing-flame.json", { with: { type: "json" } })).default;
// The monster is placed from its compendium actor; the feature is its own embedded item
// (Compendium.dnd-world-warcraft.actors.Actor.wowRedDragonfl0G.Item.Fc6wCyvau9CuotiP), used on the placed actor.
const CREATURE = ["Compendium.dnd-world-warcraft.actors.Actor.wowRedDragonfl0G", "wowRedDragonfl0G"];
const ITEM = "Fc6wCyvau9CuotiP";
const ACTIVITY = "H0XZzi5LzbCylEaX";
const ALLY = "mmBanditCaptain0";

// The engine's question (ui/cure.mjs) is a dialog with one button per condition, its action the condition's id.
const PICK = (status) => `const b = document.querySelector('.das-themed [data-action="${status}"]');
  if (!b) return false; b.click(); return true;`;

// covers: a poisoned captain loses Poisoned after the heal with no question; a blinded and deafened one is asked about and loses
// only the condition picked (Deafened). Without the rule both keep every condition: the item's data only grants temporary hit points.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const cast = await h.cast({ dragon: CREATURE }, { near: "Lanceur", disposition: 1 });
  const dragon = cast?.dragon ?? null;
  const allies = dragon ? await h.cast({ sick: ALLY, dazzled: ALLY }, { near: "Cible", disposition: 1 }) : null;
  const { sick, dazzled } = allies ?? {};
  if (!dragon || !sick || !dazzled) { h.expect(false, "the creatures could not be placed"); return; }
  await h.pause(1000);

  // The line is laid over one creature's own squares at a time, nothing consumed; the heal roll is asked for.
  const useOn = async (who) => h.use({ caster: dragon, itemId: ITEM, activityId: ACTIVITY, targets: [who], consume: false,
    rollDamage: true, area: { shape: "rectangle", ...(await ctx.box(who)) } });

  // One listed condition present: it is removed with no question.
  await h.status(sick, "poisoned");
  await h.until(() => h.hasStatus(sick, "poisoned"), 8);
  await useOn(sick);
  const cured = await h.until(async () => !(await h.hasStatus(sick, "poisoned")), 16);
  h.expect(cured, "check 1: the heal ends Poisoned on the targeted creature");

  // Two listed conditions present: the dragon's owner picks one; only that one ends.
  await h.status(dazzled, "blinded");
  await h.status(dazzled, "deafened");
  await h.until(async () => (await h.hasStatus(dazzled, "blinded")) && (await h.hasStatus(dazzled, "deafened")), 8);
  await useOn(dazzled);
  const picked = await h.until(async () => (await h.script(PICK("deafened"))) === true, 20);
  h.log(`question answered: ${picked}`);
  const gone = await h.until(async () => !(await h.hasStatus(dazzled, "deafened")), 16);
  h.expect(picked && gone, "check 2: asked which condition to end, the picked one (Deafened) ends");
  await h.pause(1000);
  h.expect(await h.hasStatus(dazzled, "blinded"), "check 3: the condition not picked (Blinded) stays");
});
