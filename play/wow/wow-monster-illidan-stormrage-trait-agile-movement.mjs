// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./wow-monster-illidan-stormrage-trait-agile-movement.json", { with: { type: "json" } })).default;
// The monster is placed from its actor (Compendium.dnd-world-warcraft.actors.Actor.wowIllidanStor7Y); the trait is its own
// embedded item (Compendium.dnd-world-warcraft.actors.Actor.wowIllidanStor7Y.Item.aiK182J4iu142UTp), with nothing to use:
// the rule holds while the creature carries it.
const CREATURE = "Compendium.dnd-world-warcraft.actors.Actor.wowIllidanStor7Y";
const ITEM = "aiK182J4iu142UTp";
const FOE = "mmBanditCaptain0";

// covers: the engine marks Opportunity Attacks against the creature holding the trait as hampered, naming the trait; a
// creature without it is not. Without the rule the engine names nothing for the holder either.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const cast = await h.cast({ creature: CREATURE }, { near: "Lanceur", disposition: -1 });
  const illidan = cast?.creature;
  const foe = illidan ? await h.target(FOE) : null;
  if (!illidan || !foe) { h.expect(false, "the creatures could not be placed"); return; }
  await h.pause(1000);
  const name = await h.script(`return ${h.actorOf(illidan)}?.items.get(${JSON.stringify(ITEM)})?.name ?? null;`);
  if (!name) { h.expect(false, "the trait could not be found on the placed creature"); return; }

  // The engine's own reading (runtime/reactions.mjs hamperedBy, through its test API): the name of the item that gives
  // Opportunity Attacks against this creature Disadvantage, or null.
  const onHolder = await ctx.engine("hampered", { tokenId: illidan.id }).catch(() => null);
  h.log(`trait "${name}": hampered on the holder -> ${onHolder}`);
  h.expect(onHolder === name, "check 1: Opportunity Attacks against the holder are marked with Disadvantage, from the trait");

  const onFoe = await ctx.engine("hampered", { tokenId: foe.id }).catch(() => "error");
  h.log(`hampered on a creature without the trait -> ${onFoe}`);
  h.expect(onFoe === null, "check 2: a creature without the trait gets no such mark");
});
