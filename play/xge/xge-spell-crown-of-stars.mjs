// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./xge-spell-crown-of-stars.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.world.ddb-base-world-ddb-spells.Item.ddbCrownOfSta14I";
const CAST = "utilityCroOfStaI";
const ATTACK = "addAttack1IIIIII";
const EFFECT = "llBl8HdnCjzaR7L3";
const FOE = "mmBanditCaptain0";

// covers: the mote attack is flagged as needing the crown before the cast and not after it, it reaches 120 feet, and the
// crown's effect on the caster sheds bright light 30 feet out and dim light 30 feet beyond, which the item's own effect does not.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const caster = await h.caster();
  const foe = await h.target(FOE);
  if (!caster || !foe) { h.expect(false, "the creatures could not be placed"); return; }
  const itemId = await h.give(caster, ITEM, { spell: true });
  await h.pause(1000);

  // The crown's effect left on the caster by the run is taken away at the end.
  const OWN = `const a = ${h.actorOf(caster)};
    return (a?.effects?.contents ?? []).filter((e) => String(e.origin ?? "").includes(${JSON.stringify(`Item.${itemId}`)})).map((e) => e.id);`;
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

  // 1. Before the cast: the mote attack is held back for want of the crown.
  const before = await attackIssues();
  h.log(`attack issues before the cast: ${JSON.stringify(before)}`);
  h.expect(needsCrown(before), "check 1: without the crown on the caster, the mote attack is flagged as needing it");

  // 2. The mote attack's range, as the engine applies it (the item's data says self).
  const range = await ctx.engine("range", { tokenId: caster.id, itemId, activityType: "attack" }).catch(() => null);
  h.log(`attack range: ${JSON.stringify(range)}`);
  h.expect(range?.value === 120 && range?.units === "ft", "check 2: the mote attack reaches 120 feet");

  // 3. The cast: the crown's effect lands on the caster and makes it shed light; the item's own effect carries none.
  await h.use({ caster, itemId, activityId: CAST, targets: [] });
  const LIT = `const a = ${h.actorOf(caster)};
    const keys = (e) => (e?.system?.changes ?? e?.changes ?? []);
    const num = (e, k) => Number(keys(e).find((c) => c.key === "token.light." + k)?.value);
    const source = a?.items?.get(${JSON.stringify(itemId)})?.effects?.get(${JSON.stringify(EFFECT)});
    const own = (a?.effects?.contents ?? []).filter((e) => String(e.origin ?? "").includes(${JSON.stringify(`Item.${itemId}`)}));
    const lit = own.find((e) => num(e, "dim") > 0);
    return { found: !!source, sourceLit: keys(source).some((c) => String(c.key ?? "").startsWith("token.light.")),
      effects: own.length, bright: lit ? num(lit, "bright") : null, dim: lit ? num(lit, "dim") : null,
      units: canvas.scene.grid.units };`;
  let lit = null;
  await h.until(async () => ((lit = await h.script(LIT))?.dim ?? 0) > 0, 12);
  h.log(`crown light: ${JSON.stringify(lit)}`);
  h.expect(!!lit?.found && lit.sourceLit === false && lit.effects >= 1 && lit.bright > 0 && lit.dim === 2 * lit.bright
    && (lit.units !== "ft" || lit.bright === 30),
    "check 3: the crown on the caster sheds bright light 30 feet out and dim light 30 feet beyond, the item's own effect none");

  // 4. Under the crown: the mote attack is no longer held back.
  const after = await attackIssues();
  h.log(`attack issues under the crown: ${JSON.stringify(after)}`);
  h.expect(Array.isArray(after) && !needsCrown(after), "check 4: under the crown the mote attack is no longer flagged");
});
