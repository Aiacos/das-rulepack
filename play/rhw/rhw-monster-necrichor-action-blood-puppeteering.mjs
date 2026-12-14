// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./rhw-monster-necrichor-action-blood-puppeteering.json", { with: { type: "json" } })).default;
// The monster is placed from its compendium actor; the action is its own embedded item (the id at the end of the item uuid).
const CREATURE = "Compendium.dnd-ravenloft-horrors-within.actors.Actor.rhwNecrichor0000";
const ITEM = "fiw80gvKH0lptwqZ";
const SAVE = "C3NxPjEucRVXRX2n";
const FOE = "mmBanditCaptain0";
const TRIES = 20;
// covers: a foe above half its hit points that fails the save is not possessed; a Bloodied foe that fails it is (Incapacitated),
// and the possession ends when that foe drops to 0 hit points. Without the rule the first foe would be possessed too, and the
// possession would outlast the drop to 0.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const cast = await h.cast({ creature: CREATURE }, { near: "Lanceur", disposition: -1 });
  const creature = cast?.creature;
  const others = creature ? await h.cast({ foe: FOE }, { near: "Cible", disposition: 1 }) : null;
  const foe = others?.foe;
  if (!creature || !foe) { h.expect(false, "the creatures could not be placed"); return; }
  await h.pause(1000);
  // The foe stands within the action's 5-foot range: a free square touching the necrichor, with no wall in between.
  const at = await ctx.position(creature);
  const spot = await h.script(`const g = canvas.scene.grid.size;
    const me = canvas.scene.tokens.get(${JSON.stringify(creature.id)});
    const from = { x: ${Number(at.x)}, y: ${Number(at.y)} }; const mw = me.width ?? 1;
    const t = canvas.scene.tokens.get(${JSON.stringify(foe.id)}); const w = t.width ?? 1;
    const rest = canvas.scene.tokens.contents.filter((o) => o.id !== t.id);
    const mid = (p, n) => ({ x: p.x + n * g / 2, y: p.y + n * g / 2 });
    const spots = [];
    for (let dx = -w; dx <= mw; dx++) for (let dy = -w; dy <= mw; dy++) {
      if (dx > -w && dx < mw && dy > -w && dy < mw) continue;
      spots.push({ x: from.x + dx * g, y: from.y + dy * g });
    }
    for (const c of spots) {
      if (rest.some((o) => o._source.x < c.x + w * g && c.x < o._source.x + (o.width ?? 1) * g
        && o._source.y < c.y + w * g && c.y < o._source.y + (o.height ?? 1) * g)) continue;
      if (["move", "sight"].some((type) => CONFIG.Canvas.polygonBackends[type]
        .testCollision(mid(from, mw), mid(c, w), { type, mode: "any" }))) continue;
      return c;
    }
    return null;`);
  if (!spot) { h.expect(false, "no free square beside the necrichor"); return; }
  await ctx.call("move-token", { tokenId: foe.id, x: spot.x, y: spot.y, elevation: at.elevation ?? 0 });
  await h.pause(800);
  const max = Number(await h.script(`return ${h.actorOf(foe)}?.system.attributes.hp.max ?? 0;`));
  if (!(max >= 4)) { h.expect(false, "the foe's maximum hit points could not be read"); return; }

  const idOf = (e) => e?._id ?? e?.id;
  const doc = await h.documentOf(foe);
  const drop = async (effects) => {
    for (const e of effects) await ctx.call("remove-embedded-effect", { ...doc.target, effectId: idOf(e) }).catch(() => {});
  };
  const incapacitating = (list) => list.filter((e) => (e.statuses ?? []).includes("incapacitated"));
  // The save is random: the action is used again (nothing consumed) until the foe fails it, at the given hit points. What a
  // try left on the foe (the immunity mark of a success above all) is removed before the next one.
  const failAt = async (hp) => {
    for (let i = 1; i <= TRIES; i++) {
      await h.setHp(foe, hp);
      const placed = await h.fresh(foe);
      const done = await h.use({ caster: creature, itemId: ITEM, activityId: SAVE, targets: [foe], consume: false });
      const outcome = done.outcome(foe);
      await h.pause(1500);
      const added = await placed();
      h.log(`try ${i} at ${hp} HP: ${outcome}, new effects ${JSON.stringify(added.map((e) => ({ name: e.name, statuses: e.statuses })))}`);
      if (outcome === "failedSave") return added;
      await drop(added);
    }
    return null;
  };

  // 1. Above half its hit points, a failed save leaves the foe unpossessed.
  const healthy = await failAt(max);
  if (!healthy) { h.expect(false, "check 1: the foe never failed the save at full hit points"); return; }
  h.expect(incapacitating(healthy).length === 0 && !(await h.hasStatus(foe, "incapacitated")),
    "check 1: a foe above half its hit points that fails the save is not possessed");
  await drop(healthy);

  // 2. Bloodied, a failed save possesses the foe: the item's effect, Incapacitated.
  const bloodied = await failAt(Math.floor(max / 2));
  if (!bloodied) { h.expect(false, "check 2: the Bloodied foe never failed the save"); return; }
  const possession = incapacitating(bloodied);
  h.expect(possession.length === 1 && (await h.hasStatus(foe, "incapacitated")),
    "check 2: a Bloodied foe that fails the save is possessed (Incapacitated)");
  if (!possession.length) return;

  // 3. The possessed foe drops to 0 hit points (through its actor, as damage would): the possession ends.
  await h.hpThroughActor(foe, 0);
  const ended = await h.until(async () => !(await h.effects(foe)).some((e) => idOf(e) === idOf(possession[0]) && !e.disabled), 16);
  h.expect(ended, "check 3: the possession ends when the possessed foe drops to 0 hit points");
});
