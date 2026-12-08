// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./tce-option-armor-of-magical-strength.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.dnd-tashas-cauldron.tcoe-character-options.Item.tcoeArmorOfMagic";
// The infusion laid on a carried item through dnd5e's own method, the item worn and attuned; returns the id of the copy of
// the infusion's rider activity on that item (dnd5e marks it `dependentOn`), null when there is none.
const INFUSED = (actor, featId, itemId) => `const a = ${actor}; const feat = a.items.get(${JSON.stringify(featId)});
  const item = a.items.get(${JSON.stringify(itemId)});
  const act = feat?.system.activities.find((x) => x.type === "enchant");
  const profile = act?.toObject().effects?.[0]?._id;
  if (!act || !item || !profile) return null;
  await act.applyEnchantment(profile, item, {});
  await new Promise((r) => setTimeout(r, 2000));
  await item.update({ "system.equipped": true, "system.attuned": true });
  return item.system.activities.find((x) => x.flags?.dnd5e?.dependentOn)?.id ?? null;`;
// Is an engine reaction window open on the page?
const OPEN = `for (const app of foundry.applications.instances.values()) {
    if (app.rendered && (app.options?.classes ?? []).includes("dnd5e-combat-reaction")) return true;
  }
  return false;`;
// Press, in the engine's reaction window, the button that names `name` (else decline it); what was offered is handed back.
const PRESS = (name, take) => `for (const app of foundry.applications.instances.values()) {
    if (!app.rendered || !(app.options?.classes ?? []).includes("dnd5e-combat-reaction")) continue;
    const buttons = [...app.element.querySelectorAll("button[data-action]")];
    const labels = buttons.map((b) => b.textContent.trim()).filter(Boolean);
    const mine = buttons.find((b) => /^use\\d+$/.test(b.dataset.action) && b.textContent.includes(${JSON.stringify(String(name ?? ""))}));
    if (${take ? "true" : "false"} && mine) { mine.click(); return { labels, pressed: true }; }
    buttons.find((b) => b.dataset.action === "none")?.click();
    return { labels, pressed: false };
  }
  return null;`;

// covers: Prone without the infusion's enchantment opens nothing; once a worn armor carries it, falling Prone offers the
// Reaction, which spends one charge and removes the Prone condition. Without the rule no window opens and Prone stays.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const bearer = await h.caster();
  if (!bearer) { h.expect(false, "the caster could not be found"); return; }
  const actor = h.actorOf(bearer);
  const itemId = await h.give(bearer, ITEM);
  // Medium armor made for the run and worn (removed at the end).
  const armorId = await h.script(`const [it] = await ${actor}.createEmbeddedDocuments("Item", [{ name: "Test Armor (magical strength)",
    type: "equipment", system: { type: { value: "medium" }, armor: { value: 14 }, equipped: true } }]); return it.id;`);
  if (!armorId) { h.expect(false, "the test armor could not be made"); return; }
  ctx.restore(() => h.script(`await ${actor}.items.get(${JSON.stringify(armorId)})?.delete(); return true;`).catch(() => {}));
  await h.pause(1000);
  // The copy of the charge activity on the armor, known once the armor is infused.
  let charge = null;
  const spent = () => h.script(`return Number(${actor}.items.get(${JSON.stringify(armorId)})?.system.activities
    .get(${JSON.stringify(charge)})?.uses?.spent) || 0;`);
  const prone = () => h.hasStatus(bearer, "prone");
  const setProne = (active) => ctx.call("set-status", { tokenId: bearer.id, statusId: "prone", active });
  ctx.restore(() => setProne(false).catch(() => {}));

  // 1. The armor is worn but not infused: Prone opens no window and stays.
  await setProne(true);
  const early = await h.until(async () => (await h.script(OPEN)) === true, 8);
  if (early) await h.script(PRESS("", false));
  const stays = await prone();
  h.log(`not infused: window ${early}, prone ${stays}`);
  h.expect(!early && stays, "check 1: without the infusion's enchantment on the armor, Prone opens no window");
  await setProne(false);
  await h.until(async () => !(await prone()), 8);

  // 2. The infusion laid on the worn armor: its charge activity is copied onto the armor.
  charge = await h.script(INFUSED(actor, itemId, armorId));
  await h.pause(1000);
  const name = await h.script(`return ${actor}.items.get(${JSON.stringify(armorId)})?.name ?? null;`);
  h.log(`the charge activity's copy on the infused armor "${name}": ${charge}`);
  h.expect(!!charge, "check 2: the infusion puts its charge activity on the worn armor");
  if (!charge) return;

  // 3. Prone again: the window offers the infusion, which is taken.
  const before = await spent();
  await setProne(true);
  let answer = null;
  await h.until(async () => {
    if (await h.script(OPEN) !== true) return false;
    answer = await h.script(PRESS(name, true));
    return !!answer;
  }, 30);
  h.log(`window: ${JSON.stringify(answer)} (looking for ${JSON.stringify(name)})`);
  h.expect(answer?.pressed === true, "check 3: falling Prone opens the Reaction window that offers the infusion");

  const up = await h.until(async () => !(await prone()), 16);
  h.expect(up, "check 4: once the Reaction is taken the Prone condition is gone");
  let after = before;
  await h.until(async () => (after = await spent()) !== before, 12);
  h.log(`charges spent ${before} -> ${after}`);
  h.expect(after === before + 1, "check 5: one charge of the infusion is spent");
});
