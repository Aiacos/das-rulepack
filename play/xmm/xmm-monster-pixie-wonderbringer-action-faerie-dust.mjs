// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import(
  "./xmm-monster-pixie-wonderbringer-action-faerie-dust.json", { with: { type: "json" } })).default;
const CREATURE = "mmPixieWonderbri";
const ITEM = "mmFaerieDust0000";
const ACTIVITY = "UqrOQ3EDKXCfqucf";
// The two conditions the item's effects carry; the engine asks which one goes on (its question is answered with this option).
const STATUSES = ["charmed", "poisoned"];
const PICK = 1;

export default handWritten(json, async (h) => {
  const cast = await h.cast({ creature: CREATURE }, { near: "Lanceur", disposition: -1 });
  const creature = cast?.creature;
  const target = await h.target("mmBanditCaptain0");
  if (!creature || !target) { h.expect(false, "the creature and its target could not be placed"); return; }
  await h.pause(1000);
  // The target is moved to a free square beside the wonderbringer, with no wall between the two (the arena has walls).
  const at = await h.ctx.position(creature);
  const spot = await h.script(`const g = canvas.scene.grid.size; const at = { x: ${Number(at.x)}, y: ${Number(at.y)} };
    const others = canvas.scene.tokens.contents.filter((t) => t.id !== ${JSON.stringify(target.id)});
    const centre = (p) => ({ x: p.x + g / 2, y: p.y + g / 2 });
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) {
      const c = { x: at.x + dx * g, y: at.y + dy * g };
      if (others.some((t) => Math.abs(t._source.x - c.x) < g && Math.abs(t._source.y - c.y) < g)) continue;
      const blocked = ["move", "sight"].some((type) => CONFIG.Canvas.polygonBackends[type]
        .testCollision(centre(at), centre(c), { type, mode: "any" }));
      if (!blocked) return c;
    }
    return null;`);
  if (!spot) { h.expect(false, "no free square beside the creature"); return; }
  await h.ctx.call("move-token", { tokenId: target.id, x: spot.x, y: spot.y, elevation: at.elevation ?? 0 });
  await h.pause(1000);
  // A combat with the wonderbringer first, then its target.
  await h.combat(creature, target);
  await h.pause(800);
  const placed = await h.fresh(target);
  const marked = async () => (await placed()).filter((e) => (e.statuses ?? []).some((s) => STATUSES.includes(s)));

  // The engine's question (which condition) is answered while the attack is tried until it hits.
  let asking = true;
  const answering = (async () => { while (asking) await h.answer(PICK, 2); })();
  const done = await h.useUntil("hit", { caster: creature, itemId: ITEM, activityId: ACTIVITY, targets: [target], consume: false },
    target);
  const on = !!done && (await h.until(async () => (await marked()).length > 0, 16));
  asking = false;
  await answering;
  const first = await marked();
  h.log(`after the hit: ${first.length} condition effect(s) placed (${first.flatMap((e) => e.statuses ?? []).join(", ")})`);
  h.expect(on, "check 1: on a hit the target carries one of the two conditions of the item");
  if (!on) return;

  // The target's own turn starts: the condition is still there.
  await h.nextTurn();
  await h.pause(1500);
  h.expect((await marked()).length > 0, "check 2: at the start of the target's turn the condition is still there");

  // The target's turn ends and the wonderbringer's next turn starts: the item's data gives the effect no end, the rule ends it now.
  await h.nextTurn();
  const gone = await h.until(async () => (await marked()).length === 0, 12);
  h.expect(gone, "check 3: when the wonderbringer's next turn starts the condition is gone");
});
