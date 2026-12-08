// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./tce-feature-warlock-fathomless-10-grasping-tentacles.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.dnd-tashas-cauldron.tcoe-character-options.Item.tcoefatGraspingT";
const SPELL = "Compendium.dnd-players-handbook.spells.Item.phbsplEvardsBlac";

// covers: concentrating on Evard's Black Tentacles, the warlock who holds the feature takes damage and keeps the spell with no
// saving throw asked; once the feature is taken away, the same damage asks for the Concentration save. Without the rule the
// first damage already asks for the save (check 2 fails).
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const warlock = await h.caster();
  const target = await h.target("mmBanditCaptain0");
  if (!warlock || !target) { h.expect(false, "the creatures could not be placed"); return; }
  const spellId = await h.give(warlock, SPELL, { spell: true });
  const itemId = await h.give(warlock, ITEM);
  // Hit points high enough for both hits; put back afterwards.
  await h.setHp(warlock, 100);
  await h.pause(800);

  // The spell's area is laid over the target's own squares (the runner places the zone the engine would ask for).
  const box = await ctx.box(target);
  const done = await h.use({ caster: warlock, itemId: spellId, targets: [target], consume: false,
    area: { shape: "rectangle", ...box } });
  if (done.used?.regionId) {
    ctx.restore(() => ctx.call("delete-scene-object", { type: "Region", objectId: done.used.regionId }).catch(() => {}));
  }
  await h.pause(1000);
  const concentrating = async () => (await ctx.effectsFrom(warlock, "evards-black-tentacles", "black-tentacles"))
    .some((e) => (e.statuses ?? []).includes("concentrating"));
  h.expect(await concentrating(), "check 1: the warlock concentrates on Black Tentacles");

  await ctx.engineLog();
  await ctx.engine("hurt", { tokenId: warlock.id, amount: 30, type: "necrotic" });
  await h.pause(3000);
  const kept = (await ctx.engineLog()).some((l) => /concentration kept without a saving throw/.test(l));
  h.expect(kept && (await concentrating()), "check 2: 30 damage with the feature: the spell is kept, and no saving throw is asked");

  // The same damage without the feature: the engine asks for the Concentration save.
  const { actorId } = await h.documentOf(warlock);
  await ctx.call("remove-embedded-item", { documentType: "Actor", id: actorId, itemId });
  await h.pause(800);
  await ctx.engine("hurt", { tokenId: warlock.id, amount: 30, type: "necrotic" });
  await h.pause(4000);
  const asked = (await ctx.engineLog()).some((l) => /concentration saving throw/.test(l));
  h.expect(asked, "check 3: the same damage without the feature asks for a Concentration saving throw");
});
