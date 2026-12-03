// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./xge-spell-bones-of-the-earth.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.world.ddb-base-world-ddb-spells.Item.ddbBonesOfThEa14";
const PILLAR = "saveBonOfTheEarI";
const FOE = "mmBanditCaptain0";

// covers: a foe that succeeds on its save against a pillar is left unharmed (the rule), while one that fails is still
// hurt and restrained (the item's own data, kept).
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const caster = await h.caster();
  const foe = await h.target(FOE);
  if (!caster || !foe) { h.expect(false, "the creatures could not be placed"); return; }
  const itemId = await h.give(caster, ITEM, { spell: true });
  await h.setHp(foe, 100);
  await h.pause(1000);

  // Every region a pillar leaves on the scene is removed after the run (the scene's regions before the first use are kept).
  const REGIONS = "return canvas.scene.regions.map((r) => r.id);";
  const before = new Set((await h.script(REGIONS)) ?? []);
  ctx.restore(async () => {
    const now = (await h.script(REGIONS)) ?? [];
    for (const id of now.filter((x) => !before.has(x))) {
      await ctx.call("delete-scene-object", { type: "Region", objectId: id }).catch(() => {});
    }
  });
  ctx.restore(() => ctx.removeStatusEffects(foe, "restrained"));

  // One pillar raised on the foe's own square; no slot spent across the repeated uses.
  const use = { caster, itemId, activityId: PILLAR, targets: [foe], consume: false,
    area: { shape: "rectangle", ...(await ctx.box(foe)) } };
  const hpOf = async () => { const v = await h.hp(foe); return typeof v === "number" ? v : Number(v?.value); };

  // 1. A success: the rule gives no damage (the item alone would deal half of 6d6, at least 3).
  const saved = await h.useUntil("savedSave", use, foe);
  if (!saved) return;
  await h.pause(2000);
  const savedDamage = saved.of(foe)?.damage?.applied ?? 0;
  const savedHp = await hpOf();
  h.log(`saved: damage applied ${savedDamage}, hit points ${savedHp}`);
  h.expect(savedDamage === 0 && savedHp === 100, "check 1: a foe that saves against the pillar takes no damage");

  // 2. A failure: the item's own crush stays, damage and the restrained effect of the item.
  const failed = await h.useUntil("failedSave", use, foe);
  if (!failed) return;
  await h.until(async () => (await hpOf()) < 100, 10);
  await h.until(async () => h.hasStatus(foe, "restrained"), 10);
  const failedHp = await hpOf();
  const restrained = await h.hasStatus(foe, "restrained");
  const fromItem = (await h.effectsFrom(foe, itemId)).length;
  h.log(`failed: hit points ${failedHp}, restrained ${restrained}, effects from the item ${fromItem}`);
  h.expect(failedHp < 100 && restrained && fromItem >= 1,
    "check 2: a foe that fails is hurt and restrained by the item's effect");
});
