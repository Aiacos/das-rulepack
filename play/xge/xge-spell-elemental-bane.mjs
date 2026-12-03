// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./xge-spell-elemental-bane.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.world.ddb-base-world-ddb-spells.Item.ddbElemenBane14I";
const CAST = "saveElemenBaneII";
const FOE = "mmBanditCaptain0";

// covers: a foe that fails the save against the cast takes no damage from it (the imported save holds five 2d6 parts), and
// the game master is sent the alert of what stays to track by hand.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const caster = await h.caster();
  const foe = await h.target(FOE);
  if (!caster || !foe) { h.expect(false, "the creatures could not be placed"); return; }
  const itemId = await h.give(caster, ITEM, { spell: true });
  await h.pause(1000);

  // The save is forced to a failure: on that outcome the item's own data would deal ten dice of damage.
  const use = { caster, itemId, activityId: CAST, targets: [foe] };
  const failed = await h.useUntil("failedSave", use, foe);
  if (!failed) return;
  const since = failed.used.usageMessageId;
  await h.pause(1500);
  const damageCards = (await ctx.messagesSince(since)).filter((m) => m.type === "damage");
  const applied = failed.of(foe)?.damage?.applied ?? 0;
  const left = await h.hp(foe);
  const hpNow = typeof left === "number" ? left : Number(left?.value);
  h.log(`failed save: damage cards ${damageCards.length}, applied ${applied}, hit points ${JSON.stringify(left)}`);
  h.expect(damageCards.length === 0 && applied === 0 && hpNow === 100,
    "check 1: the foe failing the save takes no damage from the cast itself");

  // The alert to the game master, posted after the usage card.
  const alertOf = (m) => m?.flags?.["dnd5e-combat"]?.gmAlert ?? null;
  let alert = null;
  await h.until(async () => {
    alert = (await ctx.messagesSince(since)).map(alertOf).find((a) => a && String(a.text ?? "").length > 0) ?? null;
    return !!alert;
  }, 12);
  const alertsOn = await h.script(`try { return game.settings.get("dnd5e-combat", "gmAlerts") !== false; } catch { return true; }`);
  h.log(`gm alert: ${alert ? `item ${alert.item}` : "none"} (alerts setting ${alertsOn})`);
  h.expect(!!alert && /2d6/.test(String(alert.text)), "check 2: the game master is alerted to the extra dice and lost resistance");
});
