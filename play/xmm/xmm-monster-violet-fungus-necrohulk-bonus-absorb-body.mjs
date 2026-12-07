// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import(
  "./xmm-monster-violet-fungus-necrohulk-bonus-absorb-body.json", { with: { type: "json" } })).default;
// Compendium.dnd-monster-manual.actors.Actor.mmVioletFungusNe.Item.mmAbsorbBody0000
const CREATURE = "mmVioletFungusNe";
const ITEM = "mmAbsorbBody0000";
const ACTIVITY = "YqWqaRXxaKFCH6P8";
// A Medium creature the feature may take, a Large one and a Tiny one it may not.
const ALLOWED = "mmBanditCaptain0";
const LARGE = "mmOgre0000000000";
const TINY = "mmPixie000000000";

export default handWritten(json, async (h) => {
  const { ctx } = h;
  const cast = await h.cast({ creature: CREATURE }, { near: "Lanceur", disposition: -1 });
  const creature = cast?.creature;
  const others = creature ? await h.cast({ allowed: ALLOWED, large: LARGE, tiny: TINY }, { near: "Cible", disposition: -1 }) : null;
  const { allowed, large, tiny } = others ?? {};
  if (!creature || !allowed || !large || !tiny) { h.expect(false, "the creatures could not be placed"); return; }
  await h.pause(1000);
  // Each one stands beside the necrohulk (the feature reaches 5 feet), on a free square with no wall in between.
  const at = await ctx.position(creature);
  const beside = (token) => h.script(`const g = canvas.scene.grid.size; const at = { x: ${Number(at.x)}, y: ${Number(at.y)} };
    const me = canvas.scene.tokens.get(${JSON.stringify(creature.id)}); const size = (me?.width ?? 1);
    const rest = canvas.scene.tokens.contents.filter((t) => t.id !== ${JSON.stringify(token.id)});
    const centre = (p) => ({ x: p.x + g / 2, y: p.y + g / 2 });
    const steps = [];
    for (let dx = -1; dx <= size; dx++) for (let dy = -1; dy <= size; dy++) {
      if (dx >= 0 && dx < size && dy >= 0 && dy < size) continue;
      steps.push([dx, dy]);
    }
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
  for (const token of [allowed, large, tiny]) {
    const spot = await beside(token);
    if (!spot) { h.expect(false, "no free square beside the necrohulk"); return; }
    await ctx.call("move-token", { tokenId: token.id, x: spot.x, y: spot.y, elevation: at.elevation ?? 0 });
    await h.pause(800);
  }

  // The Large and the Tiny creature: the use leaves each unaffected, whatever its save would have been.
  for (const [token, label] of [[large, "check 1: a Large creature"], [tiny, "check 2: a Tiny creature"]]) {
    const no = await h.use({ caster: creature, itemId: ITEM, activityId: ACTIVITY, targets: [token], consume: false });
    await h.pause(2500);
    const spared = no.of(token);
    const restrained = await h.hasStatus(token, "restrained");
    h.log(`${label}: unaffected ${JSON.stringify(spared?.unaffected ?? null)}, save ${JSON.stringify(spared?.save ?? null)},`
      + ` restrained ${restrained}`);
    h.expect(!!spared?.unaffected && !restrained, `${label} is left unaffected and not restrained`);
  }

  // The Medium creature: on a failed save it is restrained, and rolls Constitution saves (only those) with Disadvantage.
  const save = (ability) => h.script(`const rolls = await ${h.actorOf(allowed)}
      .rollSavingThrow({ ability: ${JSON.stringify(ability)} }, { configure: false }, { create: false });
    const roll = Array.isArray(rolls) ? rolls[0] : rolls; return roll?.options?.advantageMode ?? null;`, 15000);
  const yes = await h.useUntil("failedSave", { caster: creature, itemId: ITEM, activityId: ACTIVITY, targets: [allowed],
    consume: false }, allowed);
  await h.pause(2000);
  const restrained = await h.hasStatus(allowed, "restrained");
  const grafted = { con: await save("con"), wis: await save("wis") };
  h.log(`Medium target: restrained ${restrained}, Constitution save ${grafted.con}, Wisdom save ${grafted.wis} (-1 is Disadvantage)`);
  h.expect(!!yes && restrained && grafted.con === -1 && grafted.wis === 0,
    "check 3: a Medium creature that fails is restrained and rolls Constitution saves with Disadvantage, other saves normally");
});
