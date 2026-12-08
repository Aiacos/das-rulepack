// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./tce-feature-paladin-watchers-7-aura-of-the-sentinel.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.dnd-tashas-cauldron.tcoe-character-options.Item.tcoewatAuraOfThe";
const ALLY = "mmBandit00000000";
const KEY = "system.attributes.init.bonus";
// A page script: a free square `n` squares from a token (straight or diagonal), inside the scene, clear of other tokens and of
// walls between the two, or null.
const SPOT = (id, me, n) => `const g = canvas.scene.grid.size; const t = canvas.scene.tokens.get(${JSON.stringify(id)});
  const r = canvas.scene.dimensions.sceneRect; const at = { x: t._source.x, y: t._source.y };
  const rest = canvas.scene.tokens.contents.filter((o) => o.id !== ${JSON.stringify(me)} && o.id !== t.id);
  const centre = (p) => ({ x: p.x + g / 2, y: p.y + g / 2 });
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) {
    const c = { x: at.x + dx * ${Number(n)} * g, y: at.y + dy * ${Number(n)} * g };
    if (c.x < r.x || c.y < r.y || c.x + g > r.x + r.width || c.y + g > r.y + r.height) continue;
    if (rest.some((o) => o._source.x < c.x + g && c.x < o._source.x + (o.width ?? 1) * g
      && o._source.y < c.y + g && c.y < o._source.y + (o.height ?? 1) * g)) continue;
    if (["move", "sight"].some((type) => CONFIG.Canvas.polygonBackends[type]
      .testCollision(centre(at), centre(c), { type, mode: "any" }))) continue;
    return c;
  }
  return null;`;

// covers: an ally beside the paladin carries the aura's copy, its initiative raised by the paladin's proficiency bonus; moved
// far away it loses it; back beside, the paladin made Incapacitated takes it away.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const bearer = await h.caster();
  const cast = await h.cast({ ally: ALLY }, { near: "Cible lointaine", disposition: 1 });
  const ally = cast?.ally;
  if (!bearer || !ally) { h.expect(false, "the creatures could not be placed"); return; }
  // Auras held in and out of combat for the run.
  const held = await ctx.engine("setting", { key: "aurasOnlyInCombat", value: false });
  ctx.restore(() => ctx.engine("setting", { key: "aurasOnlyInCombat", value: held?.before ?? false }).catch(() => {}));
  const itemId = await h.give(bearer, ITEM);
  await h.pause(1000);
  const prof = Number(await h.script(`return ${h.actorOf(bearer)}?.system.attributes.prof ?? null;`));
  const allyActor = h.actorOf(ally);
  // The aura copies on the ally that come from the lent item, with their changes.
  const copies = async () => (await h.script(`return (${allyActor}?.effects.contents ?? [])
      .filter((e) => !e.disabled && e.getFlag("dnd5e-combat", "aura") && String(e.origin ?? "").includes(${JSON.stringify(`Item.${itemId}`)}))
      .map((e) => (e.system?.changes ?? e.changes ?? []).map((c) => ({ key: c.key, value: String(c.value) })));`)) ?? [];
  const initiative = async () => Number(await h.script(`return ${allyActor}?.system.attributes.init.total ?? null;`));
  const moveAlly = async (n) => {
    const spot = await h.script(SPOT(bearer.id, ally.id, n));
    if (!spot) return false;
    await ctx.call("move-token", { tokenId: ally.id, x: spot.x, y: spot.y, elevation: 0 });
    await h.pause(1200);
    return true;
  };

  // The ally first stands well beyond 30 feet: no copy, its initiative read.
  if (!(await moveAlly(8))) { h.expect(false, "no free square 8 squares from the paladin"); return; }
  await h.until(async () => (await copies()).length === 0, 10);
  const far = await initiative();
  // Check 1: beside the paladin, the ally carries one copy whose initiative bonus is the paladin's proficiency bonus.
  if (!(await moveAlly(1))) { h.expect(false, "no free square beside the paladin"); return; }
  const got = await h.until(async () => (await copies()).length === 1, 16);
  const changes = (await copies()).flat();
  h.log(`proficiency bonus ${prof}; copies beside: ${JSON.stringify(await copies())}; initiative far ${far}`);
  h.expect(got && Number.isFinite(prof) && changes.some((c) => c.key === KEY && Number(c.value) === prof),
    "check 1: an ally beside the paladin carries the aura's initiative bonus, equal to the paladin's proficiency bonus");
  // Check 2: its initiative total rose by that much.
  const near = await initiative();
  h.log(`initiative beside ${near}`);
  h.expect(Number.isFinite(far) && near === far + prof, "check 2: the ally's initiative rises by the paladin's proficiency bonus");
  // Check 3: moved far away again, the copy is gone.
  await moveAlly(8);
  h.expect(await h.until(async () => (await copies()).length === 0, 16), "check 3: an ally beyond the aura's reach loses the bonus");
  // Check 4: back beside, then the paladin made Incapacitated: the copy is gone.
  await moveAlly(1);
  const again = await h.until(async () => (await copies()).length === 1, 16);
  if (!again) { h.expect(false, "check 4: the copy did not come back beside the paladin"); return; }
  await h.status(bearer, "incapacitated");
  h.expect(await h.until(async () => (await copies()).length === 0, 16), "check 4: the paladin made Incapacitated switches the aura off");
});
