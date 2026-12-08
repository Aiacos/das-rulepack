// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./wow-monster-felhound-trait-smell-magic.json", { with: { type: "json" } })).default;
// The monster is placed from its actor (Compendium.dnd-world-warcraft.actors.Actor.wowFelhoundNi2CR); the trait is its own
// embedded item (Compendium.dnd-world-warcraft.actors.Actor.wowFelhoundNi2CR.Item.SSd92wHPwxb8fM0a), with nothing to use:
// the rule is a sense the felhound has by holding it.
const CREATURE = "Compendium.dnd-world-warcraft.actors.Actor.wowFelhoundNi2CR";
const ITEM = "SSd92wHPwxb8fM0a";
const FOE = "mmBanditCaptain0";

// covers: a foe a few squares away carrying no magic is not sensed; given a magic trinket it is located by the felhound's
// declared sense; the trinket taken away, it is not sensed any more. Without the rule the felhound declares no sense.
export default handWritten(json, async (h) => {
  const cast = await h.cast({ creature: CREATURE }, { near: "Lanceur", disposition: -1 });
  const felhound = cast?.creature;
  const foe = felhound ? await h.target(FOE) : null;
  if (!felhound || !foe) { h.expect(false, "the creatures could not be placed"); return; }
  await h.pause(1000);
  const held = await h.script(`return !!${h.actorOf(felhound)}?.items.get(${JSON.stringify(ITEM)});`);

  // What the engine's declared senses of the felhound say of the foe (its public vision API): "locate", or null.
  const sensed = () => h.script(`const api = game.modules.get("dnd5e-combat")?.api;
    return api?.vision?.sensed?.(canvas.tokens.get(${JSON.stringify(felhound.id)}), canvas.tokens.get(${JSON.stringify(foe.id)})) ?? null;`);

  const before = await sensed();
  h.log(`trait held: ${held}; sensed without magic: ${before}`);
  h.expect(held && before === null, "check 1: the foe, carrying no magic, is not sensed");

  // A magic trinket made for the run on the foe, worn (removed at the end).
  const actor = h.actorOf(foe);
  const charm = await h.script(`const [it] = await ${actor}.createEmbeddedDocuments("Item", [{ name: "Test Charm (smell magic)",
    type: "equipment", system: { type: { value: "trinket" }, properties: ["mgc"], equipped: true } }]); return it?.id ?? null;`);
  if (!charm) { h.expect(false, "the test trinket could not be made"); return; }
  h.ctx.restore(() => h.script(`await ${actor}.items.get(${JSON.stringify(charm)})?.delete(); return true;`).catch(() => {}));
  const located = await h.until(async () => (await sensed()) === "locate", 10);
  h.log(`sensed with the trinket: ${await sensed()}`);
  h.expect(located, "check 2: carrying a magic item, the foe is located by the felhound's sense");

  await h.script(`await ${actor}.items.get(${JSON.stringify(charm)})?.delete(); return true;`);
  const lost = await h.until(async () => (await sensed()) === null, 10);
  h.expect(lost, "check 3: the trinket taken away, the foe is not sensed any more");
});
