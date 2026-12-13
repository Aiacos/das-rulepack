// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./frhof-spell-sylunes-viper.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.dnd-heroes-faerun.options.Item.hofSylunesViper0";
const CAST = "VNg2FUuVUUT18uN0";
const BITE = "f1nWOZVSG7Tv13yz";
const SNAKE = "06YjZvu9VuRCT46b";

// covers: cast, the caster holds the snake's effect and its Temporary Hit Points; those points run out, the effect ends and
// the bite then meets the engine's needs-effect warning.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const caster = await h.caster();
  const foe = await h.target("mmBanditCaptain0");
  if (!caster || !foe) { h.expect(false, "the creatures could not be placed"); return; }
  const actor = h.actorOf(caster);
  const itemId = await h.give(caster, ITEM, { spell: true });
  await h.pause(1000);
  const setTemp = (n) => h.script(`await ${actor}.update({ "system.attributes.hp.temp": ${Number(n)} }); return true;`);
  const temp = () => h.script(`return Number(${actor}.system.attributes.hp.temp) || 0;`);
  // The caster starts without Temporary Hit Points, and is left without them.
  await setTemp(0);
  ctx.restore(() => setTemp(0).catch(() => {}));
  const name = await h.script(`return ${actor}.items.get(${JSON.stringify(itemId)})?.effects.get(${JSON.stringify(SNAKE)})?.name ?? null;`);
  const placed = await h.fresh(caster);
  const snake = async () => (await placed()).filter((e) => e.name === name);

  // Check 1: the cast (its healing rolled) gives the Temporary Hit Points and the snake's effect.
  await h.use({ caster, itemId, activityId: CAST, targets: [], consume: false, rollDamage: true });
  const on = await h.until(async () => (await snake()).length === 1, 16);
  const gained = await temp();
  h.log(`effect name: ${name}, effect on: ${on}, temporary hit points: ${gained}`);
  h.expect(on && gained >= 15, "check 1: the cast gives the caster its Temporary Hit Points and the snake's effect");
  if (!on) return;

  // Check 2: the Temporary Hit Points run out, and the snake's effect ends with them.
  await setTemp(0);
  const off = await h.until(async () => (await snake()).length === 0, 16);
  h.log(`after the temporary hit points are gone: snake effects ${(await snake()).length}`);
  h.expect(off, "check 2: once the caster has no Temporary Hit Points left, the snake's effect ends");

  // Check 3: the bite, used as a player would with the foe targeted, now meets the needs-effect warning.
  const closeLegality = () => h.script(`for (const app of [...foundry.applications.instances.values()]) {
      if (app.rendered && app.options?.classes?.includes("dnd5e-combat-legality")) await app.close(); }
    return true;`);
  await h.script(`canvas.tokens.setTargets([${JSON.stringify(foe.id)}]); return true;`);
  await h.playerUse({ caster, itemId, activityId: BITE });
  const warned = await h.warned("needsEffect");
  await h.pause(1500);
  await closeLegality();
  h.log(`bite after the end: warned ${warned}`);
  h.expect(off && warned, "check 3: with the spell over, the bite is stopped by the needs-effect warning");
});
