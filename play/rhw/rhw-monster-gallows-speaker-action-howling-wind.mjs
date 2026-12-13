// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import(
  "./rhw-monster-gallows-speaker-action-howling-wind.json", { with: { type: "json" } })).default;
// The monster is placed from its compendium actor; the feature is its own embedded item (the id at the end of the item uuid
// Compendium.dnd-ravenloft-horrors-within.actors.Actor.rhwGallowsSpeake.Item.e0roIguDxJ1VLbNQ).
const CREATURE = ["Compendium.dnd-ravenloft-horrors-within.actors.Actor.rhwGallowsSpeake", "rhwGallowsSpeake"];
const ITEM = "e0roIguDxJ1VLbNQ";
const ACTIVITY = "1gyDqaHiLPf62fSO";
const VICTIM = "mmBanditCaptain0";
// A spell with a Verbal component, lent to the victim for the run.
const SPELL = "Compendium.dnd-players-handbook.spells.Item.phbsplFalseLife0";
const SPELL_USE = "dnd5eactivity000";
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

// covers: a creature that fails the save is Frightened and also silenced, and its own Verbal spell is then stopped by the engine.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const cast = await h.cast({ speaker: CREATURE }, { near: "Lanceur", disposition: -1 });
  const speaker = cast?.speaker;
  const others = speaker ? await h.cast({ victim: VICTIM }, { near: "Cible", disposition: 1 }) : null;
  const victim = others?.victim;
  if (!speaker || !victim) { h.expect(false, "the creatures could not be placed"); return; }
  const spellId = await h.give(victim, SPELL, { spell: true });
  await h.pause(1000);
  const spot = await h.script(BESIDE(speaker.id, victim.id));
  if (!spot) { h.expect(false, "no free square beside the speaker"); return; }
  await ctx.call("move-token", { tokenId: victim.id, x: spot.x, y: spot.y, elevation: 0 });
  await h.pause(1000);

  // The cone is posed on the victim's square; the use is tried until the victim fails its save.
  const area = { shape: "rectangle", ...(await ctx.box(victim)) };
  const done = await h.useUntil("failedSave",
    { caster: speaker, itemId: ITEM, activityId: ACTIVITY, targets: [victim], consume: false, area }, victim);
  if (!done) return;
  await h.pause(1500);
  const frightened = await h.hasStatus(victim, "frightened");
  const silenced = await h.hasStatus(victim, "silenced");
  h.log(`after a failed save: Frightened ${frightened}, silenced ${silenced}`);
  h.expect(frightened && silenced, "check 1: the failed save leaves the victim Frightened and silenced by the same effect");

  // The victim tries its Verbal spell as a player would: the engine's warning about Verbal spells stops it.
  await h.playerUse({ caster: victim, itemId: spellId, activityId: SPELL_USE });
  const warned = await h.warned("silenced");
  h.log(`Verbal spell attempt warned: ${warned}`);
  h.expect(warned, "check 2: casting a spell with a Verbal component is stopped while the effect lasts");
});
