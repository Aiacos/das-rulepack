// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import(
  "./efa-monster-dreaming-dark-infiltrator-bonus-mind-curse.json", { with: { type: "json" } })).default;
// The monster is placed from its compendium actor; the feature is its own embedded item (the id at the end of the item uuid
// Compendium.dnd-forge-artificer.actors.Actor.efaDreamingDarkI.Item.Y4Nr1fWPuaomtwSw).
const CREATURE = ["Compendium.dnd-forge-artificer.actors.Actor.efaDreamingDarkI", "efaDreamingDarkI"];
const ITEM = "Y4Nr1fWPuaomtwSw";
const ACTIVITY = "P5QryAQht22Yp2wj";
const EFFECT = "10BIFpH7mRVbppNi";
const FOE = "mmBanditCaptain0";
const BYSTANDER = "mmBandit00000000";
// A page script: a free square beside a token, clear of other tokens, walls and sight blockers, or null.
const BESIDE = (id, me) => `const g = canvas.scene.grid.size; const t = canvas.scene.tokens.get(${JSON.stringify(id)});
  const at = { x: t._source.x, y: t._source.y };
  const rest = canvas.scene.tokens.contents.filter((o) => o.id !== ${JSON.stringify(me)} && o.id !== t.id);
  const centre = (p) => ({ x: p.x + g / 2, y: p.y + g / 2 });
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const c = { x: at.x + dx * g, y: at.y + dy * g };
    if (rest.some((o) => o._source.x < c.x + g && c.x < o._source.x + (o.width ?? 1) * g
      && o._source.y < c.y + g && c.y < o._source.y + (o.height ?? 1) * g)) continue;
    if (["move", "sight"].some((type) => CONFIG.Canvas.polygonBackends[type]
      .testCollision(centre(at), centre(c), { type, mode: "any" }))) continue;
    return c;
  }
  return null;`;
// A page script: the first item of a token's actor that carries an attack activity, or null.
const WEAPON = (tokenId) => `const actor = canvas.scene.tokens.get(${JSON.stringify(tokenId)})?.actor;
  const w = (actor?.items ?? []).find((i) => i.system?.activities?.some?.((a) => a.type === "attack"));
  return w ? w.id : null;`;

// covers: before the curse the foe's attack on the infiltrator has no Disadvantage from it; once a failed save leaves the
// cursed effect, its attack on the infiltrator has it, its attack on a bystander and the infiltrator's own attack do not.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const cast = await h.cast({ infiltrator: CREATURE, bystander: BYSTANDER }, { near: "Lanceur", disposition: 1 });
  const infiltrator = cast?.infiltrator;
  const bystander = cast?.bystander;
  const foe = infiltrator && bystander ? await h.target(FOE) : null;
  if (!infiltrator || !bystander || !foe) { h.expect(false, "the creatures could not be placed"); return; }
  await h.pause(1000);
  // The foe beside the infiltrator (the feature follows a melee hit).
  const spot = await h.script(BESIDE(infiltrator.id, foe.id));
  if (!spot) { h.expect(false, "no free square beside the infiltrator"); return; }
  await ctx.call("move-token", { tokenId: foe.id, x: spot.x, y: spot.y, elevation: 0 });
  await h.pause(1000);

  const actor = h.actorOf(infiltrator);
  const itemName = await h.script(`return ${actor}?.items.get(${JSON.stringify(ITEM)})?.name ?? null;`);
  const effectName = await h.script(`return ${actor}?.items.get(${JSON.stringify(ITEM)})?.effects.get(${JSON.stringify(EFFECT)})?.name ?? null;`);
  const foeWeapon = await h.script(WEAPON(foe.id));
  const ownWeapon = await h.script(WEAPON(infiltrator.id));
  if (!itemName || !foeWeapon || !ownWeapon) { h.expect(false, "the feature or the attacks could not be read"); return; }
  const reasons = (attackerId, targetId, itemId) => ctx.engine("attackReasons", { attackerId, targetId, itemId });
  const fromFeature = (r) => (r?.disadvantage ?? []).includes(`content.${itemName}`);

  // Before any curse: the foe's attack on the infiltrator carries no Disadvantage from the feature.
  const before = await reasons(foe.id, infiltrator.id, foeWeapon);
  h.log(`before the curse, foe on infiltrator: ${JSON.stringify(before?.disadvantage ?? null)}`);
  h.expect(!!before && !fromFeature(before), "check 1: before the curse the foe's attack on the infiltrator has no Disadvantage from it");

  // The feature used on the foe until it fails the save: the item's own effect lands on it.
  const placed = await h.fresh(foe);
  const done = await h.useUntil("failedSave", { caster: infiltrator, itemId: ITEM, activityId: ACTIVITY, targets: [foe], consume: false }, foe);
  if (!done) return;
  const cursed = async () => (await placed()).filter((e) => e.name === effectName || String(e?.origin ?? "").includes(`Item.${ITEM}`));
  const on = await h.until(async () => (await cursed()).length === 1, 12);
  h.expect(on, "check 2: a failed save leaves the feature's cursed effect on the foe");
  if (!on) return;
  await h.pause(800);

  // Cursed: Disadvantage on its attack against the infiltrator only.
  const onInfiltrator = await reasons(foe.id, infiltrator.id, foeWeapon);
  const onBystander = await reasons(foe.id, bystander.id, foeWeapon);
  const byInfiltrator = await reasons(infiltrator.id, foe.id, ownWeapon);
  h.log(`cursed foe on infiltrator: ${JSON.stringify(onInfiltrator?.disadvantage ?? null)} — on bystander: `
    + `${JSON.stringify(onBystander?.disadvantage ?? null)} — infiltrator on foe: ${JSON.stringify(byInfiltrator?.disadvantage ?? null)}`);
  h.expect(fromFeature(onInfiltrator), "check 3: the cursed foe's attack on the infiltrator has the feature's Disadvantage");
  h.expect(!!onBystander && !fromFeature(onBystander) && !!byInfiltrator && !fromFeature(byInfiltrator),
    "check 4: no such Disadvantage on the foe's attack against a bystander, nor on the infiltrator's own attack");
});
