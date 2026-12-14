// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./wow-item-doomhammer.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.dnd-world-warcraft.items.Item.wowDoomhammer000";
const PACK = "Compendium.dnd-players-handbook.classes.Item";
const CLASS = `${PACK}.phbbrbBarbarian0`;
const RAGE = `${PACK}.phbbrbRage000000`;
const ACTIVATE = "dnd5eactivity000";

// covers: the bearer's walking speed is unchanged out of Rage, doubled once a Rage starts, and back when the Rage ends.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const bearer = await h.caster();
  if (!bearer) { h.expect(false, "the arena's caster is missing"); return; }
  const actor = h.actorOf(bearer);
  await ctx.ensureItem(bearer, CLASS, { system: { levels: 3 } });
  const rageId = await h.give(bearer, RAGE);
  const itemId = await h.give(bearer, ITEM);
  // Held: the hammer equipped for the run (the lent copy is removed afterwards).
  await h.script(`await ${actor}.items.get(${JSON.stringify(itemId)})?.update({ "system.equipped": true }); return true;`);
  await h.pause(1500);
  const walk = async () => Number(await h.script(`return ${actor}?.system.attributes.movement.walk ?? null;`));
  const base = await walk();
  const placed = await h.fresh(bearer);
  const idOf = (e) => e._id ?? e.id;
  const fromHammer = async () => (await placed()).filter((e) => String(e?.origin ?? "").includes(`Item.${itemId}`));

  // The Rage has nothing for the engine to resolve: it is entered as the player would, and its effect waited for.
  await h.script(`${actor}.items.get(${JSON.stringify(rageId)}).system.activities`
    + `.get(${JSON.stringify(ACTIVATE)}).use({ consume: false }, { configure: false }); return true;`);
  const raging = await h.until(async () => (await placed()).some((e) => !String(e?.origin ?? "").includes(`Item.${itemId}`)), 16);
  const winds = await h.until(async () => (await fromHammer()).length === 1, 16);
  const doubled = await walk();
  h.log(`raging: ${raging}, walk before ${base}, in Rage ${doubled}, hammer effects ${(await fromHammer()).length}`);
  h.expect(raging && winds, "check 1: entering Rage puts the hammer's speed effect on the bearer");
  h.expect(base > 0 && doubled === 2 * base, "check 2: in Rage the bearer's walking speed is doubled");

  // The Rage ends (its effects removed, as when it runs out): the hammer's effect goes with it.
  const hammer = new Set((await fromHammer()).map(idOf));
  const rage = (await placed()).map(idOf).filter((id) => !hammer.has(id));
  await h.script(`const a = ${actor};
    for (const id of ${JSON.stringify(rage)}) await a.effects.get(id)?.delete();
    return true;`);
  const gone = await h.until(async () => (await fromHammer()).length === 0, 16);
  const after = await walk();
  h.log(`walk after the Rage ${after}`);
  h.expect(winds && gone && after === base, "check 3: once the Rage ends the effect is gone and the speed is back");
});
