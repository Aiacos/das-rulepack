// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import(
  "./rhw-monster-ankhtepot-legendary-hand-of-fate.json", { with: { type: "json" } })).default;
// The creature placed from its compendium actor (uuid, then id, as the played monster scenarios outside the Monster Manual do);
// the feature is its own embedded item (the id at the end of the item uuid), used on the placed actor.
const CREATURE = ["Compendium.dnd-ravenloft-horrors-within.actors.Actor.rhwAnkhtepot0000", "rhwAnkhtepot0000"];
const ITEM = "Lvm4rOAMHMogiXSG";
const ACTIVITY = "ZE9r1qXQCUzucMAU";
// The creature the feature may take (Medium), and one it may not (Huge).
const ALLOWED = "mmBanditCaptain0";
const REFUSED = "mmGiantApe000000";
// covers: a Huge creature is unaffected (no save, hit points kept); a Medium one takes the force damage, halved or not, so the
// activity itself works. Without the rule the Huge one takes damage too. Nothing depends on the dice.

export default handWritten(json, async (h) => {
  const { ctx } = h;
  const cast = await h.cast({ creature: CREATURE }, { near: "Lanceur", disposition: -1 });
  const creature = cast?.creature;
  const others = creature ? await h.cast({ allowed: ALLOWED, refused: REFUSED }, { near: "Cible", disposition: -1 }) : null;
  const { allowed, refused } = others ?? {};
  if (!creature || !allowed || !refused) { h.expect(false, "the creatures could not be placed"); return; }
  await h.pause(1000);
  // Both stand near the creature (the range is 60 feet), on free squares with no wall in between.
  const at = await ctx.position(creature);
  const beside = (token) => h.script(`const g = canvas.scene.grid.size; const at = { x: ${Number(at.x)}, y: ${Number(at.y)} };
    const rest = canvas.scene.tokens.contents.filter((t) => t.id !== ${JSON.stringify(token.id)});
    const centre = (p) => ({ x: p.x + g / 2, y: p.y + g / 2 });
    const steps = [[1, 0], [-1, 0], [0, 1], [0, -1], [2, 0], [-2, 0], [0, 2], [0, -2], [3, 0], [-3, 0], [0, 3], [0, -3],
      [3, 3], [-3, -3], [3, -3], [-3, 3], [4, 0], [-4, 0], [0, 4], [0, -4]];
    const w = canvas.scene.tokens.get(${JSON.stringify(token.id)}).width ?? 1;
    for (const [dx, dy] of steps) {
      const c = { x: at.x + dx * g, y: at.y + dy * g };
      if (c.x < 0 || c.y < 0 || c.x + w * g > canvas.dimensions.width || c.y + w * g > canvas.dimensions.height) continue;
      if (rest.some((o) => o._source.x < c.x + w * g && c.x < o._source.x + (o.width ?? 1) * g
        && o._source.y < c.y + w * g && c.y < o._source.y + (o.height ?? 1) * g)) continue;
      if (["move", "sight"].some((type) => CONFIG.Canvas.polygonBackends[type]
        .testCollision(centre(at), centre(c), { type, mode: "any" }))) continue;
      return c;
    }
    return null;`);
  for (const token of [allowed, refused]) {
    const spot = await beside(token);
    if (!spot) { h.expect(false, "no free square near the creature"); return; }
    await ctx.call("move-token", { tokenId: token.id, x: spot.x, y: spot.y, elevation: at.elevation ?? 0 });
    await h.pause(800);
  }

  // The Huge creature: the use leaves it unaffected, whatever its save would have been.
  await h.setHp(refused, 200);
  const no = await h.use({ caster: creature, itemId: ITEM, activityId: ACTIVITY, targets: [refused], consume: false });
  await h.pause(2500);
  const spared = no.of(refused);
  h.log(`refused target: unaffected ${JSON.stringify(spared?.unaffected ?? null)}, save ${JSON.stringify(spared?.save ?? null)},`
    + ` hit points ${await h.hp(refused)}`);
  h.expect(!!spared?.unaffected && (await h.hp(refused)) === 200, "check 1: a creature larger than Large is left unaffected");

  // The Medium creature: it takes the force damage (2d8 + 5, at least 3 even halved on a success).
  await h.setHp(allowed, 200);
  const yes = await h.use({ caster: creature, itemId: ITEM, activityId: ACTIVITY, targets: [allowed], consume: false });
  await h.pause(2500);
  const hit = yes.of(allowed);
  await h.until(async () => (await h.hp(allowed)) < 200, 8);
  const left = await h.hp(allowed);
  h.log(`allowed target: unaffected ${JSON.stringify(hit?.unaffected ?? null)}, save ${JSON.stringify(hit?.save ?? null)},`
    + ` hit points ${left}`);
  h.expect(!hit?.unaffected && left < 200, "check 2: a Medium creature takes the force damage");
});
