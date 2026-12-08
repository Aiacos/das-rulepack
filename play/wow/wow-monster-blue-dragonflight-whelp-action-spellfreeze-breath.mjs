// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import(
  "./wow-monster-blue-dragonflight-whelp-action-spellfreeze-breath.json", { with: { type: "json" } })).default;
// The whelp is placed from its actor (Compendium.dnd-world-warcraft.actors.Actor.wowBlueDragonfXY); the breath is its own
// embedded item (Compendium.dnd-world-warcraft.actors.Actor.wowBlueDragonfXY.Item.gWAPuZ57SvaiSNck).
const CREATURE = "Compendium.dnd-world-warcraft.actors.Actor.wowBlueDragonfXY";
const ITEM = "gWAPuZ57SvaiSNck";
const BREATH = "r7i6RhCBWAbnUTtX";
const EFFECT = "YwYgpbbzD0Opt62m";
const FOE = "mmBanditCaptain0";
// A cantrip lent to the foe, so that it has a spell to try.
const FIRE_BOLT = "Compendium.dnd-players-handbook.spells.Item.phbsplFireBolt00";
const BOLT_ATTACK = "23hcoYMwc0GUIB6V";

// covers: a foe that fails its save against the whelp's breath carries its effect, and on its own turn its cast of a cantrip
// is stopped by the engine's no-spells warning. Without the rule nothing stops the cast.
export default handWritten(json, async (h) => {
  const cast = await h.cast({ creature: CREATURE }, { near: "Lanceur", disposition: -1 });
  const whelp = cast?.creature;
  const foe = whelp ? await h.target(FOE) : null;
  if (!whelp || !foe) { h.expect(false, "the creatures could not be placed"); return; }
  const boltId = await h.give(foe, FIRE_BOLT, { spell: true });
  await h.pause(1000);
  // A combat with the whelp first: its breath, then the foe's own turn.
  if (!(await h.combat(whelp, foe))) return;
  await h.pause(800);

  // The breath's effect, told by its name read from the whelp's own item: the copy a failed save leaves carries it.
  const name = await h.script(`const item = ${h.actorOf(whelp)}?.items.get(${JSON.stringify(ITEM)});
    return item?.effects.get(${JSON.stringify(EFFECT)})?.name ?? null;`);
  const placed = await h.fresh(foe);
  const frozen = async () => (await placed()).some((e) => e.name === name);

  // The breath laid over the foe's square only, repeated until the foe fails its save.
  const area = { shape: "rectangle", ...(await h.ctx.box(foe)) };
  const done = await h.useUntil("failedSave", { caster: whelp, itemId: ITEM, activityId: BREATH, targets: [foe],
    consume: false, area }, foe);
  const on = !!done && (await h.until(frozen, 8));
  h.expect(!!name && on, "check 1: the foe fails its save and carries the breath's effect");
  if (!on) return;
  await h.setHp(foe, 100);

  // The foe's own turn: it tries its cantrip at the whelp, as a player would; the engine's no-spells warning stops it.
  if (!(await h.nextTurn())) return;
  await h.pause(1000);
  await h.script(`canvas.tokens.setTargets([${JSON.stringify(whelp.id)}]); return true;`);
  await h.playerUse({ caster: foe, itemId: boltId, activityId: BOLT_ATTACK });
  const warned = await h.warned("noSpells");
  await h.script("canvas.tokens.setTargets([]); return true;");
  h.log(`no-spells warning seen: ${warned}`);
  h.expect(warned, "check 2: while it carries the effect, the foe's cast is stopped by the engine's no-spells warning");
});
