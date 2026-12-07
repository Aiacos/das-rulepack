// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./xge-feature-bard-swords-3-blade-flourish.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.world.ddb-base-world-ddb-classes.Item.rbF2wb3cCBdi0oVU";
const OPTIONS = ["damageDefFlclNe0", "damageSlaFlclNe1", "damageMobFlclNe2"];
const PICK = "damageSlaFlclNe1";
const INSPIRATION = "Compendium.dnd-players-handbook.classes.Item.phbbrdBardicInsp";
const BOW = "Compendium.dnd-players-handbook.equipment.Item.phbwepLongbow000";
const FOE = "mmBanditCaptain0";
const MODULE_ID = "dnd5e-combat";
// The bard class of the DDB Importer's class compendium, found by its identifier (its scale gives the die the options roll).
const BARD_CLASS = `const pack = game.packs.get("world.ddb-base-world-ddb-classes");
  const index = await pack?.getIndex({ fields: ["system.identifier"] });
  return index?.find((e) => e.type === "class" && e.system?.identifier === "bard")?.uuid ?? null;`;

// covers: a longbow hit on the bard's turn offers the three flourish options; one taken spends one Bardic Inspiration use and
// adds its die in the bow's damage type; a second hit in the same turn offers none.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const bard = await h.caster();
  const foe = await h.target(FOE);
  if (!bard || !foe) { h.expect(false, "the creatures could not be placed"); return; }
  const actor = h.actorOf(bard);

  // A bard level (when the compendium has the class), Bardic Inspiration with three uses, the feature, and a held longbow.
  const bardClass = await h.script(BARD_CLASS);
  if (bardClass) await h.give(bard, bardClass);
  const inspiration = await h.give(bard, INSPIRATION);
  await h.pause(800);
  await h.script(`await ${actor}.items.get(${JSON.stringify(inspiration)})?.update({ "system.uses.max": "3",
    "system.uses.spent": 0 }); return true;`);
  const itemId = await h.give(bard, ITEM);
  const bowId = await h.give(bard, BOW);
  await h.setHp(foe, 100);
  const wasEquipped = await h.script(`const i = ${actor}.items.get(${JSON.stringify(bowId)});
    const was = i.system.equipped === true; await i.update({ "system.equipped": true }); return was;`);
  ctx.restore(() => h.script(`await ${actor}.items.get(${JSON.stringify(bowId)})?.update({ "system.equipped": ${wasEquipped === true} });
    return true;`).catch(() => {}));
  const arrows = await h.script(`const [it] = await ${actor}.createEmbeddedDocuments("Item", [{ name: "Test Arrows (blade-flourish)",
    type: "consumable", system: { type: { value: "ammo", subtype: "arrow" }, quantity: 60 } }]); return it.id;`);
  if (!arrows) { h.expect(false, "the test arrows could not be made"); return; }
  ctx.restore(() => h.script(`await ${actor}.items.get(${JSON.stringify(arrows)})?.delete(); return true;`).catch(() => {}));
  await h.pause(1000);

  // The options' names and the die their first damage part rolls for this bard. A formula that names no die here (the test
  // actor's class scale differs from a DDB Importer bard's) is set to 1d6 on the lent copy, and said so in the log.
  const read = () => h.script(`const it = ${actor}.items.get(${JSON.stringify(itemId)});
    const data = ${actor}.getRollData();
    return ${JSON.stringify(OPTIONS)}.map((id) => { const a = it?.system.activities.get(id); const p = a?.damage?.parts?.[0];
      const f = p?.custom?.enabled ? p.custom.formula : ((p?.number && p?.denomination) ? p.number + "d" + p.denomination : "");
      return { id, name: a?.name ?? null, formula: f, resolved: Roll.replaceFormulaData(String(f ?? ""), data, { missing: "0" }) }; });`);
  let options = await read();
  h.log(`bard class ${bardClass}, options ${JSON.stringify(options)}`);
  if (!options.every((o) => /\d*d\d+/.test(String(o.resolved)))) {
    await h.script(`const it = ${actor}.items.get(${JSON.stringify(itemId)});
      const upd = {}; for (const id of ${JSON.stringify(OPTIONS)}) {
        const parts = foundry.utils.deepClone(it.system.activities.get(id).toObject().damage.parts);
        parts[0].custom = { enabled: true, formula: "1d6" }; upd["system.activities." + id + ".damage.parts"] = parts; }
      await it.update(upd); return true;`);
    await h.pause(800);
    options = await read();
    h.log(`option formulas set to 1d6 for the run: ${JSON.stringify(options)}`);
  }
  const pick = options.find((o) => o.id === PICK);
  const die = String(pick?.resolved ?? "").match(/d(\d+)/)?.[1] ?? null;
  const spent = () => h.script(`return ${actor}.items.get(${JSON.stringify(inspiration)})?.system.uses.spent ?? null;`);

  if (!(await h.combat(bard, foe))) return;

  // Longbow shots until one hits; every flourish window that opens is read, and answered with `choose` (or "none").
  const shoot = async (choose) => {
    for (let n = 1; n <= 20; n++) {
      await h.setHp(foe, 100);
      const mark = (await ctx.engineLog()).length;
      const from = await ctx.lastMessageId();
      const running = ctx.use({ tokenId: bard.id, itemId: bowId, activityType: "attack", targetTokenIds: [foe.id],
        usageConfig: { [MODULE_ID]: { ammunition: arrows } } }).catch((e) => ({ error: e.message }));
      let seen = null;
      for (const stop = Date.now() + 20000; Date.now() < stop;) {
        const r = await ctx.call("list-dialogs", { dialogsOnly: true, waitMs: 800 }).catch(() => null);
        const open = (r?.windows ?? []).find((w) => (w.buttons ?? []).some((b) => options.some((o) => o.name && b.label === o.name)))
          ?? null;
        if (open) {
          seen = (open.buttons ?? []).map((b) => b.label);
          const b = choose ? (open.buttons ?? []).find((x) => x.label === choose && String(x.action ?? "").startsWith("smite")) : null;
          await ctx.call("answer-dialog", { id: open.id, button: b ? b.action : "none" }).catch(() => {});
          break;
        }
        // A miss ends the wait at once; after a hit the wait goes on (the window opens at the damage roll), 20 seconds at most.
        const lines = (await ctx.engineLog()).slice(mark);
        if (!lines.some((l) => /attack \d+ .*: hit/.test(l)) && lines.some((l) => /: miss|action resolved/.test(l))) {
          await h.pause(2500);
          const last = await ctx.call("list-dialogs", { dialogsOnly: true, waitMs: 800 }).catch(() => null);
          if (!(last?.windows ?? []).some((w) => (w.buttons ?? []).some((b) => options.some((o) => b.label === o.name)))) break;
        }
      }
      await running;
      await h.pause(3000);
      const hit = (await ctx.engineLog()).slice(mark).some((l) => /attack \d+ .*: hit/.test(l));
      h.log(`shot ${n}: ${hit ? "hit" : "miss"}, flourish window ${seen ? `[${seen.join(", ")}]` : "none"}`);
      if (hit) return { seen, from };
    }
    return null;
  };

  const before = await spent();
  const first = await shoot(pick?.name ?? null);
  h.expect(!!first?.seen && options.every((o) => first.seen.includes(o.name)),
    "check 1: a weapon hit on the bard's turn offers the three flourish options");
  const after = await spent();
  h.log(`inspiration spent ${before} -> ${after}`);
  h.expect(Number.isFinite(before) && after === before + 1, "check 2: the option taken spends one Bardic Inspiration use");

  // The damage rolls posted after that hit, with their formulas and types.
  const rolls = first ? ((await h.script(`const all = game.messages.contents;
    const i = all.findIndex((m) => m.id === ${JSON.stringify(first.from)});
    return all.slice(i + 1).flatMap((m) => (m.rolls ?? []).filter((r) => r.options?.type || r.options?.types)
      .map((r) => ({ formula: r.formula, type: r.options?.type ?? (r.options?.types ?? [])[0] ?? null })));`)) ?? []) : [];
  const piercing = rolls.filter((r) => r.type === "piercing");
  const dice = piercing.flatMap((r) => String(r.formula).match(/\d*d\d+/g) ?? []);
  h.log(`damage after the hit: ${rolls.map((r) => `${r.formula} ${r.type}`).join(" | ") || "none"} (option die d${die})`);
  h.expect(!!die && dice.length >= 2 && dice.some((d) => d.endsWith(`d${die}`)),
    "check 3: the option's die is added to the hit's damage in the bow's piercing type");

  // A second hit in the same turn: no flourish is offered any more.
  const second = await shoot(null);
  h.expect(!!second && !second.seen, "check 4: a second hit in the same turn offers no flourish option");
});
