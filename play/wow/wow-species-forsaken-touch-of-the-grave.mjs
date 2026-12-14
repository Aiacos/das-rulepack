// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./wow-species-forsaken-touch-of-the-grave.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.dnd-world-warcraft.origins.Item.wowsptTouchGrave";
const TOUCH = "H8XsRGtdupPpVDjS";
const FIRE_BOLT = "Compendium.dnd-players-handbook.spells.Item.phbsplFireBolt00";
const BOLT_ATTACK = "23hcoYMwc0GUIB6V";
const FOE = "mmBanditCaptain0";

// covers: a Fire Bolt that hurts a foe opens the trait's offer for the bearer; the trait's Necrotic activity used on the foe
// heals the bearer by exactly the hit points the foe lost.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const bearer = await h.caster();
  const foe = await h.target(FOE);
  if (!bearer || !foe) { h.expect(false, "the creatures could not be placed"); return; }
  const actor = h.actorOf(bearer);
  const itemId = await h.give(bearer, ITEM);
  const boltId = await h.give(bearer, FIRE_BOLT, { spell: true });
  await h.pause(1000);
  // Everyone is asked during the run, then the setting is put back.
  const asked = await ctx.engine("setting", { key: "reactionPrompts", value: "ask" });
  ctx.restore(() => ctx.engine("setting", { key: "reactionPrompts", value: asked?.before ?? "level" }).catch(() => {}));
  if (!(await h.combat(bearer, foe))) return;
  await h.pause(800);
  const refill = () => h.script(`await ${actor}.items.get(${JSON.stringify(itemId)})?.update({ "system.uses.spent": 0 }); return true;`);

  // 1. The bearer bolts the foe until a hit deals damage and the window offers the trait; the offer is declined (part 2 uses it).
  let seen = null;
  for (let n = 0; n < 14 && !seen; n++) {
    await refill();
    await h.setHp(foe, 120);
    const mark = (await ctx.engineLog()).length;
    // The scenario tool silences every reaction window by default: this use lets them open.
    const running = ctx.use({ tokenId: bearer.id, itemId: boltId, activityId: BOLT_ATTACK, targetTokenIds: [foe.id], consume: false,
      usageConfig: { "dnd5e-combat": { autoReact: false } } }).catch((e) => ({ error: e.message }));
    let offered = null;
    for (const stop = Date.now() + 25000; !offered && Date.now() < stop;) {
      const r = await ctx.call("list-dialogs", { dialogsOnly: true, waitMs: 800 }).catch(() => null);
      const open = (r?.windows ?? [])[0] ?? null;
      if (open) {
        const labels = (open.buttons ?? []).map((b) => b.label ?? "");
        if (labels.some((l) => /Touch of the Grave|Extra Damage/i.test(l))) offered = { title: open.title, labels };
        // Every window is declined: the foe's own reactions, and the trait's offer once it is seen.
        await ctx.call("answer-dialog", { id: open.id, button: "none" }).catch(() => {});
      } else if ((await ctx.engineLog()).slice(mark).some((l) => /: miss|action resolved/.test(l))) {
        await h.pause(2500);
        const last = await ctx.call("list-dialogs", { dialogsOnly: true, waitMs: 800 }).catch(() => null);
        if (!(last?.windows ?? []).length) break;
      }
    }
    await running;
    if (offered) seen = { offered, tries: n + 1 };
  }
  h.log(`the window after the bolt: ${JSON.stringify(seen)}`);
  h.expect(!!seen, "check 1: after the bearer's bolt damages the foe, the trait's Necrotic activity is offered");
  await h.script(`for (const d of [...foundry.applications.instances.values()].filter((x) => x.rendered && /Dialog/.test(x.constructor.name)))
    await d.close(); return true;`);
  await h.pause(1500);

  // 2. The trait's activity used on the foe: the bearer regains what the foe lost. Room to heal first, temporary hit points cleared.
  const max = Number(await h.script(`return ${actor}?.system.attributes.hp.effectiveMax ?? ${actor}?.system.attributes.hp.max ?? 0;`)) || 0;
  const was = Number(await h.script(`return ${actor}?.system.attributes.hp.temp ?? 0;`)) || 0;
  ctx.restore(() => h.script(`await ${actor}.update({ "system.attributes.hp.temp": ${was} }); return true;`).catch(() => {}));
  await h.script(`await ${actor}.update({ "system.attributes.hp.temp": 0 }); return true;`);
  // The foe at its own maximum, not 120: dnd5e's applyDamage clamps the new value to the maximum, so a value set above it made
  // the first run read a loss of 80 for a 9-point hit (the engine logged 9 dealt and 9 regained).
  const foeMax = Number(await h.script(`return ${h.actorOf(foe)}?.system.attributes.hp.effectiveMax
    ?? ${h.actorOf(foe)}?.system.attributes.hp.max ?? 0;`)) || 0;
  await h.setHp(foe, foeMax);
  await h.setHp(bearer, 1);
  await refill();
  await h.pause(500);
  const before = { bearer: await h.hp(bearer), foe: await h.hp(foe) };
  await h.use({ caster: bearer, itemId, activityId: TOUCH, targets: [foe], consume: false, rollDamage: true });
  await h.until(async () => (await h.hp(foe)) < before.foe, 16);
  await h.until(async () => (await h.hp(bearer)) > before.bearer, 12);
  await h.pause(800);
  const lost = before.foe - (await h.hp(foe));
  const gained = (await h.hp(bearer)) - before.bearer;
  h.log(`bearer max ${max}, start ${before.bearer}: the foe lost ${lost}, the bearer regained ${gained}`);
  h.expect(lost >= 1 && gained === Math.min(lost, max - before.bearer),
    "check 2: the bearer regains as many hit points as the Necrotic damage the trait dealt");
});
