// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./rhw-monster-ebonbane-action-possess-dead.json", { with: { type: "json" } })).default;
// The monster is placed from its compendium actor (uuid first, bare id second, as the played monster scenarios do); the
// feature is its own embedded item, the id at the end of the input's item uuid
// (Compendium.dnd-ravenloft-horrors-within.actors.Actor.rhwEbonbane00000.Item.A21ssYMMajuZx0yn).
const CREATURE = ["Compendium.dnd-ravenloft-horrors-within.actors.Actor.rhwEbonbane00000", "rhwEbonbane00000"];
const ITEM = "A21ssYMMajuZx0yn";
const BOOST = "cGXRIhshwXz6mAtb";   // the heal activity: temporary hit points and the speed effect, on the sword itself
const EFFECT = "8aaQ2r7xhJt54qac";  // the item's speed effect (its copy is what the heal activity places)
const FOE = "mmBanditCaptain0";

// covers: the boost activity places the speed effect on the sword; a wound that leaves it above 0 HP keeps it; dropping to
// 0 HP removes it. Without the rule the effect would outlast the sword's fall.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const cast = await h.cast({ sword: CREATURE }, { near: "Lanceur", disposition: -1 });
  const sword = cast?.sword ?? null;
  const other = sword ? await h.cast({ foe: FOE }, { near: "Cible", disposition: 1 }) : null;
  const foe = other?.foe ?? null;
  if (!sword || !foe) { h.expect(false, "the creatures could not be placed"); return; }
  await h.pause(1000);
  const actor = h.actorOf(sword);

  // The name of the item's own effect, read on the placed monster's own item.
  const name = await h.script(`return ${actor}?.items.get(${JSON.stringify(ITEM)})?.effects.get(${JSON.stringify(EFFECT)})?.name ?? null;`);
  if (!name) { h.expect(false, "the item's speed effect could not be read"); return; }
  const temp = () => h.script(`return ${actor}?.system?.attributes?.hp?.temp ?? 0;`);
  const setTemp = (n) => h.script(`await ${actor}.update({ "system.attributes.hp.temp": ${Number(n) || 0} }); return true;`);
  const tempWas = await temp();
  ctx.restore(() => setTemp(tempWas).catch(() => {}));
  await setTemp(0);
  await h.hpThroughActor(sword, Math.max(30, Number(await h.hp(sword)) || 30));
  await h.pause(800);

  // The boost on the sword itself (a heal with no attack or save: its roll is asked for, or it never settles).
  const placed = await h.fresh(sword);
  const boost = async () => (await placed()).filter((e) => e.name === name);
  const used = await ctx.use({ tokenId: sword.id, itemId: ITEM, activityId: BOOST, targetTokenIds: [sword.id], consume: false, rollDamage: true });
  if (used?.usageMessageId) await ctx.settle(used.usageMessageId).catch(() => null);
  const on = await h.until(async () => (await boost()).length === 1, 16);
  h.log(`effect name: ${name}, used: ${used?.used !== false}, effects: ${(await boost()).length}, temporary hit points: ${await temp()}`);
  h.expect(on, "check 1: the boost activity places the speed effect on the sword");
  if (!on) return;
  // The temporary hit points are cleared so that the next hit point writes reach the sword's own hit points.
  await setTemp(0);
  await h.pause(800);

  // Wounded but still standing: the effect stays.
  await h.hpThroughActor(sword, 10);
  await h.pause(3000);
  const kept = (await boost()).length;
  h.log(`sword at ${await h.hp(sword)} HP: effects ${kept}`);
  h.expect(kept === 1, "check 2: a wound that leaves the sword above 0 HP keeps the speed effect");

  // Down to 0 HP: the effect ends.
  await h.hpThroughActor(sword, 0);
  const off = await h.until(async () => (await boost()).length === 0, 16);
  h.log(`sword at ${await h.hp(sword)} HP: effects ${(await boost()).length}`);
  h.expect(off, "check 3: at 0 HP the sword loses the speed effect");
});
