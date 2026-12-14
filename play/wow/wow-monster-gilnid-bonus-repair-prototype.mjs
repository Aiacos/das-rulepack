// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import(
  "./wow-monster-gilnid-bonus-repair-prototype.json", { with: { type: "json" } })).default;
// The monster is placed from its compendium actor; the feature is its own embedded item
// (Compendium.dnd-world-warcraft.actors.Actor.wowGilnidXx1rAop.Item.lxwG5mnvoIcqhJVg), used on the placed actor.
const CREATURE = ["Compendium.dnd-world-warcraft.actors.Actor.wowGilnidXx1rAop", "wowGilnidXx1rAop"];
const ITEM = "lxwG5mnvoIcqhJVg";
const ACTIVITY = "vIfQNwdWfpUF8v2F";
// A Construct the repair may mend, and a Humanoid it may not.
const CONSTRUCT = "mmAnimatedArmor0";
const HUMANOID = "mmBanditCaptain0";

// covers: a wounded Humanoid beside the creature is left unaffected by the repair and keeps its hit points; a wounded Construct
// beside it regains hit points. Without the rule both would be healed: the item's data does not restrict the creature type.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const cast = await h.cast({ tinker: CREATURE }, { near: "Lanceur", disposition: -1 });
  const tinker = cast?.tinker ?? null;
  const others = tinker ? await h.cast({ armor: CONSTRUCT, captain: HUMANOID }, { near: "Cible", disposition: -1 }) : null;
  const { armor, captain } = others ?? {};
  if (!tinker || !armor || !captain) { h.expect(false, "the creatures could not be placed"); return; }
  await h.pause(1000);
  // Both stand beside the creature (the repair reaches 5 feet), on free squares with no wall in between.
  const at = await ctx.position(tinker);
  const beside = (token) => h.script(`const g = canvas.scene.grid.size; const at = { x: ${Number(at.x)}, y: ${Number(at.y)} };
    const rest = canvas.scene.tokens.contents.filter((t) => t.id !== ${JSON.stringify(token.id)});
    const centre = (p) => ({ x: p.x + g / 2, y: p.y + g / 2 });
    const steps = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]];
    for (const [dx, dy] of steps) {
      const c = { x: at.x + dx * g, y: at.y + dy * g };
      const w = canvas.scene.tokens.get(${JSON.stringify(token.id)}).width ?? 1;
      if (rest.some((o) => o._source.x < c.x + w * g && c.x < o._source.x + (o.width ?? 1) * g
        && o._source.y < c.y + w * g && c.y < o._source.y + (o.height ?? 1) * g)) continue;
      if (["move", "sight"].some((type) => CONFIG.Canvas.polygonBackends[type]
        .testCollision(centre(at), centre(c), { type, mode: "any" }))) continue;
      return c;
    }
    return null;`);
  for (const token of [armor, captain]) {
    const spot = await beside(token);
    if (!spot) { h.expect(false, "no free square beside the creature"); return; }
    await ctx.call("move-token", { tokenId: token.id, x: spot.x, y: spot.y, elevation: at.elevation ?? 0 });
    await h.pause(800);
  }

  // The Humanoid: the repair leaves it unaffected (5: under its maximum, so no reading is the cut of hit points set above it).
  await h.setHp(captain, 5);
  const no = await h.use({ caster: tinker, itemId: ITEM, activityId: ACTIVITY, targets: [captain], consume: false, rollDamage: true });
  await h.pause(2500);
  const spared = no.of(captain);
  const captainHp = await h.hp(captain);
  h.log(`humanoid: unaffected ${JSON.stringify(spared?.unaffected ?? null)}, hit points ${captainHp}`);
  h.expect(spared?.unaffected?.reason === "type" && captainHp === 5, "check 1: a Humanoid is left unaffected by the repair");

  // The Construct: the repair heals it (at least 3 from three eight-sided dice).
  await h.setHp(armor, 5);
  await h.use({ caster: tinker, itemId: ITEM, activityId: ACTIVITY, targets: [armor], consume: false, rollDamage: true });
  const healed = await h.until(async () => (await h.hp(armor)) >= 8, 16);
  h.log(`construct: hit points ${await h.hp(armor)}`);
  h.expect(healed, "check 2: a Construct regains hit points from the repair");
});
