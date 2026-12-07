// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import(
  "./xmm-monster-intellect-devourer-action-steal-body.json", { with: { type: "json" } })).default;
// The devourer placed from its compendium actor (actorUuid); the feature is its own embedded item (the id at the end of the
// item uuid), used on the placed actor.
const CREATURE = "Compendium.dnd-monster-manual.actors.Actor.mmIntellectDevou";
const ITEM = "mmStealBody00000";
const ACTIVITY = "dKA6FqhkPRD5rLhA";
// Three Medium humanoids: one with too many hit points, one not incapacitated, one the feature may take.
const HUMANOID = "mmBanditCaptain0";
// covers: an incapacitated humanoid above 10 hit points and a humanoid at 5 hit points that is not incapacitated are both left
// unaffected (no save); an incapacitated humanoid at 5 hit points makes the save, and a failure is reached (a success is tried
// again, at most 20 times). Without the rule the first two would roll the save like anyone else.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const cast = await h.cast({ creature: CREATURE }, { near: "Lanceur", disposition: -1 });
  const creature = cast?.creature;
  const others = creature
    ? await h.cast({ sturdy: HUMANOID, awake: HUMANOID, prey: HUMANOID }, { near: "Cible", disposition: 1 }) : null;
  const { sturdy, awake, prey } = others ?? {};
  if (!creature || !sturdy || !awake || !prey) { h.expect(false, "the creatures could not be placed"); return; }
  await h.pause(1000);
  // Each stands within 5 feet of the devourer, on a free square touching it, with no wall in between.
  const at = await ctx.position(creature);
  const beside = (token) => h.script(`const g = canvas.scene.grid.size; const at = { x: ${Number(at.x)}, y: ${Number(at.y)} };
    const me = canvas.scene.tokens.get(${JSON.stringify(creature.id)}); const mw = Math.max(1, Math.ceil(me.width ?? 1));
    const rest = canvas.scene.tokens.contents.filter((t) => t.id !== ${JSON.stringify(token.id)});
    const mid = (p, n) => ({ x: p.x + n * g / 2, y: p.y + n * g / 2 });
    for (let dx = -1; dx <= mw; dx++) for (let dy = -1; dy <= mw; dy++) {
      if (dx > -1 && dx < mw && dy > -1 && dy < mw) continue;
      const c = { x: at.x + dx * g, y: at.y + dy * g };
      if (c.x < 0 || c.y < 0 || c.x + g > canvas.dimensions.width || c.y + g > canvas.dimensions.height) continue;
      if (rest.some((o) => o._source.x < c.x + g && c.x < o._source.x + (o.width ?? 1) * g
        && o._source.y < c.y + g && c.y < o._source.y + (o.height ?? 1) * g)) continue;
      if (["move", "sight"].some((type) => CONFIG.Canvas.polygonBackends[type]
        .testCollision(mid(at, mw), mid(c, 1), { type, mode: "any" }))) continue;
      return c;
    }
    return null;`);
  for (const token of [sturdy, awake, prey]) {
    const spot = await beside(token);
    if (!spot) { h.expect(false, "no free square beside the devourer"); return; }
    await ctx.call("move-token", { tokenId: token.id, x: spot.x, y: spot.y, elevation: at.elevation ?? 0 });
    await h.pause(800);
  }
  // The sturdy one is incapacitated with plenty of hit points; the awake one is low but not incapacitated; the prey is both.
  await h.status(sturdy, "incapacitated");
  await h.status(prey, "incapacitated");
  await h.setHp(sturdy, 200);
  await h.setHp(awake, 5);
  await h.pause(800);

  const spared = async (token, label) => {
    const done = await h.use({ caster: creature, itemId: ITEM, activityId: ACTIVITY, targets: [token], consume: false });
    await h.pause(2500);
    const of = done.of(token);
    h.log(`${label}: unaffected ${JSON.stringify(of?.unaffected ?? null)}, save ${JSON.stringify(of?.save ?? null)}`);
    return !!of?.unaffected && !of?.save;
  };
  h.expect(await spared(sturdy, "incapacitated, 200 hit points"),
    "check 1: an incapacitated humanoid above 10 hit points is left unaffected");
  h.expect(await spared(awake, "not incapacitated, 5 hit points"),
    "check 2: a humanoid at 5 hit points that is not incapacitated is left unaffected");

  // The prey: the save is rolled; a success is tried again until it fails (its hit points kept at 5 each time).
  let failed = null;
  for (let n = 0; n < 20 && !failed; n++) {
    const placed = await h.fresh(prey);
    await h.setHp(prey, 5);
    const done = await h.use({ caster: creature, itemId: ITEM, activityId: ACTIVITY, targets: [prey], consume: false });
    await h.pause(2000);
    const of = done.of(prey);
    h.log(`prey, try ${n + 1}: unaffected ${JSON.stringify(of?.unaffected ?? null)}, outcome ${done.outcome(prey)}`);
    if (of?.unaffected) break;
    if (done.outcome(prey) === "failedSave") { failed = done; break; }
    const ids = (await placed()).map((e) => e?._id ?? e?.id).filter(Boolean);
    if (ids.length) {
      await h.script(`const a = ${h.actorOf(prey)}; await a?.deleteEmbeddedDocuments("ActiveEffect", `
        + `${JSON.stringify(ids)}.filter((id) => a.effects.has(id))); return true;`).catch(() => null);
    }
  }
  h.expect(!!failed && !failed.of(prey)?.unaffected,
    "check 3: an incapacitated humanoid at 5 hit points makes the save and can fail it");
});
