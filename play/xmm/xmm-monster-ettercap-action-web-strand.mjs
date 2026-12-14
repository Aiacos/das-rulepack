// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import(
  "./xmm-monster-ettercap-action-web-strand.json", { with: { type: "json" } })).default;
const CREATURE = "mmEttercap000000";
const ITEM = "mmWebStrand00000";
const ACTIVITY = "Ln5NXBaHGKlwdoiP";
// The creature the text lets the feature take, and the one it does not.
const ALLOWED = "mmBanditCaptain0";
const REFUSED = "mmGiantApe000000";

export default handWritten(json, async (h) => {
  const { ctx } = h;
  const cast = await h.cast({ creature: CREATURE }, { near: "Lanceur", disposition: -1 });
  const creature = cast?.creature;
  const others = creature ? await h.cast({ allowed: ALLOWED, refused: REFUSED }, { near: "Cible", disposition: -1 }) : null;
  const { allowed, refused } = others ?? {};
  if (!creature || !allowed || !refused) { h.expect(false, "the creatures could not be placed"); return; }
  await h.pause(1000);
  // Both stand beside the creature (its reach is 5 feet), on free squares with no wall in between.
  const at = await ctx.position(creature);
  const beside = (token) => h.script(`const g = canvas.scene.grid.size; const at = { x: ${Number(at.x)}, y: ${Number(at.y)} };
    const rest = canvas.scene.tokens.contents.filter((t) => t.id !== ${JSON.stringify(token.id)});
    const centre = (p) => ({ x: p.x + g / 2, y: p.y + g / 2 });
    // Every placement of a w-square token that touches the creature's own square (a Huge one has sixteen, not eight).
    const w = canvas.scene.tokens.get(${JSON.stringify(token.id)}).width ?? 1;
    const steps = [];
    for (let dx = -w; dx <= 1; dx++) for (let dy = -w; dy <= 1; dy++) if (dx === -w || dx === 1 || dy === -w || dy === 1) steps.push([dx, dy]);
    for (const [dx, dy] of steps) {
      const c = { x: at.x + dx * g, y: at.y + dy * g };
      if (rest.some((o) => o._source.x < c.x + w * g && c.x < o._source.x + (o.width ?? 1) * g
        && o._source.y < c.y + w * g && c.y < o._source.y + (o.height ?? 1) * g)) continue;
      if (["move", "sight"].some((type) => CONFIG.Canvas.polygonBackends[type]
        .testCollision(centre(at), centre(c), { type, mode: "any" }))) continue;
      return c;
    }
    return null;`);
  for (const token of [allowed, refused]) {
    const spot = await beside(token);
    if (!spot) { h.expect(false, "no free square beside the creature"); return; }
    await ctx.call("move-token", { tokenId: token.id, x: spot.x, y: spot.y, elevation: at.elevation ?? 0 });
    await h.pause(800);
  }
  // The refused one is Huge; the allowed one Medium.
  // The creature the text does not allow: the use leaves it unaffected, whatever its save would have been.
  await h.setHp(refused, 200);
  const no = await h.use({ caster: creature, itemId: ITEM, activityId: ACTIVITY, targets: [refused], consume: false });
  await h.pause(2500);
  const spared = no.of(refused);
  h.log(`refused target: unaffected ${JSON.stringify(spared?.unaffected ?? null)}, save ${JSON.stringify(spared?.save ?? null)},`
    + ` hit points ${await h.hp(refused)}`);
  h.expect(!!spared?.unaffected && (await h.hp(refused)) === 200, "check 1: a creature larger than Large is left unaffected");

  // The creature the text allows: on a failed save it is Restrained.
  const yes = await h.useUntil("failedSave", { caster: creature, itemId: ITEM, activityId: ACTIVITY, targets: [allowed],
    consume: false }, allowed);
  const held = !!yes && (await h.until(() => h.hasStatus(allowed, "restrained"), 8));
  h.log();
  h.expect(held, "check 2: a Medium creature that fails the save is Restrained");
});
