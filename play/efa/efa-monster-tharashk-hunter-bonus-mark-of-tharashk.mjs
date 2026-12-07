// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./efa-monster-tharashk-hunter-bonus-mark-of-tharashk.json", { with: { type: "json" } })).default;
// The monster is placed from its compendium actor; the feature is its own embedded item (the id at the end of the item uuid
// Compendium.dnd-forge-artificer.actors.Actor.efaTharashkHunte.Item.M2fIEIcFCTNU8JJr).
const CREATURE = ["Compendium.dnd-forge-artificer.actors.Actor.efaTharashkHunte", "efaTharashkHunte"];
const ITEM = "M2fIEIcFCTNU8JJr";
const ACTIVITY = "K0ZvrztoPahl41yA";
const EFFECT = "ZmYVutXgEtwpGYcR";
const FIRST = "mmBanditCaptain0";
const SECOND = "mmKnight00000000";
const OTHER = "mmBandit00000000";
// A page script: the first weapon of a token's actor that carries an attack activity, or null.
const WEAPON = (tokenId) => `const actor = canvas.scene.tokens.get(${JSON.stringify(tokenId)})?.actor;
  const w = (actor?.items ?? []).find((i) => (i.type === "weapon") && i.system.activities.some((a) => a.type === "attack"));
  return w ? w.id : null;`;
// The engine's reasons that an attack would be hampered by not seeing an Invisible target.
const UNSEEN = ["target.unseen", "target.invisible"];

// covers: the hunter's attacks on its marked foe have the feature's Advantage, not on an unmarked one; the marked foe made
// Invisible still is seen by the hunter, not by another attacker; marking a second foe ends the first mark.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const cast = await h.cast({ hunter: CREATURE }, { near: "Lanceur", disposition: 1 });
  const hunter = cast?.hunter;
  const foes = hunter ? await h.cast({ first: FIRST, second: SECOND }, { near: "Cible", disposition: -1 }) : null;
  const others = foes ? await h.cast({ other: OTHER }, { near: "Cible lointaine", disposition: 1 }) : null;
  const first = foes?.first;
  const second = foes?.second;
  const other = others?.other;
  if (!hunter || !first || !second || !other) { h.expect(false, "the creatures could not be placed"); return; }
  await h.pause(1200);
  const actor = h.actorOf(hunter);
  const names = await h.script(`const item = ${actor}?.items.get(${JSON.stringify(ITEM)});
    return item ? { item: item.name, effect: item.effects.get(${JSON.stringify(EFFECT)})?.name ?? null } : null;`);
  const hunterWeapon = await h.script(WEAPON(hunter.id));
  const otherWeapon = await h.script(WEAPON(other.id));
  if (!names?.item || !hunterWeapon || !otherWeapon) {
    h.expect(false, "the feature or a weapon with an attack could not be found on the placed creatures");
    return;
  }
  const isMark = (e) => e.name === names.effect || String(e?.origin ?? "").includes(`Item.${ITEM}`);
  // One use of the feature on a creature, without spending anything; a utility activity is read on the actors afterwards.
  const mark = async (target) => {
    const used = await ctx.use({ tokenId: hunter.id, itemId: ITEM, activityId: ACTIVITY, targetTokenIds: [target.id], consume: false });
    if (used?.usageMessageId) await ctx.settle(used.usageMessageId).catch(() => null);
    return used?.used !== false && !!used?.usageMessageId;
  };
  const marks = async (token) => (await h.effects(token)).filter((e) => !e.disabled && isMark(e)).length;
  const reasons = (attacker, target, itemId) => ctx.engine("attackReasons", { attackerId: attacker.id, targetId: target.id, itemId });
  const fromFeature = (r) => (r?.advantage ?? []).includes(`content.${names.item}`);
  const unseen = (r) => (r?.disadvantage ?? []).some((x) => UNSEEN.includes(x));

  // The first foe is marked (the item's own effect, placed by its activity).
  const usedFirst = await mark(first);
  const onFirst = await h.until(async () => (await marks(first)) === 1, 16);
  h.log(`feature "${names.item}", effect "${names.effect}": used ${usedFirst}, marks on the first foe ${await marks(first)}`);
  h.expect(usedFirst && onFirst, "check 1: the feature's mark is placed on the first foe");

  // The hunter's attack on the marked foe has the feature's Advantage; on the unmarked foe it has not.
  const onMarked = await reasons(hunter, first, hunterWeapon);
  const onUnmarked = await reasons(hunter, second, hunterWeapon);
  h.log(`hunter on marked: ${JSON.stringify(onMarked?.advantage ?? null)} — hunter on unmarked: ${JSON.stringify(onUnmarked?.advantage ?? null)}`);
  h.expect(fromFeature(onMarked) && !!onUnmarked && !fromFeature(onUnmarked),
    "check 2: Advantage from the feature against the marked foe only");

  // The marked foe made Invisible: the hunter's attack is not hampered by it, another creature's attack is.
  await h.status(first, "invisible");
  await h.pause(1500);
  const hunterOnHidden = await reasons(hunter, first, hunterWeapon);
  const otherOnHidden = await reasons(other, first, otherWeapon);
  h.log(`invisible marked foe — hunter: ${JSON.stringify(hunterOnHidden?.disadvantage ?? null)}, other: `
    + `${JSON.stringify(otherOnHidden?.disadvantage ?? null)}`);
  h.expect(!!hunterOnHidden && !unseen(hunterOnHidden) && fromFeature(hunterOnHidden) && unseen(otherOnHidden),
    "check 3: the Invisible marked foe gains nothing from it against the hunter, but does against another attacker");

  // The hunter marks the second foe: the first mark ends, the second is placed.
  const usedSecond = await mark(second);
  const moved = await h.until(async () => (await marks(second)) === 1 && (await marks(first)) === 0, 16);
  h.log(`second use ${usedSecond}: marks on the first foe ${await marks(first)}, on the second ${await marks(second)}`);
  h.expect(usedSecond && moved, "check 4: marking another foe ends the first mark");
});
