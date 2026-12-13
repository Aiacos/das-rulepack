// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import(
  "./rhw-monster-vampire-mind-flayer-trait-sunlight-hypersensitivity.json", { with: { type: "json" } })).default;
// The monster is placed from its actor (Compendium.dnd-ravenloft-horrors-within.actors.Actor.rhwVampireMindFl); the trait is its
// own embedded item (Compendium.dnd-ravenloft-horrors-within.actors.Actor.rhwVampireMindFl.Item.jxgxAAZwilJRNWrA).
const CREATURE = "Compendium.dnd-ravenloft-horrors-within.actors.Actor.rhwVampireMindFl";
const TRAIT = "jxgxAAZwilJRNWrA";
const OTHER = "mmBanditCaptain0";

// covers: under a bright global light (sunlight for the engine) the vampire mind flayer loses hit points when its own turn starts,
// the other creature in the same light does not; with the light off its next turn start costs it nothing more. The item's data
// alone deals nothing at a turn start, and the engine's own reading of the trait (attacks, checks) stays beside the damage.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const cast = await h.cast({ creature: CREATURE }, { near: "Lanceur", disposition: -1 });
  const flayer = cast?.creature;
  const other = flayer ? await h.target(OTHER) : null;
  if (!flayer || !other) { h.expect(false, "the creatures could not be placed"); return; }
  await h.pause(1000);

  // The engine's reading of the trait (attack rolls, ability checks) must still be there beside the pack's turn-start damage.
  const entry = await h.script(`const item = ${h.actorOf(flayer)}?.items.get(${JSON.stringify(TRAIT)});
    return item ? (game.modules.get("dnd5e-combat").api.content.of(item).entry ?? null) : null;`);
  const moments = (entry?.triggers ?? []).map((d) => [d.on].flat().join(","));
  h.log(`entry moments: ${JSON.stringify(moments)}, rollDisadvantage ${JSON.stringify(entry?.rollDisadvantage ?? null)}`);
  h.expect(moments.includes("preAttackRoll") && moments.includes("startOfTurn") && !!entry?.rollDisadvantage,
    "check 1: the trait keeps the engine's attack and check rules beside the turn-start damage");

  // A combat with the other creature first: the mind flayer's turn start comes with the next turn.
  if (!(await h.combat(other, flayer))) return;
  await h.pause(800);
  const full = { flayer: await h.hp(flayer), other: await h.hp(other) };
  await h.setHp(flayer, full.flayer);
  await h.setHp(other, full.other);

  // Sunlight, for the engine, is a bright global light where the token stands: the scene is given one for the run.
  const was = await h.script("const g = canvas.scene._source.environment.globalLight;"
    + " return { enabled: g.enabled, bright: g.bright };");
  const light = (enabled, bright) => `await canvas.scene.update({ "environment.globalLight.enabled": ${enabled === true},`
    + ` "environment.globalLight.bright": ${bright === true} }); return true;`;
  ctx.restore(() => h.script(light(was?.enabled, was?.bright)));
  await h.script(light(true, true));
  await h.pause(2000);

  // The mind flayer's turn starts in sunlight.
  if (!(await h.nextTurn())) return;
  await h.until(async () => (await h.hp(flayer)) !== full.flayer, 16);
  await h.pause(1500);
  const sunny = { flayer: await h.hp(flayer), other: await h.hp(other) };
  h.log(`after the turn start in sunlight: ${JSON.stringify(full)} -> ${JSON.stringify(sunny)}`);
  h.expect(sunny.flayer < full.flayer,
    `check 2: the mind flayer loses hit points when its turn starts in sunlight (${full.flayer} -> ${sunny.flayer})`);
  h.expect(sunny.other === full.other, "check 3: the other creature in the same light is untouched");

  // Out of sunlight: the other creature's turn, then the mind flayer's again. A regeneration of its own may heal it there: what
  // is checked is that it loses nothing more.
  await h.script(light(false, false));
  await h.pause(2000);
  if (!(await h.nextTurn())) return;
  await h.pause(1000);
  if (!(await h.nextTurn())) return;
  await h.pause(3000);
  const shade = await h.hp(flayer);
  h.log(`after the turn start without sunlight: ${sunny.flayer} -> ${shade}`);
  h.expect(shade >= sunny.flayer, "check 4: out of sunlight its turn start costs it nothing");
});
