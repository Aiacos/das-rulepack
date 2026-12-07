// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import(
  "./xmm-monster-haunting-revenant-action-invitation.json", { with: { type: "json" } })).default;
const CREATURE = "mmHauntingRevena";
const ITEM = "mmInvitation0000";
const ACTIVITY = "dmDueJBxvNHlrRhx";
const VICTIM = "mmBanditCaptain0";

export default handWritten(json, async (h) => {
  const { ctx } = h;
  const cast = await h.cast({ creature: CREATURE }, { near: "Lanceur", disposition: -1 });
  const creature = cast?.creature;
  const victim = creature ? await h.target(VICTIM) : null;
  if (!creature || !victim) { h.expect(false, "the creatures could not be placed"); return; }
  await h.pause(1000);
  await h.combat(creature, victim);
  await h.pause(800);

  // Is the victim's square within the revenant's footprint, wherever the revenant stands now?
  const inside = () => h.script(`const g = canvas.scene.grid.size;
    const r = canvas.scene.tokens.get(${JSON.stringify(creature.id)}); const v = canvas.scene.tokens.get(${JSON.stringify(victim.id)});
    if (!r || !v) return false; const w = (r.width ?? 1) * g; const d = (r.height ?? 1) * g;
    const cx = v._source.x + (v.width ?? 1) * g / 2; const cy = v._source.y + (v.height ?? 1) * g / 2;
    return cx > r._source.x && cx < r._source.x + w && cy > r._source.y && cy < r._source.y + d;`);
  const covered = async () => (await h.effects(victim)).some((e) => !e.disabled && (e.statuses ?? []).includes("coverTotal"));

  // The cone is laid over the victim's own square; the use is repeated until the victim fails its save.
  const area = { shape: "rectangle", ...(await ctx.box(victim)) };
  const failed = await h.useUntil("failedSave", { caster: creature, itemId: ITEM, activityId: ACTIVITY, targets: [victim],
    consume: false, area }, victim);
  if (!failed) return;
  const placed = await h.until(inside, 12);
  h.log(`after the failed save: cover ${await covered()}, inside the revenant ${placed}`);
  h.expect(placed && (await covered()), "check 1: on a failed save the victim stands inside the revenant's space, under cover");
  if (!placed) return;

  // The revenant moves three squares to a spot no other creature holds: the swallowed victim goes with it.
  const spot = await h.script(`const g = canvas.scene.grid.size; const r = canvas.scene.tokens.get(${JSON.stringify(creature.id)});
    const w = (r.width ?? 1) * g; const d = (r.height ?? 1) * g; const skip = [r.id, ${JSON.stringify(victim.id)}];
    const rest = canvas.scene.tokens.contents.filter((o) => !skip.includes(o.id));
    const dims = canvas.dimensions;
    for (const [dx, dy] of [[0, 3], [0, -3], [3, 0], [-3, 0], [3, 3], [-3, -3]]) {
      const c = { x: r._source.x + dx * g, y: r._source.y + dy * g };
      if (c.x < dims.sceneX || c.y < dims.sceneY || c.x + w > dims.sceneX + dims.sceneWidth || c.y + d > dims.sceneY + dims.sceneHeight) continue;
      const taken = rest.some((o) => o._source.x < c.x + w && c.x < o._source.x + (o.width ?? 1) * g
        && o._source.y < c.y + d && c.y < o._source.y + (o.height ?? 1) * g);
      if (!taken) return c;
    }
    return null;`);
  if (!spot) { h.expect(false, "no free spot for the revenant to move to"); return; }
  const before = await ctx.position(victim);
  await ctx.call("move-token", { tokenId: creature.id, x: spot.x, y: spot.y, elevation: 0 });
  const followed = await h.until(async () => {
    const now = await ctx.position(victim);
    return (now.x !== before.x || now.y !== before.y) && (await inside());
  }, 12);
  h.log(`the revenant moved to ${spot.x},${spot.y}: victim from ${before.x},${before.y} to ${JSON.stringify(await ctx.position(victim))}`);
  h.expect(followed, "check 2: when the revenant moves, the swallowed victim is carried along inside its space");

  // The revenant drops to 0 Hit Points: the victim is let out of its space and the cover is gone.
  await h.setHp(creature, 0);
  const freed = await h.until(async () => !(await covered()) && !(await inside()), 16);
  h.log(`revenant at 0 HP: cover ${await covered()}, inside ${await inside()}`);
  h.expect(freed, "check 3: once the revenant has no Hit Points left, the victim is out of its space and no longer under cover");
});
