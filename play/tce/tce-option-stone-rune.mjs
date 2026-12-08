// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./tce-option-stone-rune.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.dnd-tashas-cauldron.tcoe-character-options.Item.tcoeStoneRune000";
// The subclass whose scale value gives the reaction its uses (@scale.rune-knight.uses), lent with three fighter levels.
const RUNE_KNIGHT = "Compendium.dnd-tashas-cauldron.tcoe-character-options.Item.tcoeRuneKnight00";
// The rune's enchant activity and its enchantment profile (ids of the official item).
const INSCRIBE = "lB3IUvMqZ6zo1XH6";
const PROFILE = "hsOKhNeRjWAkLPla";
const ARMOR = "Studded Leather Armor";
const FOE = "mmBanditCaptain0";
// The fighter class of the system's classes compendium, found by its identifier (its levels feed the subclass scale).
const FIND_FIGHTER = `const pack = game.packs.get("dnd5e.classes"); if (!pack) return null;
  const index = await pack.getIndex({ fields: ["system.identifier"] });
  return index.find((e) => e.type === "class" && e.system?.identifier === "fighter")?.uuid ?? null;`;
// The rune inscribed on a carried armor through dnd5e's own method, the armor worn; returns the id of the copy of the rune's
// save activity on that armor (dnd5e marks a rider copy `dependentOn`), null when there is none.
const INSCRIBED = (actor, featId, itemId) => `const a = ${actor}; const feat = a.items.get(${JSON.stringify(featId)});
  const item = a.items.get(${JSON.stringify(itemId)});
  const act = feat?.system.activities.get(${JSON.stringify(INSCRIBE)});
  if (!act || !item) return null;
  await act.applyEnchantment(${JSON.stringify(PROFILE)}, item, {});
  await new Promise((r) => setTimeout(r, 2000));
  await item.update({ "system.equipped": true });
  return item.system.activities.find((x) => x.flags?.dnd5e?.dependentOn && x.type === "save")?.id ?? null;`;

