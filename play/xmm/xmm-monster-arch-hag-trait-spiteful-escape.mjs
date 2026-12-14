// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import(
  "./xmm-monster-arch-hag-trait-spiteful-escape.json", { with: { type: "json" } })).default;
// The hag placed from its compendium actor, as the played Arch-hag scenarios do; the feature is its own embedded item (the id at
// the end of the item uuid), used on the placed actor.
const CREATURE = "mmArchhag0000000";
const ITEM = "mmSpitefulEscape";
const ACTIVITY = "De8r3kF45AYFWARn";
const FOE = "mmBanditCaptain0";
// The radius of the item's own area, in feet.
const FEET = 60;
const ABILITIES = ["str", "dex", "con", "int", "wis", "cha"];
// On the page: the token's effects from the feature, the Disadvantage changes they carry, and the actor's derived roll modes
// for every ability check and saving throw (dnd5e: -1 is Disadvantage).
const READ = (tokenId) => `const a = canvas.scene.tokens.get(${JSON.stringify(tokenId)})?.actor;
  if (!a) return null;
  const fx = a.effects.contents.filter((e) => !e.disabled && String(e.origin ?? "").includes("Item.${ITEM}"));
  const changes = fx.flatMap((e) => Array.from(e.system?.changes ?? e.changes ?? []))
    .filter((c) => /^system\\.abilities\\.[a-z]{3}\\.(check|save)\\.roll\\.mode$/.test(c.key) && Number(c.value) === -1).length;
  const modes = ${JSON.stringify(ABILITIES)}.flatMap((k) => [a.system.abilities[k]?.check?.roll?.mode ?? null,
    a.system.abilities[k]?.save?.roll?.mode ?? null]);
  return { effects: fx.length, changes, modes };`;
// The zones the scene holds (regions, measured templates), so that what the use lays leaves with the run.
const ZONES = `const s = canvas.scene; return [...s.regions.contents.map((r) => "Region." + r.id),
  ...(s.templates?.contents ?? []).map((t) => "MeasuredTemplate." + t.id)];`;
// covers: two foes within the area of the hag's escape receive its curse; without the rule the curse's effect carries no change,
// with it each foe has Disadvantage on every ability check and saving throw.

export default handWritten(json, async (h) => {
  const { ctx } = h;
  const cast = await h.cast({ creature: CREATURE }, { near: "Lanceur", disposition: -1 });
  const creature = cast?.creature;
  const others = creature ? await h.cast({ first: FOE, second: FOE }, { near: "Cible", disposition: 1 }) : null;
  const { first, second } = others ?? {};
  if (!creature || !first || !second) { h.expect(false, "the creatures could not be placed"); return; }
  await h.pause(1000);
  const before = await h.script(ZONES);
  ctx.restore(() => h.script(`const s = canvas.scene; const keep = ${JSON.stringify(before)};
    const r = s.regions.contents.filter((x) => !keep.includes("Region." + x.id)).map((x) => x.id);
    const t = (s.templates?.contents ?? []).filter((x) => !keep.includes("MeasuredTemplate." + x.id)).map((x) => x.id);
    if (r.length) await s.deleteEmbeddedDocuments("Region", r);
    if (t.length) await s.deleteEmbeddedDocuments("MeasuredTemplate", t);
    return true;`, 20000).catch(() => null));

  // Before: the foes roll their checks and saves normally.
  const clean = [await h.script(READ(first.id)), await h.script(READ(second.id))];
  h.log(`before: ${JSON.stringify(clean)}`);
  h.expect(clean.every((r) => r && r.effects === 0 && r.modes.every((m) => m !== -1)),
    "check 1: before the escape, neither foe has Disadvantage on a check or a save");

  // The curse is laid as the hag leaves: a circle of the item's own radius, centred on the hag, in the scene's pixels.
  const box = await ctx.box(creature);
  const grid = await h.script("return { size: canvas.scene.grid.size, distance: canvas.scene.grid.distance };");
  await h.use({ caster: creature, itemId: ITEM, activityId: ACTIVITY, targets: [], consume: false,
    area: { shape: "circle", x: box.x + box.width / 2, y: box.y + box.height / 2, radius: (FEET / grid.distance) * grid.size } });
  const both = await h.until(async () => (await h.effectsFrom(first, ITEM)).length === 1
    && (await h.effectsFrom(second, ITEM)).length === 1, 12);
  await h.pause(1000);
  const after = [await h.script(READ(first.id)), await h.script(READ(second.id))];
  h.log(`after: ${JSON.stringify(after)} (both cursed: ${both})`);
  h.expect(both && after.every((r) => r && r.effects === 1), "check 2: each foe within the area carries the curse");

  // What the rule adds: the curse's effect gives Disadvantage on every ability check and saving throw.
  h.expect(after.every((r) => r && r.changes === ABILITIES.length * 2 && r.modes.length === ABILITIES.length * 2
    && r.modes.every((m) => m === -1)), "check 3: cursed, each foe has Disadvantage on all its ability checks and saves");
});
