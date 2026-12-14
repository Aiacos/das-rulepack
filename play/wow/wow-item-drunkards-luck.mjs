// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./wow-item-drunkards-luck.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.dnd-world-warcraft.classes.Item.wowmnkDrunkaLuck";
const DRINK = "R2iRjI8MfcNTCMeO";
// The arena's player character (the engine's tools/arene-sorts.mjs): Heroic Inspiration is a character's alone in dnd5e.
const HERO = "Héros";
// The engine's Heroic Inspiration cards (flag `heroic.kind`), posted since `t0` (the page's clock).
const GIVEN = (t0) => `return game.messages.contents.filter((m) => (m.timestamp >= ${Number(t0) || 0})
  && m.flags?.["dnd5e-combat"]?.heroic?.kind === "given").length;`;

// covers: the character, without Heroic Inspiration, drinks the brew and has it afterwards; the engine posts its card.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const hero = await ctx.token(HERO).catch(() => null);
  if (!hero) { h.expect(false, `the ${HERO} token is missing from the arena`); return; }
  const heroActor = h.actorOf(hero);
  const itemId = await h.give(hero, ITEM);
  await h.pause(800);

  // Its Heroic Inspiration taken away for the run, and given back as it was afterwards.
  const had = await h.script(`return ${heroActor}?.system.attributes.inspiration === true;`);
  ctx.restore(() => h.script(`await ${heroActor}?.update({ "system.attributes.inspiration": ${had === true} }); return true;`)
    .catch(() => {}));
  await h.script(`await ${heroActor}?.update({ "system.attributes.inspiration": false }); return true;`);
  await h.pause(600);
  const inspired = () => h.script(`return ${heroActor}?.system.attributes.inspiration === true;`);
  const before = await inspired();
  const t0 = await h.script("return Date.now();");

  // A utility with nothing to resolve: not waited to settle; the brew is not spent (it would be destroyed).
  const done = await ctx.use({ tokenId: hero.id, itemId, activityId: DRINK, targetTokenIds: [], consume: false })
    .catch((e) => ({ error: e.message }));
  h.log(`drink used: ${done?.usageMessageId ?? done?.error ?? done?.reason}, inspiration before ${before}`);
  const after = await h.until(inspired, 16);
  h.expect(before === false && after, "check 1: the drinker, without Heroic Inspiration before, has it after the drink");

  let cards = 0;
  await h.until(async () => (cards = Number(await h.script(GIVEN(t0))) || 0) > 0, 10);
  h.log(`heroic inspiration cards since the drink: ${cards}`);
  h.expect(cards >= 1, "check 2: the engine posts its card for the Heroic Inspiration given");
});