// covers: a foe 20 feet away ends its turn and the knight's window offers the inscribed rune; taken, one use is spent and the
// foe fails its save and is charmed; at the end of its next turn it saves again, passes, and the charm ends. The foe's
// Wisdom saves are forced (a large malus, then a large bonus), so nothing rests on the dice.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const knight = await h.caster();
  // At the arena's target spot, 20 feet from the knight: within the rune's 30 feet.
  const foe = knight ? await h.target(FOE) : null;
  if (!knight || !foe) { h.expect(false, "the creatures could not be placed"); return; }
  const actor = h.actorOf(knight);
  const foeActor = h.actorOf(foe);

  // Three fighter levels, the Rune Knight subclass, the rune, and a worn armor the rune is inscribed on.
  const fighter = await h.script(FIND_FIGHTER);
  if (!fighter) { h.expect(false, "no fighter class in the system's classes compendium"); return; }
  await ctx.ensureItem(knight, fighter, { system: { levels: 3 } });
  await h.give(knight, RUNE_KNIGHT);
  const itemId = await h.give(knight, ITEM);
  await h.pause(1500);
  const armorUuid = await h.script(`const p = game.packs.get("dnd5e.items");
    return (await p.getIndex()).find((e) => e.name === ${JSON.stringify(ARMOR)})?.uuid ?? null;`);
  const armorId = armorUuid ? await h.give(knight, armorUuid) : null;
  const invoke = armorId ? await h.script(INSCRIBED(actor, itemId, armorId)) : null;
  const name = invoke ? await h.script(`return ${actor}.items.get(${JSON.stringify(armorId)})?.name ?? null;`) : null;
  h.log(`rune inscribed on "${name}", its save's copy: ${invoke}`);
  if (!invoke || !name) { h.expect(false, "the rune could not be inscribed on the armor"); return; }
  const activity = `${actor}.items.get(${JSON.stringify(armorId)})?.system.activities.get(${JSON.stringify(invoke)})`;
  const spent = () => h.script(`return ${activity}?.uses?.spent ?? null;`);
  await h.script(`await ${activity}?.update({ "uses.spent": 0 }); return true;`);
  const knightName = await h.script(`return canvas.scene.tokens.get(${JSON.stringify(knight.id)})?.name ?? null;`);

  // The foe's Wisdom saves forced to fail first; put back after the run.
  const was = await h.script(`return ${foeActor}?.system?.abilities?.wis?.bonuses?.save ?? "";`);
  ctx.restore(() => h.script(`await ${foeActor}.update({ "system.abilities.wis.bonuses.save": ${JSON.stringify(String(was ?? ""))} });
    return true;`).catch(() => null));
  const forceSave = (bonus) => h.script(`await ${foeActor}.update({ "system.abilities.wis.bonuses.save": ${JSON.stringify(bonus)} });
    return true;`);
  await forceSave("-40");
  const CHARMED = `return (${foeActor}?.effects?.contents ?? []).filter((e) => !e.disabled && e.statuses?.has("charmed"))
    .map((e) => e.id);`;
  const charmed = async () => (await h.script(CHARMED)) ?? [];

  // Everyone is asked for their reaction during the run, then the setting is put back.
  const asked = await ctx.engine("setting", { key: "reactionPrompts", value: "ask" });
  ctx.restore(() => ctx.engine("setting", { key: "reactionPrompts", value: asked?.before ?? "level" }).catch(() => {}));
  if (!(await h.combat(knight, foe))) return;
  await h.pause(800);
  const turnOf = () => h.script("return game.combat?.combatant?.tokenId ?? null;");

  // One turn on (to the foe's turn, or out of it), answering every window that opens: the rune's button in the knight's
  // window when `take` and it is offered, "none" otherwise. What the knight's window offered is handed back.
  const turnAnswering = async (take) => {
    const ending = h.nextTurn().catch(() => null);
    let offered = null;
    let taken = false;
    for (const stop = Date.now() + 10000; Date.now() < stop;) {
      const r = await ctx.call("list-dialogs", { dialogsOnly: true, waitMs: 800 }).catch(() => null);
      const open = (r?.windows ?? [])[0] ?? null;
      if (!open) { if (taken) break; continue; }
      const mine = !!knightName && (open.title ?? "").endsWith(` — ${knightName}`);
      const offer = (take && mine) ? (open.buttons ?? []).find((b) => String(b.label ?? "").includes(name)) ?? null : null;
      if (mine) offered = (open.buttons ?? []).map((b) => b.label);
      if (offer) taken = true;
      await ctx.call("answer-dialog", { id: open.id, button: offer ? offer.action ?? offer.label : "none" }).catch(() => {});
    }
    await ending;
    return { offered, taken };
  };

  // 1. To the foe's turn, then the foe ends it 20 feet from the knight: the rune is offered and taken.
  for (let k = 0; k < 3 && (await turnOf()) !== foe.id; k++) await turnAnswering(false);
  const before = await spent();
  const first = await turnAnswering(true);
  await h.until(async () => (await charmed()).length > 0, 20);
  const after = await spent();
  h.log(`the foe ends its turn: window ${JSON.stringify(first)}, uses ${before} -> ${after}, charmed ${JSON.stringify(await charmed())}`);
  h.expect(first.taken && after === (Number(before) || 0) + 1,
    "check 1: a foe ending its turn within 30 feet opens the knight's window with the rune; taken, one use is spent");
  h.expect((await charmed()).length === 1, "check 2: the foe fails its save and carries the rune's charm");
  if (!(await charmed()).length) return;

  // 2. The knight's turn passes; the foe's next turn ends with its save forced to pass: the repeated save ends the charm.
  await forceSave("+40");
  await h.pause(1000);
  for (let k = 0; k < 3 && (await turnOf()) !== foe.id; k++) await turnAnswering(false);
  const still = (await charmed()).length;
  await turnAnswering(false);
  const freed = await h.until(async () => (await charmed()).length === 0, 20);
  h.log(`the foe's next turn: charmed at its start ${still}, after its end ${JSON.stringify(await charmed())}`);
  h.expect(still === 1 && freed, "check 3: the charm holds into the foe's next turn and a passed save at its end ends it");
  await h.script(`const open = [...foundry.applications.instances.values()]
      .filter((x) => x.rendered && /Dialog/.test(x.constructor.name));
    for (const d of open) await d.close(); return true;`);
});
