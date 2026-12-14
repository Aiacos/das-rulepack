// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import(
  "./rhw-monster-vladeska-drakov-legendary-dreadful-impaling.json", { with: { type: "json" } })).default;
// The creature placed from its compendium actor (uuid, then id); the feature is its own embedded item
// (Compendium.dnd-ravenloft-horrors-within.actors.Actor.rhwVladeskaDrako.Item.JWanKcqy1P7GWNKU), used on the placed actor.
const CREATURE = ["Compendium.dnd-ravenloft-horrors-within.actors.Actor.rhwVladeskaDrako", "rhwVladeskaDrako"];
const ITEM = "JWanKcqy1P7GWNKU";
const ACTIVITY = "uhey19tJdLVobmNR";
// One creature on her side, one hostile to her, both under the same area.
const FRIEND = "mmZombie00000000";
const FOE = "mmBanditCaptain0";
// The engine's "creatures of your choice" window for an area: confirmed as offered (the choice it checks in advance).
const CONFIRM = `const b = document.querySelector('.dnd5e-combat-pick [data-action="ok"]');
  if (!b) return false; b.click(); return true;`;

// covers: one area of the Wisdom save laid over a creature friendly to her and a hostile one: the hostile one rolls the save, the
// friendly one is left out (no save). Without the rule the area takes every creature in it, and the friendly one saves too.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const cast = await h.cast({ creature: CREATURE }, { near: "Lanceur", disposition: 1 });
  const creature = cast?.creature ?? null;
  const friendCast = creature ? await h.cast({ friend: FRIEND }, { near: "Cible", disposition: 1 }) : null;
  const foeCast = friendCast ? await h.cast({ foe: FOE }, { near: "Cible", disposition: -1 }) : null;
  const friend = friendCast?.friend ?? null;
  const foe = foeCast?.foe ?? null;
  if (!creature || !friend || !foe) { h.expect(false, "the creatures could not be placed"); return; }
  for (const t of [friend, foe]) await h.setHp(t, 100);
  await h.pause(1000);

  // One rectangle holding both creatures' squares.
  const a = await ctx.box(friend);
  const b = await ctx.box(foe);
  const x = Math.min(a.x, b.x);
  const y = Math.min(a.y, b.y);
  const area = { shape: "rectangle", x, y,
    width: Math.max(a.x + a.width, b.x + b.width) - x, height: Math.max(a.y + a.height, b.y + b.height) - y };

  // The choice window, if the engine opens one, is confirmed while the use runs.
  const confirming = h.until(async () => (await h.script(CONFIRM)) === true, 40);
  const done = await h.use({ caster: creature, itemId: ITEM, activityId: ACTIVITY, targets: [foe], consume: false, area });
  const regionId = done.used?.regionId ?? null;
  if (regionId) ctx.restore(() => ctx.call("delete-scene-object", { type: "Region", objectId: regionId }).catch(() => {}));
  const confirmed = await confirming;
  await h.pause(2500);

  const rFoe = done.of(foe);
  const rFriend = done.of(friend);
  h.log(`choice window confirmed ${confirmed}; foe: outcome ${done.outcome(foe) ?? "none"}, save ${JSON.stringify(rFoe?.save?.total ?? null)};`
    + ` friend: in resolution ${!!rFriend}, unaffected ${JSON.stringify(rFriend?.unaffected ?? null)}, save ${JSON.stringify(rFriend?.save?.total ?? null)}`);
  h.expect(!!rFoe && !rFoe.unaffected && !!done.outcome(foe) && (rFoe?.save?.total ?? null) !== null,
    "check 1: the creature hostile to her in the area rolls the Wisdom save");
  h.expect((!rFriend || !!rFriend.unaffected) && (rFriend?.save?.total ?? null) === null
    && !(await h.hasStatus(friend, "frightened")),
    "check 2: the creature on her side in the area makes no save and is not frightened");
});
