// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./xge-feature-ranger-monster-slayer-11-magic-users-nemesis.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.world.ddb-base-world-ddb-classes.Item.paMWhch73TKHrpnI";
const FIRE_BOLT = "Compendium.dnd-players-handbook.spells.Item.phbsplFireBolt00";
const BOLT_ATTACK = "23hcoYMwc0GUIB6V";
const FOE = "mmBanditCaptain0";
const HP_SET = 40;

// covers: a hostile caster farther than 5 feet (the item's own range) casts at the bearer; the feature's reaction is offered
// through the cast gate, taken, and once the caster fails the Wisdom save the spell is foiled and the bearer loses no hit points.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const bearer = await h.caster();
  const foe = await h.target(FOE);
  if (!bearer || !foe) return;
  const itemId = await h.give(bearer, ITEM);
  const boltId = await h.give(foe, FIRE_BOLT, { spell: true });
  await h.pause(1000);
  // The distance between the two, in feet: the item's data says 5 feet, the rule's range is 60.
  const feet = await h.script(`const a = canvas.tokens.get(${JSON.stringify(bearer.id)}), b = canvas.tokens.get(${JSON.stringify(foe.id)});
    return canvas.grid.measurePath([a.center, b.center]).distance;`);
  h.log(`distance bearer-foe: ${feet} ft`);
  // Everyone is asked for their reaction during the run, then the setting is put back.
  const asked = await ctx.engine("setting", { key: "reactionPrompts", value: "ask" });
  ctx.restore(() => ctx.engine("setting", { key: "reactionPrompts", value: asked?.before ?? "level" }).catch(() => {}));
  // One use per rest in the item's data: put back before each try, so a save the foe makes does not end the run.
  const refill = () => h.script(`await ${h.actorOf(bearer)}.items.get(${JSON.stringify(itemId)})?.update({ "system.uses.spent": 0 });
    return true;`);

  // The foe casts its spell at the bearer; each offer of the feature is taken; until a failed save foils the spell.
  let foiled = null; let offers = 0; let stood = 0;
  for (let n = 0; n < 25 && !foiled; n++) {
    await refill();
    await h.setHp(bearer, HP_SET);
    const mark = (await ctx.engineLog()).length;
    // The scenario tool silences every reaction by default: this use lets them open.
    const running = ctx.use({ tokenId: foe.id, itemId: boltId, activityId: BOLT_ATTACK, targetTokenIds: [bearer.id], consume: false,
      usageConfig: { "dnd5e-combat": { autoReact: false } } }).catch((e) => ({ error: e.message }));
    let taken = false;
    for (const stop = Date.now() + 25000; Date.now() < stop;) {
      const r = await ctx.call("list-dialogs", { dialogsOnly: true, waitMs: 800 }).catch(() => null);
      const open = (r?.windows ?? [])[0] ?? null;
      if (open) {
        const offer = (open.buttons ?? []).find((b) => /Nemesis/i.test(b.label ?? "")) ?? null;
        await ctx.call("answer-dialog", { id: open.id, button: offer ? offer.action ?? offer.label : "none" }).catch(() => {});
        if (offer) { taken = true; offers += 1; }
      } else if ((await ctx.engineLog()).slice(mark).some((l) => /spell countered|the spell goes through|: miss|action resolved/.test(l))) {
        await h.pause(2500);
        const last = await ctx.call("list-dialogs", { dialogsOnly: true, waitMs: 800 }).catch(() => null);
        if (!(last?.windows ?? []).length) break;
      }
    }
    await running;
    await h.pause(2000);
    const lines = (await ctx.engineLog()).slice(mark).map((l) => l.replace(/^dnd5e-combat \| /, "").slice(0, 160));
    if (lines.some((l) => /Nemesis.*the spell goes through/.test(l))) stood += 1;
    if (taken && lines.some((l) => /Nemesis.*spell countered/.test(l))) {
      foiled = { tries: n + 1, hp: await h.hp(bearer), lines: lines.filter((l) => /Nemesis|saving throw|countered|reaction/i.test(l)) };
    }
  }
  h.log(`offers taken: ${offers}, saves made by the foe: ${stood}, foiled: ${JSON.stringify(foiled)?.slice(0, 900)}`);
  h.expect(!!foiled && Number(feet) > 5,
    "check 1: beyond 5 feet, a foe's cast opens the feature's reaction, and the foe's failed Wisdom save foils the spell");
  h.expect(!!foiled && Number(foiled.hp) === HP_SET,
    "check 2: the foiled spell leaves the bearer's hit points untouched");
});
