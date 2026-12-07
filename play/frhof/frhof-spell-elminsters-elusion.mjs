// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./frhof-spell-elminsters-elusion.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.dnd-heroes-faerun.options.Item.hofElminstersElu";
const CAST = "e3dW4uuUjFLZEYpo";
const EFFECT = "CcT0AxuUVpZFdtfX";
// A spell with a saving throw the foe casts at the caster: Sacred Flame of the Player's Handbook (played in xphb tiny hut).
const FLAME = "Compendium.dnd-players-handbook.spells.Item.phbsplSacredFlam";
const FOE = "mmBanditCaptain0";

// covers: before the ward the caster saves against a foe's spell without Advantage; the cast puts the ward's effect on the
// caster; with it the same spell is saved against with Advantage.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const caster = await h.caster();
  const foe = await h.target(FOE);
  if (!caster || !foe) { h.expect(false, "the creatures could not be placed"); return; }
  const itemId = await h.give(caster, ITEM, { spell: true });
  const flameId = await h.give(foe, FLAME, { spell: true });
  await h.setHp(caster, 100);
  await h.pause(800);

  // The cantrip's saving-throw activity on the foe's copy, read on the page.
  const flameActivity = await h.script(`const it = ${h.actorOf(foe)}?.items.get(${JSON.stringify(flameId)});
    return (it?.system.activities ?? []).find((a) => a.type === "save")?.id ?? null;`);
  if (!flameActivity) { h.expect(false, "the cantrip's save activity could not be read"); return; }
  // The mode of the caster's saving throw against one cast of the cantrip ("advantage", "disadvantage" or null).
  const saveMode = async () => {
    await h.setHp(caster, 100);
    const done = await h.use({ caster: foe, itemId: flameId, activityId: flameActivity, targets: [caster], consume: false });
    await h.pause(1500);
    const save = done.of(caster)?.save ?? null;
    return { rolled: Number.isFinite(save?.total), mode: save?.mode ?? null };
  };

  // Control: no ward yet, the save is rolled without Advantage.
  const before = await saveMode();
  h.log(`before the ward: rolled ${before.rolled}, mode ${before.mode}`);
  h.expect(before.rolled && before.mode !== "advantage", "check 1: without the ward the caster saves against the spell without Advantage");

  // The ward cast on the caster (no slot spent); its effect is read among the effects new on the caster.
  const name = await h.script(`return ${h.actorOf(caster)}.items.get(${JSON.stringify(itemId)})?.effects.get(${JSON.stringify(EFFECT)})?.name ?? null;`);
  const placed = await h.fresh(caster);
  const ward = async () => (await placed()).filter((e) => e.name === name);
  const used = await ctx.use({ tokenId: caster.id, itemId, activityId: CAST, targetTokenIds: [], consume: false });
  if (used?.used === false || !used?.usageMessageId) {
    throw new Error(`the use of activity ${CAST} was refused (${used?.reason ?? used?.error ?? "no usage message"})`);
  }
  await ctx.settle(used.usageMessageId).catch(() => null);
  const on = await h.until(async () => (await ward()).length === 1, 16);
  h.log(`ward effect: ${name}, on the caster: ${(await ward()).length}`);
  h.expect(!!name && on, "check 2: the cast places the ward's effect on the caster");
  if (!on) return;

  // With the ward, the same spell: the save is rolled with Advantage (the pack's rule, read on the borne effect).
  const after = await saveMode();
  h.log(`with the ward: rolled ${after.rolled}, mode ${after.mode}`);
  h.expect(after.rolled && after.mode === "advantage", "check 3: under the ward the caster saves against the spell with Advantage");
});
