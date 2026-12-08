// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./tce-feature-sorcerer-5-magical-guidance.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.dnd-tashas-cauldron.tcoe-character-options.Item.tcoesorMagicalGu";
// The sorcery point pool the item's activity consumes (the system's class feature it names), lent before the item.
const POINTS = "Compendium.dnd5e.classfeatures.Item.LBKChJY5n02Afhnq";
const MODULE_ID = "dnd5e-combat";
// The sorcerer class of the system's classes compendium, found by its identifier (its levels feed the pool's maximum).
const FIND_SORCERER = `const pack = game.packs.get("dnd5e.classes"); if (!pack) return null;
  const index = await pack.getIndex({ fields: ["system.identifier"] });
  return index.find((e) => e.type === "class" && e.system?.identifier === "sorcerer")?.uuid ?? null;`;
// An open engine question whose window names `name`, with a second option; and that option pressed.
const ASKED = (name) => `return [...document.querySelectorAll("dialog, .application")].some((e) =>
  e.innerText.includes(${JSON.stringify(String(name ?? ""))}) && !!e.querySelector('[data-action="pick1"]'));`;
const PICK = (name, option) => `const el = [...document.querySelectorAll("dialog, .application")].find((e) =>
    e.innerText.includes(${JSON.stringify(String(name ?? ""))}) && !!e.querySelector('[data-action="pick1"]'));
  const b = el?.querySelector('[data-action="pick${Number.parseInt(option, 10) || 0}"]');
  if (!b) return false; b.click(); return true;`;
// The engine's reroll cards on a check posted since `t0` (the page's clock).
const CARDS = (t0) => `return game.messages.contents.filter((m) => (m.timestamp >= ${Number(t0) || 0})
  && m.flags?.["${MODULE_ID}"]?.rollBonus?.kind === "check" && m.flags["${MODULE_ID}"].rollBonus.reroll)
  .map((m) => m.flags["${MODULE_ID}"].rollBonus);`;

// covers: a Strength check forced to a natural 1 against DC 25 offers the feature; taken, one sorcery point is spent and the d20
// is rolled again (forced 20), the new die replacing the old; a check that succeeds offers nothing.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const caster = await h.caster();
  if (!caster) { h.expect(false, "the caster could not be found"); return; }
  const actor = h.actorOf(caster);

  // Five sorcerer levels, the sorcery point pool, then the feature.
  const sorcerer = await h.script(FIND_SORCERER);
  if (!sorcerer) { h.expect(false, "no sorcerer class in the system's classes compendium"); return; }
  await ctx.ensureItem(caster, sorcerer, { system: { levels: 5 } });
  const poolId = await h.give(caster, POINTS);
  const itemId = await h.give(caster, ITEM);
  await h.pause(1500);
  const name = await h.script(`return ${actor}.items.get(${JSON.stringify(itemId)})?.name ?? null;`);
  if (!name) { h.expect(false, "the lent feature could not be read"); return; }
  const pool = await h.script(`const p = ${actor}.items.get(${JSON.stringify(poolId)});
    await p?.update({ "system.uses.spent": 0 });
    const a = ${actor}.items.get(${JSON.stringify(itemId)})?.system.activities.get("SCGrFfyBmAPunQRP");
    return { max: p?.system.uses.max ?? null, targets: (a?.consumption?.targets ?? []).map((t) => t.target) };`);
  h.log(`feature ${itemId} (${name}); pool ${JSON.stringify(pool)}`);
  const spent = () => h.script(`return ${actor}.items.get(${JSON.stringify(poolId)})?.system.uses.spent ?? null;`);
  // A Strength check against `dc`, rolled on the page without its window (not awaited: the engine's question comes first).
  const check = (dc) => h.script(`${actor}.rollAbilityCheck({ ability: "str", target: ${Number(dc)} }, { configure: false });
    return true;`);

  // A failed check: natural 1 against DC 25; the question answered once the reroll's d20 is forced to 20.
  const before = await spent();
  const t0 = await h.script("return Date.now();");
  await ctx.engine("rigD20", { face: 1, count: 1 });
  await check(25);
  const asked = await h.until(async () => (await h.script(ASKED(name))) === true, 30);
  if (asked) await ctx.engine("rigD20", { face: 20, count: 1 });
  const taken = asked && (await h.script(PICK(name, 1))) === true;
  h.log(`question open: ${asked}, taken: ${taken}`);
  h.expect(asked && taken, "check 1: a failed check against a known DC opens the question for this feature");

  let card = null;
  await h.until(async () => { card = ((await h.script(CARDS(t0))) ?? [])[0] ?? null; return !!card; }, 20);
  h.log(`reroll card ${JSON.stringify(card)}`);
  h.expect(!!card && card.reroll?.old === 1 && card.reroll?.new === 20 && card.added === 19,
    "check 2: the d20 is rolled again and the new die (20) replaces the old one (1)");
  let after = before;
  await h.until(async () => (after = await spent()) !== before, 12);
  h.log(`sorcery points spent ${before} -> ${after}`);
  h.expect(Number.isFinite(before) && after === before + 1, "check 3: one sorcery point is spent");

  // A check that succeeds (natural 20 against DC 5): nothing is offered.
  await h.pause(1500);
  await ctx.engine("rigD20", { face: 20, count: 1 });
  await check(5);
  const again = await h.until(async () => (await h.script(ASKED(name))) === true, 10);
  if (again) await h.script(PICK(name, 0));
  h.expect(!again, "check 4: a successful check does not offer the feature");
});
