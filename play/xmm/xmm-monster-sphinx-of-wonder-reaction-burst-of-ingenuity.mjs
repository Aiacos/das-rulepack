// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import(
  "./xmm-monster-sphinx-of-wonder-reaction-burst-of-ingenuity.json", { with: { type: "json" } })).default;
// The monster is placed from its actor (Compendium.dnd-monster-manual.actors.Actor.mmSphinxOfWonder); its own item is
// Compendium.dnd-monster-manual.actors.Actor.mmSphinxOfWonder.Item.uiOacfEeMdLH84D7, read on the placed actor by that id.
const CREATURE = "mmSphinxOfWonder";
const ITEM = "uiOacfEeMdLH84D7";
const ACTIVITY = "AyYipNx3cFaXA0LU";
const ALLY = "mmBerserker00000";
const FOE = "mmBanditCaptain0";
// A level 1 Wisdom-save spell the foe casts on the ally (at will once lent), as the played Flash of Genius scenario does.
const COMMAND = "Compendium.dnd-players-handbook.spells.Item.phbsplCommand000";
// The engine's die cards for this feature posted since `t0` (the page's clock). The card names the item by the engine's
// identifier of it (adapter/characters/inspiration.mjs, `identifierOf(item).id`): for a Monster Manual creature's item that is
// the identifier the pack's source table binds it to (`uiOacfEeMdLH84D7` → "xmm-sphinx-of-wonder-burst-of-ingenuity"), not
// the item's own `system.identifier`; the latter is kept for a world where no source binds it.
const IDS = ["xmm-sphinx-of-wonder-burst-of-ingenuity", "burst-of-ingenuity"];
const CARDS = (t0) => `return game.messages.contents.filter((m) => (m.timestamp >= ${Number(t0) || 0})
  && ${JSON.stringify(IDS)}.includes(m.flags?.["dnd5e-combat"]?.rollBonus?.item))
  .map((m) => m.flags["dnd5e-combat"].rollBonus);`;
// An open engine question whose window names `name`, with a second option.
const ASKED = (name) => `return [...document.querySelectorAll("dialog, .application")].some((e) =>
  e.innerText.includes(${JSON.stringify(String(name ?? ""))}) && !!e.querySelector('[data-action="pick1"]'));`;
// The distance in feet between two tokens, as the scene measures it.
const FEET = (a, b) => `const s = canvas.scene.tokens.get(${JSON.stringify(a.id)})?.object;
  const t = canvas.scene.tokens.get(${JSON.stringify(b.id)})?.object;
  if (!s || !t) return null;
  return canvas.grid.measurePath([s.center, t.center]).distance;`;

// covers: an ally near the sphinx rolls a forced natural 1 on a foe's save; the sphinx is asked, accepts, exactly 2 is
// added to the ally's total and one daily use of the feature is spent. Without the rule nobody is asked and nothing is added.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const cast = await h.cast({ sphinx: CREATURE, ally: ALLY }, { near: "Lanceur", disposition: 1 });
  const sphinx = cast?.sphinx;
  const ally = cast?.ally;
  const foe = (sphinx && ally) ? await h.target(FOE) : null;
  if (!sphinx || !ally || !foe) { h.expect(false, "the creatures could not be placed"); return; }
  await h.pause(1000);
  const actor = h.actorOf(sphinx);
  const carries = await h.script(`const i = ${actor}?.items.get(${JSON.stringify(ITEM)});
    return !!i?.system.activities.get(${JSON.stringify(ACTIVITY)});`);
  if (!carries) { h.expect(false, "the placed sphinx does not carry its own Burst of Ingenuity item"); return; }

  // The ally must stand within 30 feet of the sphinx: if the placement left it farther, it is moved to a free square
  // beside the sphinx, seen from it.
  let feet = await h.script(FEET(sphinx, ally));
  if (!(Number(feet) <= 25)) {
    const beside = await h.script(`const g = canvas.scene.grid.size;
      const s = canvas.scene.tokens.get(${JSON.stringify(sphinx.id)});
      const me = ${JSON.stringify(ally.id)};
      const w = s.width ?? 1;
      const rest = canvas.scene.tokens.contents.filter((o) => o.id !== me);
      const centre = (p, n = 1) => ({ x: p.x + n * g / 2, y: p.y + n * g / 2 });
      const at = { x: s._source.x, y: s._source.y };
      for (const [dx, dy] of [[w, 0], [-1, 0], [0, w], [0, -1], [w, w], [-1, -1]]) {
        const c = { x: at.x + dx * g, y: at.y + dy * g };
        if (c.x < 0 || c.y < 0) continue;
        if (rest.some((o) => o._source.x < c.x + g && c.x < o._source.x + (o.width ?? 1) * g
          && o._source.y < c.y + g && c.y < o._source.y + (o.height ?? 1) * g)) continue;
        if (["move", "sight"].some((type) => CONFIG.Canvas.polygonBackends[type]
          .testCollision(centre(at, w), centre(c), { type, mode: "any" }))) continue;
        return c;
      }
      return null;`);
    if (!beside) { h.expect(false, "no free square beside the sphinx"); return; }
    await ctx.call("move-token", { tokenId: ally.id, x: beside.x, y: beside.y, elevation: 0 });
    await h.pause(1000);
    feet = await h.script(FEET(sphinx, ally));
  }
  h.log(`sphinx to ally: ${feet} ft`);

  const commandId = await h.give(foe, COMMAND, { spell: true });
  await h.setHp(ally, 100);
  await h.pause(1000);
  const name = await h.script(`return ${actor}.items.get(${JSON.stringify(ITEM)})?.name ?? null;`);
  const spent = () => h.script(`return Number(${actor}.items.get(${JSON.stringify(ITEM)})?.system.uses.spent) || 0;`);
  const before = await spent();
  const t0 = await h.script("return Date.now();");

  // The ally's save forced to a natural 1; the foe's cast is not awaited to its end: the sphinx's question comes first.
  await ctx.engine("rigD20", { face: 1, count: 1 });
  const used = await ctx.use({ tokenId: foe.id, itemId: commandId, targetTokenIds: [ally.id], consume: false });
  if (used?.used === false || !used?.usageMessageId) {
    h.expect(false, `the foe's spell could not be cast (${used?.reason ?? used?.error ?? "no usage message"})`);
    return;
  }
  const open = await h.until(async () => (await h.script(ASKED(name))) === true, 30);
  // Options of the question: 0 "keep the roll", 1 add the feature's 2.
  const asked = open && await h.answer(1);
  h.log(`question for ${name} open: ${open}, answered: ${asked}`);
  h.expect(asked, "check 1: the ally's failed save within 30 feet opens the sphinx's question for this feature");

  let card = null;
  await h.until(async () => { card = (await h.script(CARDS(t0)))?.[0] ?? null; return !!card; }, 20);
  h.log(`bonus card ${JSON.stringify(card)}`);
  h.expect(!!card && card.kind === "save" && card.added === 2,
    "check 2: exactly 2 is added to the ally's saving throw");

  await ctx.settle(used.usageMessageId).catch(() => null);
  let after = before;
  await h.until(async () => (after = await spent()) !== before, 12);
  h.log(`uses spent ${before} -> ${after}`);
  h.expect(after === before + 1, "check 3: one daily use of the feature is spent");
});
