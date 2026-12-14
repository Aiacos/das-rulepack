// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import(
  "./rhw-monster-harkon-lukas-action-bite-dire-wolf-or-hybrid-form-only.json", { with: { type: "json" } })).default;
// The monster is placed from its compendium actor; the feature is its own embedded item
// (Compendium.dnd-ravenloft-horrors-within.actors.Actor.rhwHarkonLukas00.Item.bkbAP80CotZv5I6H), used on the placed actor.
const CREATURE = ["Compendium.dnd-ravenloft-horrors-within.actors.Actor.rhwHarkonLukas00", "rhwHarkonLukas00"];
const ITEM = "bkbAP80CotZv5I6H";
// The Constitution save a bite hit asks for: the curse follows a failure, the immunity a success.
const SAVE = "IehKJFZIPkj50UpU";
const MARK = "immune:harkon-lukas-curse";
const BEAST = "mmWolf0000000000";
const HUMANOID = "mmBanditCaptain0";
const TRIES = 20;

// covers: a wolf that fails the save is not cursed (the item's own Cursed effect would land on it without the rule); a bandit
// captain that fails it is cursed; a second captain that succeeds carries the immunity mark, and once marked a failed save
// leaves it uncursed.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const cast = await h.cast({ creature: CREATURE }, { near: "Lanceur", disposition: 1 });
  const harkon = cast?.creature ?? null;
  const foes = harkon ? await h.cast({ beast: BEAST, first: HUMANOID, second: HUMANOID }, { near: "Cible", disposition: -1 }) : null;
  const { beast, first, second } = foes ?? {};
  if (!harkon || !beast || !first || !second) { h.expect(false, "the creatures could not be placed"); return; }
  // The official item's effects name an image of another game system (systems/black-flag/...), which Foundry cannot load: an
  // "Invalid Asset" error, from the data and not from the rule. The placed copy (removed after the run) gets a core image.
  const fixed = await h.script(`const a = canvas.scene.tokens.get(${JSON.stringify(harkon.id)})?.actor; let n = 0;
    for (const i of a?.items ?? []) for (const e of i.effects) if (String(e.img ?? "").startsWith("systems/black-flag/")) {
      await e.update({ img: "icons/svg/aura.svg" }); n += 1; }
    return n;`);
  h.log(`effects of the placed copy given a loadable image: ${fixed}`);
  await h.pause(1000);
  // Three free squares touching the creature (whatever its size), with no wall in between: the bite is a melee attack.
  const at = await ctx.position(harkon);
  const moving = [beast.id, first.id, second.id];
  const spots = await h.script(`const g = canvas.scene.grid.size; const at = { x: ${Number(at.x)}, y: ${Number(at.y)} };
    const me = canvas.scene.tokens.get(${JSON.stringify(harkon.id)}); const mw = me.width ?? 1;
    const moving = ${JSON.stringify(moving)};
    const rest = canvas.scene.tokens.contents.filter((t) => !moving.includes(t.id));
    const mid = (p, n) => ({ x: p.x + n * g / 2, y: p.y + n * g / 2 });
    const found = [];
    for (let dx = -1; dx <= mw; dx++) for (let dy = -1; dy <= mw; dy++) {
      if (dx > -1 && dx < mw && dy > -1 && dy < mw) continue;
      const c = { x: at.x + dx * g, y: at.y + dy * g };
      if (c.x < 0 || c.y < 0 || c.x + g > canvas.dimensions.width || c.y + g > canvas.dimensions.height) continue;
      if (rest.some((o) => o._source.x < c.x + g && c.x < o._source.x + (o.width ?? 1) * g
        && o._source.y < c.y + g && c.y < o._source.y + (o.height ?? 1) * g)) continue;
      if (["move", "sight"].some((type) => CONFIG.Canvas.polygonBackends[type]
        .testCollision(mid(at, mw), mid(c, 1), { type, mode: "any" }))) continue;
      found.push(c);
      if (found.length === 3) return found;
    }
    return null;`);
  if (!spots) { h.expect(false, "no three free squares beside the creature"); return; }
  for (const [foe, spot] of [[beast, spots[0]], [first, spots[1]], [second, spots[2]]]) {
    await ctx.call("move-token", { tokenId: foe.id, x: spot.x, y: spot.y, elevation: at.elevation ?? 0 });
    await h.pause(800);
  }
  const use = (foe) => ({ caster: harkon, itemId: ITEM, activityId: SAVE, targets: [foe], consume: false });
  const marked = (foe) => h.script(`return !!${h.actorOf(foe)}?.effects.some((e) => e.getFlag("dnd5e-combat", "mark") === ${JSON.stringify(MARK)});`);

  // A beast fails the save: no curse.
  const beastFailed = await h.useUntil("failedSave", use(beast), beast);
  if (!beastFailed) return;
  await h.pause(2500);
  const beastCursed = await h.hasStatus(beast, "cursed");
  h.log(`beast after a failed save: cursed ${beastCursed}`);
  h.expect(!beastCursed, "check 1: a non-humanoid that fails the save is not cursed");

  // A humanoid fails the save: cursed.
  const firstFailed = await h.useUntil("failedSave", use(first), first);
  if (!firstFailed) return;
  const firstCursed = await h.until(() => h.hasStatus(first, "cursed"), 10);
  h.log(`first humanoid after a failed save: cursed ${firstCursed}`);
  h.expect(firstCursed, "check 2: a humanoid that fails the save is cursed");

  // Another humanoid succeeds: it carries the immunity mark.
  const saved = await h.useUntil("savedSave", use(second), second);
  if (!saved) return;
  const isMarked = await h.until(() => marked(second), 10);
  h.log(`second humanoid after a success: marked ${isMarked}`);
  h.expect(isMarked, "check 3: a humanoid that succeeds is marked immune to the curse");

  // Once marked, the same humanoid fails the save: still not cursed. A success on the way only renews the mark, so it is
  // kept (no clearing between tries, unlike useUntil).
  let failed = false;
  for (let i = 0; i < TRIES && !failed; i++) failed = (await h.use(use(second))).outcome(second) === "failedSave";
  await h.pause(2500);
  const secondCursed = await h.hasStatus(second, "cursed");
  h.log(`second humanoid after a later failure: failed ${failed}, cursed ${secondCursed}, marked ${await marked(second)}`);
  h.expect(failed && !secondCursed, "check 4: once marked, a failed save leaves the humanoid uncursed");
});
