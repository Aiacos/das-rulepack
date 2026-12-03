// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./xge-spell-investiture-of-ice.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.world.ddb-base-world-ddb-spells.Item.ddbInvesOfIce14I";
const CAST = "ddbInvestIceCast";
const CONE = "ddbInvestIceCone";
const ENCH = "ddbInvestIceEnch";
const SLOW = "WKqg3E2XlS5cOF63";
const FOE = "mmBanditCaptain0";

// covers: once the spell is cast and its enchantment of itself laid (profile ENCH switched on), the cold cone can be used; a foe that fails the cone's save
// carries the slow through its own turn, and loses it when the caster's turn returns.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const caster = await h.caster();
  const foe = await h.target(FOE);
  if (!caster || !foe) { h.expect(false, "the creatures could not be placed"); return; }
  const itemId = await h.give(caster, ITEM, { spell: true });
  const grid = await ctx.gridSize();

  // The cone is a rider of the spell's own enchantment: dnd5e hides it (and refuses its use) until that enchantment is on.
  // Which save activity of the item can be used now: the cone itself, or a copy of it under another id, by the cone's name.
  const CONES = `const item = ${h.actorOf(caster)}?.items.get(${JSON.stringify(itemId)});
    const src = item?.system?.activities?.get(${JSON.stringify(CONE)});
    const all = [...(item?.system?.activities ?? [])].filter((a) => a.type === "save"
      && (a.id === ${JSON.stringify(CONE)} || (!!src?.name && a.name === src.name)));
    return all.map((a) => ({ id: a.id, hidden: !!a.isHidden, rider: !!a.isRider }));`;
  h.log(`before the cast: ${JSON.stringify(await h.script(CONES))}`);

  // The effects of a token that come from the lent item, read on the live actor. dnd5e 6.1 writes the source of an effect it
  // applies to a target under `system.origin` (item, activity), and the top-level `origin` of such an effect does not name the
  // caster's item: `h.effectsFrom` (which filters on that field) found nothing on the first play although the engine had
  // placed the slow. The item's own effect is also traced by `_stats.duplicateSource` / `compendiumSource` (as the engine's
  // comesFromItemEffect reads it). `placedOn` is the turn the engine notes when an `effectEnds` rule holds for the effect.
  const FROM_ITEM = (token) => `const a = ${h.actorOf(token)};
    const mark = ${JSON.stringify(`Item.${itemId}`)};
    const slow = ${JSON.stringify(`.ActiveEffect.${SLOW}`)};
    return (a?.effects?.contents ?? []).map((e) => {
      const so = e.system?.origin ?? {};
      const st = e._stats ?? {};
      const linked = [e.origin, e._source?.origin, so.item, so.activity].some((u) => typeof u === "string" && u.includes(mark));
      const fromSlow = [st.duplicateSource, st.compendiumSource].some((u) => typeof u === "string" && u.endsWith(slow));
      return { id: e.id, name: e.name, disabled: !!e.disabled, linked, fromSlow,
        placedOn: e.getFlag("dnd5e-combat", "placedOn") ?? null };
    }).filter((x) => x.linked || x.fromSlow);`;
  const fromItem = async (token) => (await h.script(FROM_ITEM(token))) ?? [];

  // The concentration the cast begins is ended after the run (the item lent for the run goes with it anyway).
  ctx.restore(async () => {
    const doc = await h.documentOf(caster).catch(() => null);
    if (!doc) return;
    for (const e of await fromItem(caster).catch(() => [])) {
      await ctx.call("remove-embedded-effect", { ...doc.target, effectId: e._id ?? e.id }).catch(() => {});
    }
  });

  // The cast: the enchant activity (rolls nothing: its use is not settled), its 10-foot ground laid around the caster.
  const box = await ctx.box(caster);
  const cast = await ctx.use({ tokenId: caster.id, itemId, activityId: CAST, targetTokenIds: [], consume: false,
    usageConfig: { create: { measuredTemplate: false } },
    area: { shape: "circle", x: box.x + box.width / 2, y: box.y + box.height / 2, radius: 2.5 * grid } });
  if (cast?.used === false || !cast?.usageMessageId) {
    throw new Error(`the use of activity ${CAST} was refused (${cast?.reason ?? cast?.error ?? "no usage message"})`);
  }
  if (cast.regionId) {
    ctx.restore(() => ctx.call("delete-scene-object", { type: "Region", objectId: cast.regionId }).catch(() => {}));
  }

  // The connector's use turns dnd5e's follow-up actions off (`subsequentActions`), so the spell's enchantment of itself is never
  // laid by the cast alone: it is laid here as dnd5e would lay it (the engine's "enchant" probe, as repasse-o9h does for the
  // Scroll of Protection). The engine switches the profile on in place on the spell and creates its riders (the cone).
  const ench = await ctx.engine("enchant", { tokenId: caster.id, itemId, activityId: CAST, targetItemId: itemId, profile: ENCH })
    .catch((err) => ({ error: err.message }));
  h.log(`self enchantment: ${JSON.stringify(ench)}`);
  await h.pause(1500);

  // The cone becomes usable once the enchantment is on: the visible one is used (its own id first).
  let cones = [];
  await h.until(async () => (cones = (await h.script(CONES)) ?? []).some((a) => !a.hidden), 16);
  const usable = cones.find((a) => a.id === CONE && !a.hidden) ?? cones.find((a) => !a.hidden) ?? null;
  h.log(`after the cast: ${JSON.stringify(cones)}; cone used: ${usable?.id ?? "none"}`);
  h.expect(!!usable, "check 1: the cast makes the cold cone usable");
  if (!usable) return;

  // The ending is read in a combat: the slow must be placed while it runs (the engine notes the turn of its placement).
  if (!(await h.combat(caster, foe))) return;
  if (!(await h.casterTurn(caster))) { h.expect(false, "check 2: the caster's turn never came back"); return; }

  // The cone is laid over the foe's square and used until the foe fails its save.
  const use = { caster, itemId, activityId: usable.id, targets: [foe], consume: false,
    area: { shape: "rectangle", ...(await ctx.box(foe)) } };
  const done = await h.useUntil("failedSave", use, foe);
  if (!done) return;
  if (done.used?.regionId) {
    ctx.restore(() => ctx.call("delete-scene-object", { type: "Region", objectId: done.used.regionId }).catch(() => {}));
  }
  // What this use left on the foe from the lent item: the slow (item effect SLOW; the misses' leftovers were removed). The
  // slow traced to the item's effect is preferred; any enabled effect of the item is the fallback (a copy without the trace).
  let found = [];
  await h.until(async () => (found = (await fromItem(foe)).filter((e) => !e.disabled)).length > 0, 12);
  const placed = found.some((e) => e.fromSlow) ? found.filter((e) => e.fromSlow) : found;
  h.log(`after the failed save (item effect ${SLOW} expected): ${JSON.stringify(placed)}`);
  h.expect(placed.length > 0, "check 2: the failed save leaves the slow on the foe");
  if (!placed.length) return;
  const ids = new Set(placed.map((e) => e.id));
  const present = async () => (await h.effects(foe)).some((e) => ids.has(e._id ?? e.id));

  // The foe's own turn begins: the slow still holds.
  await h.nextTurn();
  h.expect(await present(), "check 3: the slow is still on the foe during its own turn");

  // The caster's next turn begins: the slow is removed (not merely suspended).
  await h.nextTurn();
  const gone = await h.until(async () => !(await present()), 10);
  h.log(`at the caster's next turn: ${gone ? "removed" : "still there"}`);
  h.expect(gone, "check 4: the slow is removed when the caster's next turn starts");
});
