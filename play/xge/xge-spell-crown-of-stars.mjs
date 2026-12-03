// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./xge-spell-crown-of-stars.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.world.ddb-base-world-ddb-spells.Item.ddbCrownOfSta14I";
const CAST = "utilityCroOfStaI";
const ATTACK = "addAttack1IIIIII";
const EFFECT = "llBl8HdnCjzaR7L3";
const FOE = "mmBanditCaptain0";

// covers: the mote attack is flagged as needing the crown before the cast and not after it, it reaches 120 feet, and once
// the crown's effect is on the caster the core renders the caster's token with 30 ft bright and 60 ft outer dim light.
//
// The cast is a self utility that rolls nothing: no resolution ever settles for it, so it is used with ctx.use and not
// awaited. dnd5e leaves a self effect to the card's apply button; when the engine has not put it on within a few seconds the
// play places it as that button does, through the engine's own test call (placeItemEffect: the item effect copied onto the
// caster, its id kept, origin the caster's item), so the engine's creation hook sees it exactly as in play.
//
// The light is measured where the rule's claim lives: on the caster's token as the core prepares it from its effects
// (engine tokenLight), before the crown and under it. The raw light changes of the item effect and of the placed copy are
// only logged (every change key that names a light), never used for the verdict: the first run read the first raw change
// and found 60/30, which the engine's code for this rule cannot write (it appends 30 then 60, and adds nothing when the
// effect already carries token light changes).
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const caster = await h.caster();
  const foe = await h.target(FOE);
  if (!caster || !foe) { h.expect(false, "the creatures could not be placed"); return; }
  const itemId = await h.give(caster, ITEM, { spell: true });
  await h.pause(1000);

  // The crown's effect left on the caster by the run is taken away at the end.
  const OWN = `const a = ${h.actorOf(caster)};
    return (a?.effects?.contents ?? []).filter((e) => String(e.origin ?? "").includes(${JSON.stringify(`Item.${itemId}`)})
      || e.id === ${JSON.stringify(EFFECT)}).map((e) => e.id);`;
  ctx.restore(async () => {
    const ids = (await h.script(OWN).catch(() => null)) ?? [];
    if (ids.length) {
      await h.script(`await ${h.actorOf(caster)}?.deleteEmbeddedDocuments("ActiveEffect", ${JSON.stringify(ids)}); return true;`)
        .catch(() => null);
    }
  });

  // The engine's "only under an effect" line, by its fixed stretches (the line holds {use} and {effect}).
  const line = await h.script('return game.i18n.localize("DND5ECOMBAT.Souci.needsEffect");');
  const parts = String(line ?? "").split(/\{[^}]+\}/).map((x) => x.trim()).filter((x) => x.length > 3);
  const needsCrown = (lines) => parts.length > 0 && (lines ?? []).some((l) => parts.every((p) => String(l).includes(p)));
  const attackIssues = () => ctx.engine("issues", { tokenId: caster.id, itemId, activityId: ATTACK }).catch(() => null);
  const tokenLight = () => ctx.engine("tokenLight", { tokenId: caster.id }).catch(() => null);
  const units = await h.script("return canvas.scene.grid.units;").catch(() => null);

  // 1. Before the cast: the mote attack is held back for want of the crown.
  const before = await attackIssues();
  h.log(`attack issues before the cast: ${JSON.stringify(before)}`);
  h.expect(needsCrown(before), "check 1: without the crown on the caster, the mote attack is flagged as needing it");

  // 2. The mote attack's range, as the engine applies it (the item's data says self).
  const range = await ctx.engine("range", { tokenId: caster.id, itemId, activityType: "attack" }).catch(() => null);
  h.log(`attack range: ${JSON.stringify(range)}`);
  h.expect(range?.value === 120 && range?.units === "ft", "check 2: the mote attack reaches 120 feet");

  // The caster's token light with no crown yet: the baseline the crown must change.
  const dark = await tokenLight();
  h.log(`caster token light before the crown: ${JSON.stringify(dark)} (grid units ${units})`);

  // 3. The cast, unsettled: a refused use stops the play; nothing is rolled, so nothing is awaited.
  const used = await ctx.use({ tokenId: caster.id, itemId, activityId: CAST, targetTokenIds: [], consume: false });
  if (used?.used === false || !used?.usageMessageId) {
    throw new Error(`the use of activity ${CAST} was refused (${used?.reason ?? used?.error ?? "no usage message"})`);
  }
  const placed = async () => ((await h.script(OWN).catch(() => null)) ?? []).length > 0;
  let by = "engine";
  if (!(await h.until(placed, 12))) {
    by = "apply button (placeItemEffect)";
    const put = await ctx.engine("placeItemEffect", { tokenId: caster.id, casterId: caster.id, itemId, effectId: EFFECT })
      .catch((err) => ({ error: String(err?.message ?? err) }));
    h.log(`crown placed by the engine's test call: ${JSON.stringify(put)}`);
    await h.until(placed, 10);
  }

  // What the item effect and its copy carry, for the log only: every change whose key names a light, in order.
  const RAW = `const a = ${h.actorOf(caster)};
    const list = (e) => (e?.system?.changes ?? e?.changes ?? []).filter((c) => /light/i.test(String(c.key ?? "")))
      .map((c) => [c.key, c.value, c.type ?? c.mode ?? null]);
    const source = a?.items?.get(${JSON.stringify(itemId)})?.effects?.get(${JSON.stringify(EFFECT)});
    const own = (a?.effects?.contents ?? []).filter((e) => String(e.origin ?? "").includes(${JSON.stringify(`Item.${itemId}`)})
      || e.id === ${JSON.stringify(EFFECT)});
    return { source: source ? list(source) : null, placed: own.map((e) => ({ id: e.id, disabled: !!e.disabled, light: list(e) })) };`;
  const raw = await h.script(RAW).catch(() => null);
  h.log(`crown placed by ${by}; light changes: ${JSON.stringify(raw)}`);

  // The core's rendering of the caster's token under the crown.
  let lit = null;
  const glowing = (l) => Number(l?.dim) > Number(dark?.dim ?? 0);
  await h.until(async () => glowing(lit = await tokenLight()), 12);
  h.log(`caster token light under the crown: ${JSON.stringify(lit)}`);
  const ok = !!raw?.placed?.length && glowing(lit) && Number(lit.bright) > 0 && Number(lit.dim) === 2 * Number(lit.bright)
    && (units !== "ft" || Number(lit.bright) === 30);
  h.expect(ok, "check 3: under the crown the caster's token shows bright light to 30 ft and dim light out to 60 ft");

  // 4. Under the crown: the mote attack is no longer held back.
  const after = await attackIssues();
  h.log(`attack issues under the crown: ${JSON.stringify(after)}`);
  h.expect(Array.isArray(after) && !needsCrown(after), "check 4: under the crown the mote attack is no longer flagged");
});
