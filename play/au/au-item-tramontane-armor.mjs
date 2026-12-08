// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./au-item-tramontane-armor.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.dnd-arcana-unleashed.items.Item.aunTramontaneAyR";
const FOE = "mmBanditCaptain0";
const TRIES = 20;
// Every token of the scene (position and hit points), the scene rectangle and the grid size.
const SNAPSHOT = `const s = canvas.scene; const r = s.dimensions.sceneRect;
  return { grid: s.grid.size, rect: { x: r.x, y: r.y, width: r.width, height: r.height },
    tokens: s.tokens.contents.map((t) => ({ id: t.id, x: t._source.x, y: t._source.y,
      hp: t.actor?.system?.attributes?.hp?.value ?? null })) };`;
const RESTORE = (tokens) => `const s = canvas.scene;
  for (const k of ${JSON.stringify(tokens)}) {
    const t = s.tokens.get(k.id); if (!t) continue;
    if (t._source.x !== k.x || t._source.y !== k.y) await t.update({ x: k.x, y: k.y }, { animate: false });
    if (k.hp !== null && t.actor && t.actor.system?.attributes?.hp?.value !== k.hp)
      await t.actor.update({ "system.attributes.hp.value": k.hp });
  }
  return true;`;
// The template's enchantment laid on a light armor through dnd5e's own method, the armor worn and attuned; returns the id of
// the copy of the template's save rider on that armor (dnd5e marks a rider `dependentOn`), null when there is none.
const ENCHANT = (actor, templateId, armorId) => `const a = ${actor}; const tpl = a.items.get(${JSON.stringify(templateId)});
  const armor = a.items.get(${JSON.stringify(armorId)});
  const act = tpl?.system.activities.find((x) => x.type === "enchant");
  const profile = act?.toObject().effects?.[0]?._id;
  if (!act || !armor || !profile) return null;
  await act.applyEnchantment(profile, armor, {});
  await new Promise((r) => setTimeout(r, 2000));
  await armor.update({ "system.equipped": true, "system.attuned": true });
  const save = armor.system.activities.find((x) => x.type === "save" && x.flags?.dnd5e?.dependentOn)
    ?? armor.system.activities.find((x) => x.type === "save");
  return save?.id ?? null;`;
// The engine's question to the author (how far to pull): its first option, the farthest, is taken.
const FIRST = `const b = document.querySelector('[data-action="pick0"]'); if (!b) return false; b.click(); return true;`;

// covers: the save rider of an armor enchanted from the template, used on a foe 15 or 20 feet away until the foe fails;
// on that failed save the foe is drawn in a straight line toward the wearer. Without the rule it stays where it stood.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const bearer = await h.caster();
  const foe = await h.target(FOE);
  if (!bearer || !foe) { h.expect(false, "the creatures could not be placed"); return; }
  const actor = h.actorOf(bearer);
  const before = await h.script(SNAPSHOT);
  ctx.restore(() => h.script(RESTORE(before.tokens), 20000).catch(() => null));

  const templateId = await h.give(bearer, ITEM);
  // Light armor made for the run (removed at the end).
  const armorId = await h.script(`const [it] = await ${actor}.createEmbeddedDocuments("Item", [{ name: "Test Armor (tramontane)",
    type: "equipment", system: { type: { value: "light" }, armor: { value: 11 }, equipped: false } }]); return it.id;`);
  if (!armorId) { h.expect(false, "the test armor could not be made"); return; }
  ctx.restore(() => h.script(`await ${actor}.items.get(${JSON.stringify(armorId)})?.delete(); return true;`).catch(() => {}));
  await h.pause(1000);

  // Check 1: the enchanted armor carries the template's save rider.
  const saveId = await h.script(ENCHANT(actor, templateId, armorId));
  await h.pause(1000);
  h.log(`save rider on the enchanted armor: ${saveId}`);
  h.expect(!!saveId, "check 1: the enchantment puts the grasping save on the worn armor");
  if (!saveId) return;

  // A free square 20 feet (else 15 feet) from the wearer, on its column or its row, with the squares between free too.
  const p = await ctx.position(bearer);
  const grid = before.grid;
  const occupied = (x, y) => x < before.rect.x || y < before.rect.y || x + grid > before.rect.x + before.rect.width
    || y + grid > before.rect.y + before.rect.height
    || before.tokens.some((t) => t.id !== bearer.id && t.id !== foe.id && Math.abs(t.x - x) < grid && Math.abs(t.y - y) < grid);
  const lanes = [[0, 1], [0, -1], [1, 0], [-1, 0]];
  let start = null;
  for (const n of [4, 3]) {
    for (const [dx, dy] of lanes) {
      const path = Array.from({ length: n }, (_, k) => [p.x + dx * (k + 1) * grid, p.y + dy * (k + 1) * grid]);
      if (path.every(([x, y]) => !occupied(x, y))) { start = { x: p.x + dx * n * grid, y: p.y + dy * n * grid, n }; break; }
    }
    if (start) break;
  }
  if (!start) { h.expect(false, "no free lane beside the wearer for the play"); return; }

  // The save used until the foe fails it; the pull distance asked of the wearer is answered with the farthest.
  let pulled = null;
  for (let i = 1; i <= TRIES && !pulled; i++) {
    await ctx.call("move-token", { tokenId: foe.id, x: start.x, y: start.y, elevation: 0 });
    await h.setHp(foe, 100);
    await h.pause(800);
    const used = await ctx.use({ tokenId: bearer.id, itemId: armorId, activityId: saveId, targetTokenIds: [foe.id], consume: false });
    if (!used?.usageMessageId) { h.log(`try ${i}: the save could not be used (${used?.reason ?? used?.error ?? "no message"})`); continue; }
    let done = false;
    const settling = ctx.settle(used.usageMessageId, { timeoutMs: 45000 }).catch(() => null).then((r) => { done = true; return r; });
    for (let k = 0; k < 40 && !done; k++) {
      await h.pause(500);
      if ((await h.script(FIRST)) === true) break;
    }
    const res = await settling;
    const mine = (res?.targets ?? []).find((x) => typeof x?.token === "string" && x.token.endsWith(`.Token.${foe.id}`)) ?? null;
    await h.pause(2000);
    const at = await ctx.position(foe);
    h.log(`try ${i}: save ${mine?.save?.success ?? "none"}, foe at ${at.x},${at.y}`);
    if (mine?.save?.success === false) pulled = at;
  }
  if (!pulled) { h.expect(false, "check 2: no failed save came, the pull could not be seen"); return; }
  const now = Math.max(Math.abs(pulled.x - p.x), Math.abs(pulled.y - p.y)) / grid;
  const straight = (start.x === p.x) ? pulled.x === p.x : pulled.y === p.y;
  h.expect(now < start.n && straight,
    `check 2: on a failed save the foe is drawn straight toward the wearer (${start.n} -> ${now} squares)`);
});
