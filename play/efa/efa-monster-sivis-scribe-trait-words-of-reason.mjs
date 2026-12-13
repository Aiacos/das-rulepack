// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./efa-monster-sivis-scribe-trait-words-of-reason.json", { with: { type: "json" } })).default;
// The scribe is placed from its compendium actor; Words of Reason is its own embedded item (the id at the end of
// Compendium.dnd-forge-artificer.actors.Actor.efaSivisScribe00.Item.VpFbHvLUlFrZ6nqN), read on the placed actor.
const CREATURE = "Compendium.dnd-forge-artificer.actors.Actor.efaSivisScribe00";
const ITEM = "VpFbHvLUlFrZ6nqN";
const ALLY = "mmBerserker00000";
const FOE = "mmBanditCaptain0";
const FLAGS = ["flags.dnd5e-combat.saveAdvantage.charmed", "flags.dnd5e-combat.saveAdvantage.frightened"];
// covers: an ally next to the scribe carries the aura copy whose flags give Advantage on saves against Charmed and Frightened;
// the scribe and an adjacent foe carry none; the ally loses it 35 feet away and gets it back; it leaves once the scribe is
// Incapacitated. Without the rule the trait has no aura (no entry, no copy). Nothing depends on the dice.

export default handWritten(json, async (h) => {
  const { ctx } = h;
  const cast = await h.cast({ scribe: CREATURE, ally: ALLY }, { near: "Lanceur", disposition: -1 });
  const scribe = cast?.scribe;
  const ally = cast?.ally;
  const others = scribe ? await h.cast({ foe: FOE }, { near: "Cible", disposition: 1 }) : null;
  const foe = others?.foe;
  if (!scribe || !ally || !foe) { h.expect(false, "the creatures could not be placed"); return; }
  await h.pause(1000);

  // A token moved to the first free square of a list, in squares from the scribe's top-left corner, inside the scene; the
  // square it took, or null. `near`: the squares touching the scribe's space; `far`: squares at least 7 squares (35 feet) away.
  const move = (token, mode) => h.script(`const scene = canvas.scene; const g = scene.grid.size;
    const q = scene.tokens.get(${JSON.stringify(scribe.id)}); const t = scene.tokens.get(${JSON.stringify(token.id)});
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
  if (!allyNear || !foeNear) { h.expect(false, "no free squares next to the scribe"); return; }
  await h.pause(800);
  // A combat with the scribe first: auras may be held only during a combat (the engine's setting).
  if (!(await h.combat(scribe, foe))) return;   // the helper counts the failed check and withholds the stamp
  await h.pause(800);

  // 1. The engine reads an aura on the scribe's own trait.
  const aura = await h.script(`const item = ${h.actorOf(scribe)}?.items.get(${JSON.stringify(ITEM)});
    return item ? (game.modules.get("dnd5e-combat").api.content.of(item).entry?.aura ?? null) : null;`);
  h.log(`aura read on the trait: ${JSON.stringify(aura)}`);
  h.expect(!!aura && Array.isArray(aura.changes) && FLAGS.every((k) => aura.changes.some((c) => c.key === k)),
    "check 1: the scribe's trait carries an aura flagging Advantage on saves against Charmed and Frightened");

  // The aura copies of the trait on a token, with the keys their changes touch.
  const copies = (token) => h.script(`const actor = ${h.actorOf(token)};
    return (actor?.effects ?? []).filter((e) => e.getFlag("dnd5e-combat", "aura") && String(e.origin ?? "").includes(${JSON.stringify(`Item.${ITEM}`)}))
      .map((e) => ({ disabled: e.disabled, keys: (e.system?.changes ?? e.changes ?? []).map((c) => c.key) }));`);
  const carries = async (token) => ((await copies(token)) ?? []).some((c) => !c.disabled && FLAGS.every((k) => c.keys.includes(k)));
  const none = async (token) => ((await copies(token)) ?? []).length === 0;
  // What the engine's save roll reads on the actor (adapter/rolls/saves.mjs, saveAdvantageAgainst).
  const flagged = (token) => h.script(`const f = ${h.actorOf(token)}?.flags?.["dnd5e-combat"]?.saveAdvantage ?? {};
    return { charmed: !!f.charmed, frightened: !!f.frightened };`);

  const on = await h.until(() => carries(ally), 16);
  const flags = await flagged(ally);
  h.log(`ally at ${JSON.stringify(allyNear)}, foe at ${JSON.stringify(foeNear)}; ally copies ${JSON.stringify(await copies(ally))}; ally flags ${JSON.stringify(flags)}`);
  h.expect(on, "check 2: the ally next to the scribe carries the aura copy");
  h.expect(flags?.charmed === true && flags?.frightened === true,
    "check 3: the ally's actor holds the save-Advantage flags for Charmed and Frightened");
  h.expect(await none(scribe), "check 4: the scribe gets no copy of its own aura");
  h.expect(await none(foe), "check 5: a foe next to the scribe gets no copy");

  // Out of the 10-foot emanation and back.
  const away = await move(ally, "far");
  if (!away) { h.expect(false, "check 6: no free square 35 feet from the scribe"); return; }
  const left = await h.until(async () => !(await carries(ally)), 16);
  h.log(`ally moved to ${JSON.stringify(away)} squares from the scribe`);
  h.expect(left, "check 6: far from the scribe the ally's copy is gone");
  const back = await move(ally, "near");
  const again = !!back && await h.until(() => carries(ally), 16);
  h.expect(again, "check 7: back next to the scribe the ally carries the copy again");
  if (!again) return;

  // The scribe Incapacitated: the trait does not work.
  await h.status(scribe, "incapacitated");
  const off = await h.until(async () => !(await carries(ally)), 16);
  h.expect(off, "check 8: the ally's copy leaves once the scribe is Incapacitated");
  await ctx.call("set-status", { tokenId: scribe.id, statusId: "incapacitated", active: false });
  await h.pause(800);
});
