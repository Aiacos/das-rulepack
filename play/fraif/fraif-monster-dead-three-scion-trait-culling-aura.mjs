// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./fraif-monster-dead-three-scion-trait-culling-aura.json", { with: { type: "json" } })).default;
// The scion placed from its compendium actor; the feature is its own embedded item (the id at the end of the item uuid
// Compendium.dnd-adventures-faerun.actors.Actor.aifDeadThreeScio.Item.d5v96MsQsm8zIe7a), played by the engine on its own.
const CREATURE = "Compendium.dnd-adventures-faerun.actors.Actor.aifDeadThreeScio";
const ITEM = "d5v96MsQsm8zIe7a";
const FOE = "mmBanditCaptain0";
// covers: two bandit captains stand beside the scion, one Bloodied and one unhurt. When the scion's turn ends the engine plays
// the aura's save on its own: the Bloodied captain is subjected to the save, the unhurt one is left unaffected. Without the rule
// nothing is played at the end of the scion's turn (no aura card at all).
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const cast = await h.cast({ creature: CREATURE }, { near: "Lanceur", disposition: -1 });
  const creature = cast?.creature;
  const others = creature ? await h.cast({ hurt: FOE, whole: FOE }, { near: "Cible", disposition: 1 }) : null;
  const { hurt, whole } = others ?? {};
  if (!creature || !hurt || !whole) { h.expect(false, "the creatures could not be placed"); return; }
  await h.pause(1000);
  // Both captains on free squares touching the scion (well inside the aura), inside the scene, with no wall in between.
  const at = await ctx.position(creature);
  const beside = async (token) => h.script(`const g = canvas.scene.grid.size;
    const me = canvas.scene.tokens.get(${JSON.stringify(creature.id)});
    const from = { x: ${Number(at.x)}, y: ${Number(at.y)} }; const mw = me.width ?? 1;
    const t = canvas.scene.tokens.get(${JSON.stringify(token.id)}); const w = t.width ?? 1;
    const rest = canvas.scene.tokens.contents.filter((o) => o.id !== t.id);
    const mid = (p, n) => ({ x: p.x + n * g / 2, y: p.y + n * g / 2 });
    const spots = [];
    for (let dx = -w; dx <= mw; dx++) for (let dy = -w; dy <= mw; dy++) {
      if (dx > -w && dx < mw && dy > -w && dy < mw) continue;
      spots.push({ x: from.x + dx * g, y: from.y + dy * g });
    }
    for (const c of spots) {
      if (c.x < 0 || c.y < 0 || c.x + w * g > canvas.dimensions.width || c.y + w * g > canvas.dimensions.height) continue;
      if (rest.some((o) => o._source.x < c.x + w * g && c.x < o._source.x + (o.width ?? 1) * g
        && o._source.y < c.y + w * g && c.y < o._source.y + (o.height ?? 1) * g)) continue;
      if (["move", "sight"].some((type) => CONFIG.Canvas.polygonBackends[type]
        .testCollision(mid(from, mw), mid(c, w), { type, mode: "any" }))) continue;
      return c;
    }
    return null;`);
  for (const token of [hurt, whole]) {
    const spot = await beside(token);
    if (!spot) { h.expect(false, "no free square beside the scion"); return; }
    await ctx.call("move-token", { tokenId: token.id, x: spot.x, y: spot.y, elevation: at.elevation ?? 0 });
    await h.pause(800);
  }

  // One captain Bloodied (half its maximum or less, above 0), the other at its maximum.
  const maxOf = async (token) => Number(await h.script(`return ${h.actorOf(token)}?.system?.attributes?.hp?.max ?? null;`));
  const maxHurt = await maxOf(hurt);
  const maxWhole = await maxOf(whole);
  if (!(maxHurt > 4) || !(maxWhole > 4)) { h.expect(false, "the captains' hit point maximums could not be read"); return; }
  await h.setHp(hurt, Math.max(1, Math.floor(maxHurt / 2) - 1));
  await h.setHp(whole, maxWhole);
  await h.pause(800);

  // A combat with the scion's turn first; its end is the moment the aura acts.
  if (!(await h.combat(creature, hurt))) return;
  await h.pause(1000);
  const mark = await ctx.lastMessageId();
  await h.nextTurn();
  // The engine's card for an emanation is a usage message flagged `areaTick` (event "emanation"), whose source is the scion's token.
  let card = null;
  await h.until(async () => {
    const list = await ctx.messagesSince(mark);
    card = list.find((m) => {
      const tick = m?.flags?.["dnd5e-combat"]?.areaTick;
      return tick?.event === "emanation" && String(tick.source ?? "").endsWith(`.Token.${creature.id}`);
    }) ?? null;
    return !!card;
  }, 20);
  h.log(`aura card at the end of the scion's turn: ${card ? card.id : "none"}`);
  h.expect(!!card, "check 1: when the scion's turn ends the engine plays the aura on its own");
  if (!card) return;

  let resolution = null;
  try { resolution = await ctx.settle(card.id); } catch { resolution = await ctx.resolution(card.id); }
  const of = (token) => (resolution?.targets ?? []).find((x) => typeof x?.token === "string" && x.token.endsWith(`.Token.${token.id}`)) ?? null;
  const rHurt = of(hurt);
  const rWhole = of(whole);
  h.log(`Bloodied captain: ${JSON.stringify({ unaffected: rHurt?.unaffected ?? null, save: rHurt?.save ?? null })}`);
  h.log(`unhurt captain: ${JSON.stringify({ unaffected: rWhole?.unaffected ?? null, save: rWhole?.save ?? null })}`);
  h.expect(!!rHurt && !rHurt.unaffected && typeof rHurt.save?.success === "boolean",
    "check 2: the Bloodied captain is subjected to the aura's saving throw");
  h.expect(!rWhole || !!rWhole.unaffected, "check 3: the unhurt captain is left out of the aura");
  // The effect is only placed on a failed save (a random roll): logged, not checked.
  h.log(`effects of the aura on the Bloodied captain: ${(await h.effectsFrom(hurt, ITEM)).length}`);
});
