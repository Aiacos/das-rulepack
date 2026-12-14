// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./wow-spell-regrowth.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.dnd-world-warcraft.spells.Item.wowsplRegrowth00";
const CAST = "gYEH9B5XHgWlmD8u";
const ALLY = "mmBanditCaptain0";
const LOW = 10;

// The engine's targeting state on this page: the body mark it sets while a targeting is open, and its banner's text.
const TARGETING = `const b = document.querySelector(".dnd5e-combat-banner");
  return { on: document.body.classList.contains("dnd5e-combat-targeting"),
    text: (b && !b.hidden) ? (b.querySelector(".text")?.textContent ?? "") : null };`;
// An open targeting given up, as the Escape key does.
const ESCAPE = `document.body.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true })); return true;`;

// covers: the cast heals an ally and holds concentration; at the caster's next turn the engine offers the ongoing heal by
// opening its targeting; once the concentration is gone, the following caster turn offers nothing.
export default handWritten(json, async (h) => {
  const caster = await h.caster();
  const placed = await h.cast({ ally: ALLY }, { near: "Cible", disposition: 1 });
  const ally = placed?.ally;
  if (!caster || !ally) { h.expect(false, "the creatures could not be placed"); return; }
  const actor = h.actorOf(caster);
  const itemId = await h.give(caster, ITEM, { spell: true });
  const itemName = await h.script(`return ${actor}?.items?.get(${JSON.stringify(itemId)})?.name ?? null;`);
  const CONC = `return (${actor}?.effects?.contents ?? []).filter((e) => e.statuses?.has?.("concentrating")).filter((e) => {
    const d = e.getFlag("dnd5e", "item") ?? {}; return (d.id === ${JSON.stringify(itemId)}) || (d.data?._id === ${JSON.stringify(itemId)});
  }).map((e) => e.id);`;
  if (!(await h.combat(caster, ally))) return;
  await h.setHp(ally, LOW);

  // The cast, on the caster's first turn: the ally regains 3d8 and the caster concentrates on the spell.
  await h.use({ caster, itemId, activityId: CAST, targets: [ally], rollDamage: true });
  await h.until(async () => (await h.hp(ally)) > LOW, 12);
  let conc = [];
  await h.until(async () => (conc = (await h.script(CONC)) ?? []).length > 0, 12);
  const healed = (await h.hp(ally)) - LOW;
  h.log(`cast: ally healed ${healed}, concentration ${JSON.stringify(conc)}`);
  h.expect(healed >= 3 && healed <= 24 && conc.length === 1, "check 1: the cast heals the ally by 3d8 and holds concentration");
  if (conc.length !== 1) return;
  await h.script(ESCAPE);

  // The ally's turn, then the caster's: at its start the engine opens the targeting of the ongoing heal.
  await h.nextTurn();
  await h.script(ESCAPE);
  await h.nextTurn();
  let seen = null;
  await h.until(async () => (seen = await h.script(TARGETING))?.on === true, 12);
  h.log(`caster's second turn: targeting ${JSON.stringify(seen)}, item ${itemName}`);
  h.expect(seen?.on === true && (seen.text === null || seen.text.includes(String(itemName))),
    "check 2: the caster's next turn opens the targeting of the ongoing heal");
  await h.script(ESCAPE);
  await h.pause(500);

  // Concentration ends: the next turn of the caster offers nothing.
  await h.script(`const a = ${actor}; const ids = (${JSON.stringify(conc)}).filter((id) => a.effects.get(id));
    if (ids.length) await a.deleteEmbeddedDocuments("ActiveEffect", ids); return true;`);
  await h.pause(800);
  await h.nextTurn();
  await h.script(ESCAPE);
  await h.nextTurn();
  await h.pause(3000);
  const after = await h.script(TARGETING);
  h.log(`caster's third turn, no concentration: targeting ${JSON.stringify(after)}`);
  h.expect(after?.on === false, "check 3: without concentration the caster's turn opens no targeting");
  await h.script(ESCAPE);
});
