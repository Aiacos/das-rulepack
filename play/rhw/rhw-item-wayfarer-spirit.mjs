// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./rhw-item-wayfarer-spirit.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.dnd-ravenloft-horrors-within.options.Item.rhwCSWayfarerSqp";
const UNLEASH = "S9wz3vDcw2Zvg9Th";
const EFFECT = "n1cJ8q0VgbbetTM7";

// covers: the spirit unleashed on the bard gives temporary hit points and its speed effect; the effect stays while some of
// them are left, and ends once they are all gone.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const bearer = await h.caster();
  if (!bearer) { h.expect(false, "the caster could not be found"); return; }
  const actor = h.actorOf(bearer);
  // The item's healing reads the Bard's die and level: one Bard level for the run, found by its identifier in the
  // Player's Handbook classes (the class lent, then taken back by the runner).
  const bard = await h.script(`const p = game.packs.get("dnd-players-handbook.classes");
    if (!p) return null; const idx = await p.getIndex({ fields: ["system.identifier"] });
    return idx.find((e) => e.type === "class" && e.system?.identifier === "bard")?.uuid ?? null;`);
  if (!bard) { h.expect(false, "no Bard class in the Player's Handbook compendium"); return; }
  await h.give(bearer, bard);
  const itemId = await h.give(bearer, ITEM);
  await h.pause(1000);
  // The name of the item's own effect, read before the use (the consumable may be spent and removed by it).
  const name = await h.script(`return ${actor}.items.get(${JSON.stringify(itemId)})?.effects.get(${JSON.stringify(EFFECT)})?.name ?? null;`);
  const temp = () => h.script(`return ${actor}?.system?.attributes?.hp?.temp ?? 0;`);
  const setTemp = (n) => h.script(`await ${actor}.update({ "system.attributes.hp.temp": ${Number(n) || 0} }); return true;`);
  // No temporary hit points before the use (what the bearer had is put back at the end).
  const tempWas = await temp();
  ctx.restore(() => setTemp(tempWas).catch(() => {}));
  await setTemp(0);
  await h.pause(800);

  const placed = await h.fresh(bearer);
  const spirit = async () => (await placed()).filter((e) => e.name === name);
  // The spirit unleashed on the bard itself, as a player would: its use spent.
  // The activity is a heal with no attack or save: its roll is asked for, or the resolution never settles.
  const used = await ctx.use({ tokenId: bearer.id, itemId, activityId: UNLEASH, targetTokenIds: [bearer.id], rollDamage: true });
  if (used?.usageMessageId) await ctx.settle(used.usageMessageId).catch(() => null);
  const on = await h.until(async () => (await spirit()).length === 1 && (await temp()) > 0, 16);
  const gained = await temp();
  h.log(`effect name: ${name}, used: ${used?.used !== false}, temporary hit points: ${gained}, effects: ${(await spirit()).length}`);
  h.expect(!!name && on && gained > 0, "check 1: the spirit gives temporary hit points and places its effect on the target");
  if (!on) return;

  // Some temporary hit points lost, some left: the effect stays.
  // (One Bard level heals at least 2: a d6 plus 1.)
  await setTemp(Math.max(1, gained - 1));
  await h.pause(3000);
  const kept = (await spirit()).length;
  h.log(`temporary hit points lowered to ${await temp()}: effects ${kept}`);
  h.expect(kept === 1 && (await temp()) > 0, "check 2: while some temporary hit points are left the effect stays");

  // The last of them gone: the effect ends.
  await setTemp(0);
  const off = await h.until(async () => (await spirit()).length === 0, 16);
  h.log(`temporary hit points at ${await temp()}: effects ${(await spirit()).length}`);
  h.expect(off, "check 3: once the temporary hit points are all gone the effect ends");
});
