// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import(
  "./xmm-monster-red-slaad-action-injecting-claw.json", { with: { type: "json" } })).default;
// The monster is placed from its compendium actor (Compendium.dnd-monster-manual.actors.Actor.mmRedSlaad000000); its claw is its
// own embedded item, the id at the end of the item uuid (...Item.mmInjectingClaw0).
const CREATURE = "mmRedSlaad000000";
const ITEM = "mmInjectingClaw0";
const ATTACK = "gdj1LaHqdDeqiEsL";
// A Humanoid, and a creature that is not one (a Giant).
const HUMANOID = "mmBanditCaptain0";
const GIANT = "mmOgre0000000000";

// covers: a failed save after a hit curses the Humanoid, never the Giant, and a Humanoid already cursed by the claw gets no
// second curse. Hit and failed save come from repeating the attack (h.useUntil) until they happen.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const cast = await h.cast({ creature: CREATURE }, { near: "Lanceur", disposition: -1 });
  const creature = cast?.creature;
  const others = creature ? await h.cast({ humanoid: HUMANOID, giant: GIANT }, { near: "Cible", disposition: -1 }) : null;
  const { humanoid, giant } = others ?? {};
  if (!creature || !humanoid || !giant) { h.expect(false, "the creatures could not be placed"); return; }
  await h.pause(1000);
  // Both stand within the claw's reach, on free squares with no wall in between.
  const at = await ctx.position(creature);
  const beside = (token) => h.script(`const g = canvas.scene.grid.size;
    const me = canvas.scene.tokens.get(${JSON.stringify(creature.id)});
    const from = { x: ${Number(at.x)}, y: ${Number(at.y)} }; const mw = me.width ?? 1;
    const t = canvas.scene.tokens.get(${JSON.stringify(token.id)}); const w = t.width ?? 1;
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
  for (const token of [humanoid, giant]) {
    const spot = await beside(token);
    if (!spot) { h.expect(false, "no free square beside the creature"); return; }
    await ctx.call("move-token", { tokenId: token.id, x: spot.x, y: spot.y, elevation: at.elevation ?? 0 });
    await h.pause(800);
  }
  const cursed = (effects) => effects.filter((e) => (e.statuses ?? []).includes("cursed"));
  // One hit followed by a failed Constitution save on `token`; the Cursed effects new on it afterwards.
  const struck = async (token) => {
    const placed = await h.fresh(token);
    const done = await h.useUntil("failedSave", { caster: creature, itemId: ITEM, activityId: ATTACK, targets: [token],
      consume: false }, token);
    await h.pause(2500);
    return { failed: !!done, curses: cursed(await placed()).length };
  };

  // A Giant fails the save: no curse.
  const big = await struck(giant);
  h.log(`giant: ${JSON.stringify(big)}`);
  h.expect(big.failed && big.curses === 0, "check 1: a non-Humanoid that fails the save after a hit is not cursed");

  // A Humanoid fails the save: cursed.
  const first = await struck(humanoid);
  h.log(`humanoid, first: ${JSON.stringify(first)}`);
  h.expect(first.failed && first.curses === 1, "check 2: a Humanoid that fails the save after a hit is cursed");

  // The same Humanoid, already cursed by the claw, fails again: no second curse, and the first one stays.
  // dnd5e writes an effect that is already there again (same id, so nothing "new"): what tells a curse left alone from one
  // laid a second time is when it was last written.
  const written = () => h.script(`return ${h.actorOf(humanoid)}.effects.filter((e) => e.statuses.has("cursed"))
    .map((e) => e._stats?.modifiedTime ?? null);`);
  const before = await written();
  const again = await struck(humanoid);
  const after = await written();
  const still = cursed(await h.effects(humanoid)).length;
  const untouched = before.length === 1 && JSON.stringify(before) === JSON.stringify(after);
  h.log(`humanoid, again: ${JSON.stringify(again)}, curses on it ${still}, the curse written again: ${!untouched}`);
  h.expect(again.failed && again.curses === 0 && still === 1 && untouched,
    "check 3: a Humanoid already cursed by the claw gets no second curse on another failed save");
});
