// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import(
  "./rhw-monster-vampire-nosferatu-trait-sunlight-hypersensitivity.json", { with: { type: "json" } })).default;
// The monster is placed from its actor (Compendium.dnd-ravenloft-horrors-within.actors.Actor.rhwVampireNosfer); the trait is its
// own embedded item (Compendium.dnd-ravenloft-horrors-within.actors.Actor.rhwVampireNosfer.Item.NAgdRSOwQzKLkPM8).
const CREATURE = "Compendium.dnd-ravenloft-horrors-within.actors.Actor.rhwVampireNosfer";
const TRAIT = "NAgdRSOwQzKLkPM8";
const OTHER = "mmBanditCaptain0";

// covers: under a bright global light (sunlight for the engine) the nosferatu loses hit points when its own turn starts, the
// other creature in the same light does not; with the light off its next turn start costs nothing. The item's data alone
// deals nothing by itself at a turn start.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const cast = await h.cast({ creature: CREATURE }, { near: "Lanceur", disposition: -1 });
  const nosferatu = cast?.creature;
  const other = nosferatu ? await h.target(OTHER) : null;
  if (!nosferatu || !other) { h.expect(false, "the creatures could not be placed"); return; }
  await h.pause(1000);

  // The engine's reading of the trait (attack rolls, ability checks) must still be there beside the pack's turn-start damage.
  const entry = await h.script(`const item = ${h.actorOf(nosferatu)}?.items.get(${JSON.stringify(TRAIT)});
    return item ? (game.modules.get("dnd5e-combat").api.content.of(item).entry ?? null) : null;`);
  const moments = (entry?.triggers ?? []).map((d) => [d.on].flat().join(","));
  h.log(`entry moments: ${JSON.stringify(moments)}, rollDisadvantage ${JSON.stringify(entry?.rollDisadvantage ?? null)}`);
  h.expect(moments.includes("preAttackRoll") && moments.includes("startOfTurn") && !!entry?.rollDisadvantage,
    "check 1: the trait keeps the engine's attack and check rules beside the turn-start damage");

  // A combat with the other creature first: the nosferatu's turn start comes with the next turn.
  if (!(await h.combat(other, nosferatu))) return;
  await h.pause(800);
  const full = { nosferatu: await h.hp(nosferatu), other: await h.hp(other) };
  await h.setHp(nosferatu, full.nosferatu);
  await h.setHp(other, full.other);

  // Sunlight, for the engine, is a bright global light where the token stands: the scene is given one for the run.
  const was = await h.script("const g = canvas.scene._source.environment.globalLight;"
    + " return { enabled: g.enabled, bright: g.bright };");
  const light = (enabled, bright) => `await canvas.scene.update({ "environment.globalLight.enabled": ${enabled === true},`
    + ` "environment.globalLight.bright": ${bright === true} }); return true;`;
  ctx.restore(() => h.script(light(was?.enabled, was?.bright)));
  await h.script(light(true, true));
  await h.pause(2000);

  // The nosferatu's turn starts in sunlight.
  if (!(await h.nextTurn())) return;
  await h.until(async () => (await h.hp(nosferatu)) !== full.nosferatu, 16);
  await h.pause(1500);
  const sunny = { nosferatu: await h.hp(nosferatu), other: await h.hp(other) };
  h.log(`after the turn start in sunlight: ${JSON.stringify(full)} -> ${JSON.stringify(sunny)}`);
  h.expect(sunny.nosferatu < full.nosferatu,
    `check 2: the nosferatu loses hit points when its turn starts in sunlight (${full.nosferatu} -> ${sunny.nosferatu})`);
  h.expect(sunny.other === full.other, "check 3: the other creature in the same light is untouched");

  // Out of sunlight: the other creature's turn, then the nosferatu's again.
  await h.script(light(false, false));
  await h.pause(2000);
  if (!(await h.nextTurn())) return;
  await h.pause(1000);
  if (!(await h.nextTurn())) return;
  await h.pause(3000);
  const shade = await h.hp(nosferatu);
  h.log(`after the turn start without sunlight: ${sunny.nosferatu} -> ${shade}`);
  // The nosferatu regenerates at its turn start (its own Regeneration, played by the engine): out of sunlight it may gain
  // hit points, it must not lose any.
  h.expect(shade >= sunny.nosferatu, "check 4: out of sunlight its turn start costs it nothing");
});
