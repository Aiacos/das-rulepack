// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./wow-feature-cleric-shadow-domain-3-devouring-plague.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.dnd-world-warcraft.classes.Item.wowclcDevourPlag";
const STRIKE = "dOgyyJGMvz4i55aX";
const FOE = "mmBanditCaptain0";

// covers: the feature's Necrotic roll hurts a foe 20 ft away, and the cleric regains exactly the hit points the foe lost.
export default handWritten(json, async (h) => {
  const caster = await h.caster();
  // The arena's target spot is 20 ft from the caster: inside the activity's 30 ft range.
  const foe = await h.target(FOE);
  if (!caster || !foe) return;
  const actor = h.actorOf(caster);
  const itemId = await h.give(caster, ITEM);
  await h.pause(1000);
  // Room to heal: the caster's temporary hit points cleared, its hit points set low (the 1d10 heals at most 10).
  const max = Number(await h.script(`return ${actor}?.system.attributes.hp.effectiveMax ?? ${actor}?.system.attributes.hp.max ?? 0;`)) || 0;
  const was = Number(await h.script(`return ${actor}?.system.attributes.hp.temp ?? 0;`)) || 0;
  h.ctx.restore(() => h.script(`await ${actor}.update({ "system.attributes.hp.temp": ${was} }); return true;`).catch(() => {}));
  await h.script(`await ${actor}.update({ "system.attributes.hp.temp": 0 }); return true;`);
  const start = max > 11 ? 1 : Math.max(1, max - 10);
  await h.setHp(caster, start);
  await h.pause(500);
  const before = { caster: await h.hp(caster), foe: await h.hp(foe) };

  // The damage activity used by hand on the foe, without spending a use; its plain damage roll is asked for.
  await h.use({ caster, itemId, activityId: STRIKE, targets: [foe], consume: false, rollDamage: true });
  await h.until(async () => (await h.hp(foe)) < before.foe, 16);
  await h.until(async () => (await h.hp(caster)) > before.caster, 12);
  await h.pause(800);
  const lost = before.foe - (await h.hp(foe));
  const gained = (await h.hp(caster)) - before.caster;
  h.log(`caster max ${max}, start ${before.caster}: the foe lost ${lost}, the caster regained ${gained}`);
  h.expect(lost >= 1 && lost <= 10, "check 1: the feature's 1d10 Necrotic damage reaches the foe");
  h.expect(lost >= 1 && gained === Math.min(lost, max - before.caster),
    "check 2: the cleric regains as many hit points as the Necrotic damage dealt");
});
