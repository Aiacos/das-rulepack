// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./au-feature-wizard-transmuter-14-master-transmuter.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.dnd-arcana-unleashed.subclasses.Item.aunMasterTransmu";
const PANACEA = "Rjy8ZFJwwAu7F7LO";
const SLOT = "GUuacK69uCGBhesd";
const ALLY = "mmBerserker00000";

// covers: the slot activity used on a Poisoned ally ends nothing; Panacea ends Poisoned, then, used again, ends Petrified.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const wizard = await h.caster();
  if (!wizard) { h.expect(false, "the caster could not be placed"); return; }
  const itemId = await h.give(wizard, ITEM);
  const cast = await h.cast({ ally: ALLY }, { near: "Lanceur", disposition: 1 });
  const ally = cast?.ally;
  if (!ally) { h.expect(false, "the ally could not be placed"); return; }
  await h.pause(1000);
  // The ally moved within touch of the wizard, on a free square with no wall in between (either side of it).
  const at = await ctx.position(wizard);
  const spot = await h.script(`const g = canvas.scene.grid.size; const at = { x: ${Number(at.x)}, y: ${Number(at.y)} };
    const me = canvas.scene.tokens.get(${JSON.stringify(ally.id)});
    const rest = canvas.scene.tokens.contents.filter((t) => t.id !== me.id);
    const centre = (p) => ({ x: p.x + g / 2, y: p.y + g / 2 });
    for (const [dx, dy] of [[1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 0], [-1, 1], [-1, -1]]) {
      const c = { x: at.x + dx * g, y: at.y + dy * g };
      if (c.x < 0 || c.y < 0 || c.x + g > canvas.scene.dimensions.width || c.y + g > canvas.scene.dimensions.height) continue;
      if (rest.some((o) => o._source.x < c.x + g && c.x < o._source.x + (o.width ?? 1) * g
        && o._source.y < c.y + g && c.y < o._source.y + (o.height ?? 1) * g)) continue;
      if (["move", "sight"].some((type) => CONFIG.Canvas.polygonBackends[type]
        .testCollision(centre(at), centre(c), { type, mode: "any" }))) continue;
      return c;
    }
    return null;`);
  if (!spot) { h.expect(false, "no free square beside the wizard"); return; }
  await ctx.call("move-token", { tokenId: ally.id, x: spot.x, y: spot.y, elevation: at.elevation ?? 0 });
  await h.pause(800);

  // One use of an activity on the ally, nothing spent; the heal's roll asked so that the use settles.
  const use = async (activityId, extra = {}) => {
    const used = await ctx.use({ tokenId: wizard.id, itemId, activityId, targetTokenIds: [ally.id], consume: false, ...extra });
    if (used?.usageMessageId) await ctx.settle(used.usageMessageId).catch(() => null);
    return used?.used !== false && !!used?.usageMessageId;
  };

  // The slot activity is not Panacea: a Poisoned ally stays Poisoned.
  await h.status(ally, "poisoned");
  await h.pause(800);
  const slotUsed = await use(SLOT);
  await h.pause(2500);
  const stillPoisoned = await h.hasStatus(ally, "poisoned");
  h.log(`slot activity used: ${slotUsed}, ally poisoned after it: ${stillPoisoned}`);
  h.expect(slotUsed && stillPoisoned, "check 1: the slot activity ends no condition on the ally");

  // Panacea on the Poisoned ally: the condition ends.
  const healed = await use(PANACEA, { rollDamage: true });
  const unpoisoned = await h.until(async () => !(await h.hasStatus(ally, "poisoned")), 16);
  h.log(`panacea used: ${healed}, poisoned ended: ${unpoisoned}`);
  h.expect(healed && unpoisoned, "check 2: Panacea ends Poisoned on the ally touched");

  // Panacea again on the ally made Petrified: that condition ends too.
  await h.status(ally, "petrified");
  await h.pause(800);
  const petrifiedBefore = await h.hasStatus(ally, "petrified");
  const again = await use(PANACEA, { rollDamage: true });
  const unstoned = await h.until(async () => !(await h.hasStatus(ally, "petrified")), 16);
  h.log(`petrified before: ${petrifiedBefore}, panacea used: ${again}, petrified ended: ${unstoned}`);
  h.expect(petrifiedBefore && again && unstoned, "check 3: Panacea ends Petrified on the ally touched");
});
