// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./rhw-monster-reanimated-companion-action-dreadful-swipe.json", { with: { type: "json" } })).default;
// The companion is placed from its compendium actor; Dreadful Swipe is its own embedded weapon (the id at the end of
// Compendium.dnd-ravenloft-horrors-within.actors.Actor.rhwReanimatedCom.Item.esYBaygflUwoZ438), used on the placed actor.
const CREATURE = "Compendium.dnd-ravenloft-horrors-within.actors.Actor.rhwReanimatedCom";
const ITEM = "esYBaygflUwoZ438";
const ATTACK = "bwB0e570TCHukCV1";
const FOE = "mmBanditCaptain0";

// covers: the swipe hits a foe standing next to the companion, and the damage roll it makes carries the necrotic type.
// Without the rule the item's damage has no type, so check 2 fails. The attack is repeated until it hits.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const cast = await h.cast({ companion: CREATURE }, { near: "Lanceur", disposition: 1 });
  const companion = cast?.companion;
  const others = companion ? await h.cast({ foe: FOE }, { near: "Cible", disposition: -1 }) : null;
  const foe = others?.foe;
  if (!companion || !foe) { h.expect(false, "the creatures could not be placed"); return; }
  await h.pause(1000);

  // The foe moved to the first free square touching the companion's space (the swipe reaches 5 feet), on any side.
  const near = await h.script(`const scene = canvas.scene; const g = scene.grid.size;
    const q = scene.tokens.get(${JSON.stringify(companion.id)}); const t = scene.tokens.get(${JSON.stringify(foe.id)});
    if (!q || !t) return null;
    const w = q.width ?? 1, hh = q.height ?? 1; const tw = t.width ?? 1, th = t.height ?? 1;
    const rect = scene.dimensions.sceneRect;
    const busy = (x, y) => scene.tokens.some((o) => (o.id !== t.id) && (x < o.x + (o.width ?? 1) * g) && (x + tw * g > o.x)
      && (y < o.y + (o.height ?? 1) * g) && (y + th * g > o.y));
    const cells = [];
    for (const dy of [0, -1, hh]) for (const dx of [w, -tw, 0]) cells.push([dx, dy]);
    for (let dx = -tw; dx <= w; dx++) for (const dy of [-th, hh]) cells.push([dx, dy]);
    for (const [dx, dy] of cells) {
      const x = q.x + dx * g, y = q.y + dy * g;
      if ((x < rect.x) || (y < rect.y) || (x + tw * g > rect.x + rect.width) || (y + th * g > rect.y + rect.height) || busy(x, y)) continue;
      await t.update({ x, y }, { animate: false });
      return { dx, dy };
    }
    return null;`);
  if (!near) { h.expect(false, "no free square next to the companion"); return; }
  await h.pause(800);
  h.log(`foe at ${JSON.stringify(near)}; engine entry: ${JSON.stringify(await h.script(`const i = ${h.actorOf(companion)}?.items.get(${JSON.stringify(ITEM)});
    const of = i ? game.modules.get("dnd5e-combat").api.content.of(i) : null;
    return of ? { identifier: of.identifier, keys: Object.keys(of.entry ?? {}) } : null;`))}`);

  // The damage rolls of the swipe made since a moment on the page: their formulas and the types they carry.
  // dnd5e 6 marks a damage card by its message type, and gives its item through the message itself.
  const swipeRolls = (since) => h.script(`return game.messages.contents
      .filter((m) => (m.timestamp > ${Number(since)}) && ((m.type === "damage") || (m.flags?.dnd5e?.roll?.type === "damage"))
        && ((m.getAssociatedItem?.()?.id === ${JSON.stringify(ITEM)}) || (m.flags?.dnd5e?.item?.id === ${JSON.stringify(ITEM)})))
      .flatMap((m) => m.rolls.map((r) => ({ formula: r.formula, type: r.options?.type ?? null, types: r.options?.types ?? [] })));`);

  const use = { caster: companion, itemId: ITEM, activityId: ATTACK, targets: [foe], consume: false };
  const since = await h.script("return Date.now();");
  const done = await h.useUntil("hit", use, foe);
  if (!done) return;
  let rolls = [];
  await h.until(async () => { rolls = (await swipeRolls(since)) ?? []; return rolls.length > 0; }, 16);
  h.log(`swipe damage rolls: ${JSON.stringify(rolls)}; foe hit points ${await h.hp(foe)}`);
  h.expect(rolls.length > 0, "check 1: the hit makes a damage roll for the swipe");
  h.expect(rolls.length > 0 && rolls.every((r) => r.type === "necrotic"), "check 2: the swipe's damage is rolled as necrotic");
});
