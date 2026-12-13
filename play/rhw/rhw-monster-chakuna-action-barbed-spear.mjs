// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./rhw-monster-chakuna-action-barbed-spear.json", { with: { type: "json" } })).default;
// The monster is placed from its compendium actor; the spear is its own embedded item (the id at the end of the item uuid).
const CREATURE = "Compendium.dnd-ravenloft-horrors-within.actors.Actor.rhwChakuna000000";
const SPEAR = { itemId: "WSLjCUT20BoUKWpD", activityId: "9EdUK3greLEO4UKA" };
const FOE = "mmBanditCaptain0";
// A healing spell for the foe to cast on itself (at will, lent for the run): its one heal activity.
const CURE = "Compendium.dnd-players-handbook.spells.Item.phbsplCureWounds";
const CURE_HEAL = "dnd5eactivity000";

// covers: a hit wounds the foe; a second hit leaves it with one wound only; a healing spell cast on it closes the wound.
// Without the rule the second hit adds a second wound and the healing leaves the wound in place.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const cast = await h.cast({ creature: CREATURE }, { near: "Lanceur", disposition: -1 });
  const creature = cast?.creature;
  const others = creature ? await h.cast({ foe: FOE }, { near: "Cible", disposition: 1 }) : null;
  const foe = others?.foe;
  if (!creature || !foe) { h.expect(false, "the creatures could not be placed"); return; }
  await h.pause(1000);
  // The foe on a free square touching the chakuna, with no wall in between (as the played cloaker scenario does).
  const at = await ctx.position(creature);
  const spot = await h.script(`const g = canvas.scene.grid.size;
    const me = canvas.scene.tokens.get(${JSON.stringify(creature.id)});
    const from = { x: ${Number(at.x)}, y: ${Number(at.y)} }; const mw = me.width ?? 1;
    const t = canvas.scene.tokens.get(${JSON.stringify(foe.id)}); const w = t.width ?? 1;
    const rest = canvas.scene.tokens.contents.filter((o) => o.id !== t.id);
    const mid = (p, n) => ({ x: p.x + n * g / 2, y: p.y + n * g / 2 });
    const spots = [];
    for (let dx = -w; dx <= mw; dx++) for (let dy = -w; dy <= mw; dy++) {
      if (dx > -w && dx < mw && dy > -w && dy < mw) continue;
      spots.push({ x: from.x + dx * g, y: from.y + dy * g });
    }
    for (const c of spots) {
      if (rest.some((o) => o._source.x < c.x + w * g && c.x < o._source.x + (o.width ?? 1) * g
        && o._source.y < c.y + w * g && c.y < o._source.y + (o.height ?? 1) * g)) continue;
      if (["move", "sight"].some((type) => CONFIG.Canvas.polygonBackends[type]
        .testCollision(mid(from, mw), mid(c, w), { type, mode: "any" }))) continue;
      return c;
    }
    return null;`);
  if (!spot) { h.expect(false, "no free square beside the chakuna"); return; }
  await ctx.call("move-token", { tokenId: foe.id, x: spot.x, y: spot.y, elevation: at.elevation ?? 0 });
  await h.pause(800);

  // The wounds on the foe: enabled effects whose origin is the spear item of the placed chakuna.
  const wounds = async () => (await h.effectsFrom(foe, SPEAR.itemId)).filter((e) => !e.disabled).length;
  const use = { caster: creature, ...SPEAR, targets: [foe], consume: false };
  const hpOf = async () => { const v = await h.hp(foe); return typeof v === "number" ? v : Number(v?.value); };

  // 1. A hit wounds the foe.
  if (!await h.useUntil("hit", use, foe)) return;
  await h.until(async () => (await wounds()) > 0, 12);
  const first = await wounds();
  h.log(`after the first hit: wounds on the foe ${first}`);
  h.expect(first === 1, "check 1: a hit leaves one wound on the foe");
  if (first !== 1) return;

  // 2. A second hit on the wounded foe adds no second wound.
  if (!await h.useUntil("hit", use, foe)) return;
  await h.pause(2500);
  const second = await wounds();
  h.log(`after the second hit: wounds on the foe ${second}`);
  h.expect(second === 1, "check 2: a second hit leaves the foe with one wound only");

  // 3. The foe, hurt, casts a healing spell on itself: the wound closes. The connector's use cuts dnd5e's follow-up rolls, so
  // the card's healing is rolled here when the resolution waits for it (as the played Negative Energy Flood scenario does).
  const cure = await h.give(foe, CURE, { spell: true });
  await h.setHp(foe, 10);
  const used = await ctx.use({ tokenId: foe.id, itemId: cure, activityId: CURE_HEAL, targetTokenIds: [foe.id], consume: false });
  if (used?.used === false || !used?.usageMessageId) {
    throw new Error(`the use of activity ${CURE_HEAL} was refused (${used?.reason ?? used?.error ?? "no usage message"})`);
  }
  let state = null;
  for (let k = 0; k < 8 && !state; k++) { state = await ctx.resolution(used.usageMessageId); if (!state) await h.pause(500); }
  if (/^awaiting(Rolls|Damage|Healing)$/.test(state?.step ?? "")) await ctx.engine("rollCard", { messageId: used.usageMessageId }).catch(() => null);
  await ctx.settle(used.usageMessageId, { timeoutMs: 45000 });
  const healed = await h.until(async () => (await wounds()) === 0, 16);
  h.log(`after the healing spell: hit points ${await hpOf()}, wounds on the foe ${await wounds()}`);
  h.expect(healed && (await hpOf()) > 10, "check 3: the healing spell restores hit points and closes the wound");
});
