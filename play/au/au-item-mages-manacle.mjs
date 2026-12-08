// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./au-item-mages-manacle.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.dnd-arcana-unleashed.items.Item.aunMagesManaclIw";
const BIND = "MlLydCLoGdwwH7f5";
// A Medium creature and a Huge one.
const MEDIUM = "mmBanditCaptain0";
const HUGE = "mmGiantApe000000";

// covers: a Medium creature that is free is left unaffected; a Huge one held Grappled is left unaffected; the Medium one,
// once Incapacitated, is Restrained on a failed save.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const wearer = await h.caster();
  if (!wearer) { h.expect(false, "the caster could not be placed"); return; }
  const itemId = await h.give(wearer, ITEM);
  const cast = await h.cast({ medium: MEDIUM, huge: HUGE }, { near: "Lanceur", disposition: -1 });
  const { medium, huge } = cast ?? {};
  if (!medium || !huge) { h.expect(false, "the creatures could not be placed"); return; }
  await h.pause(1000);
  // Both moved within 5 feet of the wearer, on free squares with no wall in between (either side of it).
  const at = await ctx.position(wearer);
  const beside = (token) => h.script(`const g = canvas.scene.grid.size; const at = { x: ${Number(at.x)}, y: ${Number(at.y)} };
    const me = canvas.scene.tokens.get(${JSON.stringify(token.id)});
    const w = me.width ?? 1; const ht = me.height ?? 1;
    const rest = canvas.scene.tokens.contents.filter((t) => t.id !== me.id);
    const centre = (p) => ({ x: p.x + g / 2, y: p.y + g / 2 });
    const steps = [[1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 0], [-1, 1], [-1, -1], [0, -w], [-w, 0], [-w, -ht], [1, -ht + 1]];
    for (const [dx, dy] of steps) {
      const c = { x: at.x + dx * g, y: at.y + dy * g };
      if (c.x < 0 || c.y < 0 || c.x + w * g > canvas.scene.dimensions.width || c.y + ht * g > canvas.scene.dimensions.height) continue;
      if (rest.some((o) => o._source.x < c.x + w * g && c.x < o._source.x + (o.width ?? 1) * g
        && o._source.y < c.y + ht * g && c.y < o._source.y + (o.height ?? 1) * g)) continue;
      if (["move", "sight"].some((type) => CONFIG.Canvas.polygonBackends[type]
        .testCollision(centre(at), centre(c), { type, mode: "any" }))) continue;
      return c;
    }
    return null;`);
  for (const token of [medium, huge]) {
    const spot = await beside(token);
    if (!spot) { h.expect(false, "no free square beside the wearer"); return; }
    await ctx.call("move-token", { tokenId: token.id, x: spot.x, y: spot.y, elevation: at.elevation ?? 0 });
    await h.pause(800);
  }

  // A Medium creature neither Grappled nor Incapacitated: the bind leaves it alone, whatever its save would have been.
  await h.setHp(medium, 100);
  const free = await h.use({ caster: wearer, itemId, activityId: BIND, targets: [medium], consume: false });
  await h.pause(2500);
  const freeRow = free.of(medium);
  const freeHeld = await h.hasStatus(medium, "restrained");
  h.log(`free medium: unaffected ${JSON.stringify(freeRow?.unaffected ?? null)}, save ${JSON.stringify(freeRow?.save ?? null)}, restrained ${freeHeld}`);
  h.expect(!!freeRow?.unaffected && !freeHeld, "check 1: a creature that is neither Grappled nor Incapacitated is left unaffected");

  // A Huge creature held Grappled: too large, left alone as well.
  await h.status(huge, "grappled");
  await h.pause(800);
  await h.setHp(huge, 200);
  const big = await h.use({ caster: wearer, itemId, activityId: BIND, targets: [huge], consume: false });
  await h.pause(2500);
  const bigRow = big.of(huge);
  const bigHeld = await h.hasStatus(huge, "restrained");
  h.log(`grappled huge: grappled ${await h.hasStatus(huge, "grappled")}, unaffected ${JSON.stringify(bigRow?.unaffected ?? null)}, restrained ${bigHeld}`);
  h.expect(!!bigRow?.unaffected && !bigHeld, "check 2: a Huge creature is left unaffected even while Grappled");

  // The Medium creature made Incapacitated: a failed save leaves it Restrained.
  await h.status(medium, "incapacitated");
  await h.pause(800);
  const bound = await h.useUntil("failedSave", { caster: wearer, itemId, activityId: BIND, targets: [medium], consume: false }, medium);
  const held = !!bound && (await h.until(() => h.hasStatus(medium, "restrained"), 8));
  h.log(`incapacitated medium: failed save ${!!bound}, restrained ${held}`);
  h.expect(held, "check 3: an Incapacitated Medium creature that fails the save is Restrained");
});
