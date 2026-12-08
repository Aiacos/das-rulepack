// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import(
  "./fraif-monster-queen-forfallen-trait-inspiring-presence.json", { with: { type: "json" } })).default;
// The creature placed from its compendium actor (uuid, then id, as the played monster scenarios outside the Monster Manual do);
// the trait is its own embedded item (the id at the end of
// Compendium.dnd-adventures-faerun.actors.Actor.aifQueenForfalle.Item.Jgxb6hmQ9fLQGVkm), read on the placed actor.
const CREATURE = ["Compendium.dnd-adventures-faerun.actors.Actor.aifQueenForfalle", "aifQueenForfalle"];
const ITEM = "Jgxb6hmQ9fLQGVkm";
const ALLY = "mmBerserker00000";
const FOE = "mmBanditCaptain0";
const ATTACK_MODES = ["str", "dex", "con", "int", "wis", "cha"].map((a) => `system.abilities.${a}.attack.roll.mode`);
// covers: an ally next to the queen carries the aura copy giving Advantage on attack rolls, the queen and an adjacent foe carry
// none; the ally loses it 35 feet away and gets it back adjacent; it leaves once the queen is Incapacitated. Without the rule the
// trait has no aura at all (no entry, no copy). Nothing depends on the dice.

export default handWritten(json, async (h) => {
  const { ctx } = h;
  const cast = await h.cast({ queen: CREATURE, ally: ALLY }, { near: "Lanceur", disposition: -1 });
  const queen = cast?.queen;
  const ally = cast?.ally;
  const others = queen ? await h.cast({ foe: FOE }, { near: "Cible", disposition: 1 }) : null;
  const foe = others?.foe;
  if (!queen || !ally || !foe) { h.expect(false, "the creatures could not be placed"); return; }
  await h.pause(1000);

  // A token moved to the first free square of a list, in squares from the queen's top-left corner, inside the scene; the square
  // it took, or null. `near`: the squares touching the queen's space; `far`: squares at least 7 squares (35 feet) from it.
  const move = (token, mode) => h.script(`const scene = canvas.scene; const g = scene.grid.size;
    const q = scene.tokens.get(${JSON.stringify(queen.id)}); const t = scene.tokens.get(${JSON.stringify(token.id)});
    if (!q || !t) return null;
    const w = q.width ?? 1, hh = q.height ?? 1; const tw = t.width ?? 1, th = t.height ?? 1;
    const rect = scene.dimensions.sceneRect;
    const busy = (x, y) => scene.tokens.some((o) => (o.id !== t.id) && (x < o.x + (o.width ?? 1) * g) && (x + tw * g > o.x)
      && (y < o.y + (o.height ?? 1) * g) && (y + th * g > o.y));
    const cells = [];
    if (${JSON.stringify(mode)} === "near") {
      for (const dy of [0, -1, hh]) for (const dx of [w, -tw, 0]) cells.push([dx, dy]);
      for (let dx = -tw; dx <= w; dx++) for (const dy of [-th, hh]) cells.push([dx, dy]);
      for (let dy = -th; dy <= hh; dy++) for (const dx of [-tw, w]) cells.push([dx, dy]);
    } else {
      for (let k = 7; k <= 14; k++) for (const dy of [0, 1, -1, 2, -2]) { cells.push([w + k, dy]); cells.push([-tw - k, dy]); }
    }
    for (const [dx, dy] of cells) {
      const x = q.x + dx * g, y = q.y + dy * g;
      if ((x < rect.x) || (y < rect.y) || (x + tw * g > rect.x + rect.width) || (y + th * g > rect.y + rect.height) || busy(x, y)) continue;
      await t.update({ x, y }, { animate: false });
      return { dx, dy };
    }
    return null;`);
  const allyNear = await move(ally, "near");
  const foeNear = await move(foe, "near");
  if (!allyNear || !foeNear) { h.expect(false, "no free squares next to the queen"); return; }
  await h.pause(800);
  // A combat with the queen first: auras may be held only during a combat (the engine's setting).
  if (!(await h.combat(queen, foe))) return;   // the helper counts the failed check and withholds the stamp
  await h.pause(800);

  // 1. The engine reads an aura on the queen's own trait.
  const aura = await h.script(`const item = ${h.actorOf(queen)}?.items.get(${JSON.stringify(ITEM)});
    return item ? (game.modules.get("dnd5e-combat").api.content.of(item).entry?.aura ?? null) : null;`);
  h.log(`aura read on the trait: ${JSON.stringify(aura)}`);
  h.expect(!!aura && Array.isArray(aura.changes) && ATTACK_MODES.every((k) => aura.changes.some((c) => c.key === k)),
    "check 1: the queen's trait carries an aura of Advantage on attack rolls");

  // The aura copies of the trait on a token, with the keys their changes touch.
  const copies = (token) => h.script(`const actor = ${h.actorOf(token)};
    return (actor?.effects ?? []).filter((e) => e.getFlag("dnd5e-combat", "aura") && String(e.origin ?? "").includes(${JSON.stringify(`Item.${ITEM}`)}))
      .map((e) => ({ disabled: e.disabled, keys: (e.system?.changes ?? e.changes ?? []).map((c) => c.key) }));`);
  const carries = async (token) => ((await copies(token)) ?? []).some((c) => !c.disabled && ATTACK_MODES.every((k) => c.keys.includes(k)));
  const none = async (token) => ((await copies(token)) ?? []).length === 0;

  const on = await h.until(() => carries(ally), 16);
  const mode = await h.script(`return ${h.actorOf(ally)}?.system?.abilities?.str?.attack?.roll?.mode ?? null;`);
  h.log(`ally at ${JSON.stringify(allyNear)}, foe at ${JSON.stringify(foeNear)}; ally copies ${JSON.stringify(await copies(ally))}; ally str attack mode ${mode}`);
  h.expect(on, "check 2: the ally next to the queen carries the copy giving Advantage on attack rolls");
  h.expect(await none(queen), "check 3: the queen gets no copy of her own aura");
  h.expect(await none(foe), "check 4: a foe next to the queen gets no copy");

  // Out of the 30-foot emanation and back.
  const away = await move(ally, "far");
  if (!away) { h.expect(false, "check 5: no free square 35 feet from the queen"); return; }
  const left = await h.until(async () => !(await carries(ally)), 16);
  h.log(`ally moved to ${JSON.stringify(away)} squares from the queen`);
  h.expect(left, "check 5: 35 feet or more from the queen the ally's copy is gone");
  const back = await move(ally, "near");
  const again = !!back && await h.until(() => carries(ally), 16);
  h.expect(again, "check 6: back next to the queen the ally carries the copy again");
  if (!again) return;

  // The queen Incapacitated: the aura is off.
  await h.status(queen, "incapacitated");
  const off = await h.until(async () => !(await carries(ally)), 16);
  h.expect(off, "check 7: the ally's copy leaves once the queen is Incapacitated");
  await ctx.call("set-status", { tokenId: queen.id, statusId: "incapacitated", active: false });
  await h.pause(800);
});
