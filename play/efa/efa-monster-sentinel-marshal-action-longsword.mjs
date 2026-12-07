// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./efa-monster-sentinel-marshal-action-longsword.json", { with: { type: "json" } })).default;
// The monster is placed from its compendium actor; the feature is its own embedded item (the id at the end of the item uuid
// Compendium.dnd-forge-artificer.actors.Actor.efaSentinelMarsh.Item.WoHnqFrL9QuOcKAM).
const CREATURE = ["Compendium.dnd-forge-artificer.actors.Actor.efaSentinelMarsh", "efaSentinelMarsh"];
const SWORD = { itemId: "WoHnqFrL9QuOcKAM", activityId: "1Ig07KEnwOwYKn0L" };
const FOE = "mmBanditCaptain0";
const SCIMITAR = { itemId: "w3cX0piuU875Hc2M", activityId: "YOx3cikY6oPu6Ojh" };
// A free square beside a token, with no wall in between.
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

// covers: a hit leaves the effect; a third creature attacking the marked foe rolls normally and leaves it; the foe's next attack
// has Disadvantage and spends it, the one after is normal; unspent, it ends when the marshal's next turn starts.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const cast = await h.cast({ marshal: CREATURE, helper: FOE }, { near: "Cible lointaine", disposition: -1 });
  const marshal = cast?.marshal;
  const helper = cast?.helper;
  const others = marshal && helper ? await h.cast({ foe: FOE }, { near: "Lanceur", disposition: 1 }) : null;
  const foe = others?.foe;
  if (!marshal || !helper || !foe) { h.expect(false, "the creatures could not be placed"); return; }
  await h.pause(1000);
  // The foe beside the marshal, the marshal's helper beside the foe.
  const foeAt = await h.script(BESIDE(marshal.id, foe.id));
  if (!foeAt) { h.expect(false, "no free square beside the marshal"); return; }
  await ctx.call("move-token", { tokenId: foe.id, x: foeAt.x, y: foeAt.y, elevation: 0 });
  await h.pause(1000);
  const helperAt = await h.script(BESIDE(foe.id, helper.id));
  if (!helperAt) { h.expect(false, "no free square beside the foe"); return; }
  await ctx.call("move-token", { tokenId: helper.id, x: helperAt.x, y: helperAt.y, elevation: 0 });
  await h.pause(1000);
  await h.combat(marshal, foe);
  await h.pause(800);
  // What the longsword left on the foe, and the mode of the last attack roll a token made (1, 0, -1).
  const sapped = async () => (await h.effectsFrom(foe, SWORD.itemId)).length;
  const lastMode = (token) => h.script(`const m = game.messages.contents
    .filter((x) => x.type === "attack" && x.speaker?.token === ${JSON.stringify(token.id)}).at(-1);
    return m?.rolls?.[0]?.options?.advantageMode ?? null;`);
  const strike = async (attacker, target) => {
    await h.setHp(target, 80);
    await h.use({ caster: attacker, ...SCIMITAR, targets: [target], consume: false });
    await h.pause(1500);
    return lastMode(attacker);
  };

  // A blow that lands leaves the effect on the foe.
  if (!await h.useUntil("hit", { caster: marshal, ...SWORD, targets: [foe], consume: false }, foe)) return;
  await h.pause(1500);
  const marked = await sapped();
  h.expect(marked === 1, "check 1: a hit leaves the longsword's effect on the target");

  // Another creature attacking the marked foe is not hindered, and does not spend the foe's effect.
  const byHelper = await strike(helper, foe);
  const kept = await sapped();
  h.log(`the helper attacks the marked foe: mode ${byHelper}, effect ${kept}`);
  h.expect(byHelper === 0 && kept === 1, "check 2: an attack against the marked creature is rolled normally and leaves the effect");

  // The foe's next attack roll is rolled with Disadvantage, and the effect is spent; the one after is not.
  const first = await strike(foe, marshal);
  const left = await sapped();
  const second = await strike(foe, marshal);
  h.log(`effect on the foe ${marked} -> ${left}; its attack rolls: mode ${first}, then ${second}`);
  h.expect(first === -1 && left === 0, "check 3: the target's next attack roll has Disadvantage and spends the effect");
  h.expect(second === 0, "check 4: its following attack roll is normal");

  // Unspent, the effect ends when the marshal's next turn starts.
  if (!await h.useUntil("hit", { caster: marshal, ...SWORD, targets: [foe], consume: false }, foe)) return;
  await h.pause(1500);
  const again = await sapped();
  await h.nextTurn();
  const duringFoeTurn = await sapped();
  await h.nextTurn();
  const gone = await h.until(async () => (await sapped()) === 0, 10);
  h.log(`a second effect: ${again} after the hit, ${duringFoeTurn} during the foe's turn, gone at the marshal's turn: ${gone}`);
  h.expect(again === 1 && duringFoeTurn === 1 && gone, "check 5: unspent, the effect ends at the start of the marshal's next turn");
});
