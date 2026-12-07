// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./xphb-spell-magic-jar.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.dnd-players-handbook.spells.Item.phbsplMagicJar00";
const CAST = "rWrSlmlxvdtAcieq";

// covers: cast with no target picked, the Catatonic effect lands on the caster, who then reports no Reactions and a walking
// Speed of 0 in the engine's prepared statistics.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const caster = await h.caster();
  if (!caster) { h.expect(false, "the caster could not be found"); return; }
  const itemId = await h.give(caster, ITEM, { spell: true });
  await h.pause(800);
  const stats = () => ctx.engine("stats", { tokenId: caster.id }).catch(() => null);
  const before = await stats();
  h.log(`before: reactionBlocked ${before?.reactionBlocked}, walk ${before?.speeds?.walk}, speed ${JSON.stringify(before?.speed)}`);
  const placed = await h.fresh(caster);
  // Whatever the cast leaves on the caster is taken off at the end of the run.
  ctx.restore(async () => {
    const ids = (await placed().catch(() => [])).map((e) => e?._id ?? e?.id).filter(Boolean);
    if (ids.length) {
      await h.script(`const a = ${h.actorOf(caster)}; await a?.deleteEmbeddedDocuments("ActiveEffect", `
        + `${JSON.stringify(ids)}.filter((id) => a.effects.has(id))); return true;`).catch(() => null);
    }
  });

  // No target is picked: the rule makes the self-range casting land on its user.
  await h.use({ caster, itemId, activityId: CAST, targets: [], consume: false });
  // The effect is read among those new on the caster since the start (its origin is the cast copy, not the lent item).
  const landed = await h.until(async () => (await placed()).length === 1, 16);
  const own = await placed();
  h.log(`effects from the spell on the caster: ${own.map((e) => e.name).join(", ") || "none"}`);
  h.expect(landed && before?.reactionBlocked === false, "check 1: with no target picked, the casting places its effect on the caster");

  const after = await stats();
  h.log(`after: reactionBlocked ${after?.reactionBlocked}, walk ${after?.speeds?.walk}, speed ${JSON.stringify(after?.speed)}`);
  h.expect(after?.reactionBlocked === true, "check 2: the caster carrying the effect cannot take Reactions");
  h.expect(Number(before?.speeds?.walk) > 0 && Number(after?.speeds?.walk) === 0,
    "check 3: the caster carrying the effect has a walking Speed of 0");
});
