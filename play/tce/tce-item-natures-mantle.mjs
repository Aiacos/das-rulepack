// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./tce-item-natures-mantle.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.dnd-tashas-cauldron.tcoe-magic-items.Item.tcoeNaturesMantl";
const ACTIVITY = "dnd5eactivity000";

// covers: in the arena's bright light the cloak's bonus action meets the wrong-light warning and nobody hides; in darkness the
// same activity takes the Hide action (a forced natural 20 on its Stealth roll) and the bearer is hidden. Without the rule the
// activity does nothing at all: neither check passes.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const bearer = await h.caster();
  if (!bearer) { h.expect(false, "the caster could not be found"); return; }
  const actor = h.actorOf(bearer);
  const itemId = await h.give(bearer, ITEM);
  await h.pause(1000);
  const rules = await h.script(`return game.settings.settings.has("dnd5e-combat.stealthRules")
    ? game.settings.get("dnd5e-combat", "stealthRules") : null;`).catch(() => null);
  h.log(`stealth rules setting: ${JSON.stringify(rules)}`);
  const hidden = async () => (await h.script(`return (${actor}?.effects ?? []).some((e) => !!e.getFlag("dnd5e-combat", "hidden"));`)) === true;
  const unhide = () => h.script(`const a = ${actor}; const ids = (a?.effects ?? []).filter((e) => !!e.getFlag("dnd5e-combat", "hidden"))
    .map((e) => e.id); if (ids.length) await a.deleteEmbeddedDocuments("ActiveEffect", ids); return true;`);
  ctx.restore(() => unhide().catch(() => {}));
  await unhide();
  const closeLegality = () => h.script(`for (const app of [...foundry.applications.instances.values()]) {
      if (app.rendered && app.options?.classes?.includes("dnd5e-combat-legality")) await app.close(); }
    return true;`);

  // Check 1: the arena as it is (bright light): the use as a player would make it is stopped by the light warning; closed, the
  // bearer is not hidden.
  await h.playerUse({ caster: bearer, itemId, activityId: ACTIVITY });
  const warned = await h.warned("wrongLight");
  await h.pause(1500);
  await closeLegality();
  const brightHidden = await hidden();
  h.log(`bright: warned ${warned}, hidden ${brightHidden}`);
  h.expect(warned && !brightHidden, "check 1: in bright light the bonus action meets the wrong-light warning and nobody hides");

  // Check 2: no light for the run; the activity used (the runner's confirmed use) takes the Hide action, its Stealth d20 forced to 20.
  await h.darkness();
  await ctx.engine("rigD20", { face: 20, count: 3 });
  const used = await ctx.use({ tokenId: bearer.id, itemId, activityId: ACTIVITY, targetTokenIds: [], consume: false });
  h.log(`use: ${JSON.stringify({ used: used?.used, message: !!used?.usageMessageId, reason: used?.reason ?? null })}`);
  const on = await h.until(hidden, 16);
  h.log(`dark: hidden ${on}`);
  h.expect(on, "check 2: in darkness the cloak's bonus action takes the Hide action and the bearer is hidden");
});
