// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./frhof-feat-tyro-of-the-gauntlet.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.dnd-heroes-faerun.options.Item.hofTyrooftheGaun";
const VIGILANT = "gasM8Yg5Ld2wUnVt";
const EFFECT = "zpSGM6XvTaDTCMFw";
const BEARER = "mmBerserker00000";
const FOE = "mmBanditCaptain0";
const SCIMITAR = { itemId: "w3cX0piuU875Hc2M", activityId: "YOx3cikY6oPu6Ojh" };
// A page script: a free square beside a token, clear of other tokens, walls and sight blockers, or null.
const BESIDE = (id, me) => `const g = canvas.scene.grid.size; const t = canvas.scene.tokens.get(${JSON.stringify(id)});
  const at = { x: t._source.x, y: t._source.y };
  const rest = canvas.scene.tokens.contents.filter((o) => o.id !== ${JSON.stringify(me)} && o.id !== t.id);
  const centre = (p) => ({ x: p.x + g / 2, y: p.y + g / 2 });
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const c = { x: at.x + dx * g, y: at.y + dy * g };
    if (rest.some((o) => o._source.x < c.x + g && c.x < o._source.x + (o.width ?? 1) * g
      && o._source.y < c.y + g && c.y < o._source.y + (o.height ?? 1) * g)) continue;
    if (["move", "sight"].some((type) => CONFIG.Canvas.polygonBackends[type]
      .testCollision(centre(at), centre(c), { type, mode: "any" }))) continue;
    return c;
  }
  return null;`;

// covers: before Vigilant a foe's attack on the bearer has no Disadvantage from the feat; after it, it does; one attack roll
// spends the effect and the next attack has none.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const cast = await h.cast({ bearer: BEARER }, { near: "Cible lointaine", disposition: 1 });
  const bearer = cast?.bearer;
  const others = bearer ? await h.cast({ foe: FOE }, { near: "Lanceur", disposition: -1 }) : null;
  const foe = others?.foe;
  if (!bearer || !foe) { h.expect(false, "the creatures could not be placed"); return; }
  const itemId = await h.give(bearer, ITEM);
  await h.pause(1000);
  const foeAt = await h.script(BESIDE(bearer.id, foe.id));
  if (!foeAt) { h.expect(false, "no free square beside the bearer"); return; }
  await ctx.call("move-token", { tokenId: foe.id, x: foeAt.x, y: foeAt.y, elevation: 0 });
  await h.pause(1000);

  const actor = h.actorOf(bearer);
  const itemName = await h.script(`return ${actor}.items.get(${JSON.stringify(itemId)})?.name ?? null;`);
  const effectName = await h.script(`return ${actor}.items.get(${JSON.stringify(itemId)})?.effects.get(${JSON.stringify(EFFECT)})?.name ?? null;`);
  const fromFeat = (r) => (r?.disadvantage ?? []).some((x) => x === `content.${itemName}`);
  const reasons = () => ctx.engine("attackReasons", { attackerId: foe.id, targetId: bearer.id, itemId: SCIMITAR.itemId });

  const before = await reasons();
  h.log(`before Vigilant: disadvantage ${JSON.stringify(before?.disadvantage ?? null)} ("${itemName}")`);
  h.expect(!!itemName && !!before && !fromFeat(before), "check 1: before Vigilant, no Disadvantage from the feat");

  // Vigilant used (the runner settles it); its effect is watched by name or origin among the effects new on the bearer.
  const placed = await h.fresh(bearer);
  const vigil = async () => (await placed()).filter((e) => e.name === effectName || String(e?.origin ?? "").includes(`Item.${itemId}`));
  const used = await ctx.use({ tokenId: bearer.id, itemId, activityId: VIGILANT, targetTokenIds: [], consume: false });
  if (used?.usageMessageId) await ctx.settle(used.usageMessageId).catch(() => null);
  const on = await h.until(async () => (await vigil()).length >= 1, 16);
  const during = await reasons();
  h.log(`Vigilant effects: ${(await vigil()).length}, disadvantage ${JSON.stringify(during?.disadvantage ?? null)}`);
  h.expect(on && fromFeat(during), "check 2: with the Vigilant effect on, the foe's attack has Disadvantage from the feat");

  // One attack roll by the foe against the bearer (reactions silenced by the runner): the effect is spent.
  await h.setHp(bearer, 60);
  await h.use({ caster: foe, ...SCIMITAR, targets: [bearer], consume: false });
  const off = await h.until(async () => (await vigil()).length === 0, 16);
  const after = await reasons();
  h.log(`after one attack: Vigilant effects ${(await vigil()).length}, disadvantage ${JSON.stringify(after?.disadvantage ?? null)}`);
  h.expect(off && !!after && !fromFeat(after), "check 3: one attack roll spends the effect; the next has no Disadvantage from it");
});
