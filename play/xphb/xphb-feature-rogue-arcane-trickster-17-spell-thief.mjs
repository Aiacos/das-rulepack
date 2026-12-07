// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./xphb-feature-rogue-arcane-trickster-17-spell-thief.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.dnd-players-handbook.classes.Item.phbrgeSpellThief";
const FIRE_BOLT = "Compendium.dnd-players-handbook.spells.Item.phbsplFireBolt00";
const BOLT_ATTACK = "23hcoYMwc0GUIB6V";
const FOE = "mmBanditCaptain0";
const HP_SET = 40;

// covers: a foe's spell attack hits the arena caster; the feature's reaction is offered and taken, and once the foe fails
// the save the attack misses and no hit points are lost.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const bearer = await h.caster();
  const foe = await h.target(FOE);
  if (!bearer || !foe) return;
  const itemId = await h.give(bearer, ITEM);
  const boltId = await h.give(foe, FIRE_BOLT, { spell: true });
  await h.pause(1000);
  // Everyone is asked for their reaction during the run, then the setting is put back.
  const asked = await ctx.engine("setting", { key: "reactionPrompts", value: "ask" });
  ctx.restore(() => ctx.engine("setting", { key: "reactionPrompts", value: asked?.before ?? "level" }).catch(() => {}));
  // The feature has one use per Long Rest in its data: it is put back before each try, so a save the foe makes does not end the run.
  const refill = () => h.script(`await ${h.actorOf(bearer)}.items.get(${JSON.stringify(itemId)})?.update({ "system.uses.spent": 0 });
    return true;`);

  // The foe casts its spell attack at the bearer; each offer of the feature is taken; until the foe's failed save makes it miss.
  let missed = null; let offers = 0; let stood = 0;
  for (let n = 0; n < 25 && !missed; n++) {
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
        const offer = (open.buttons ?? []).find((b) => /Spell Thief/i.test(b.label ?? "")) ?? null;
        await ctx.call("answer-dialog", { id: open.id, button: offer ? offer.action ?? offer.label : "none" }).catch(() => {});
        if (offer) { taken = true; offers += 1; }
      } else if ((await ctx.engineLog()).slice(mark).some((l) => /: miss|action resolved/.test(l))) {
        await h.pause(2500);
        const last = await ctx.call("list-dialogs", { dialogsOnly: true, waitMs: 800 }).catch(() => null);
        if (!(last?.windows ?? []).length) break;
      }
    }
    await running;
    await h.pause(2000);
    const lines = (await ctx.engineLog()).slice(mark).map((l) => l.replace(/^dnd5e-combat \| /, "").slice(0, 160));
    if (lines.some((l) => /Spell Thief.*the hit stands/.test(l))) stood += 1;
    if (taken && lines.some((l) => /Spell Thief.*the attack misses/.test(l))) {
      missed = { tries: n + 1, hp: await h.hp(bearer), lines: lines.filter((l) => /Spell Thief|saving throw|miss|hit|reaction/i.test(l)) };
    }
  }
  h.log(`offers taken: ${offers}, saves made by the foe: ${stood}, miss: ${JSON.stringify(missed)?.slice(0, 900)}`);
  h.expect(!!missed, "check 1: a spell attack hits the bearer, the reaction is offered, and the foe's failed save turns it into a miss");
  h.expect(!!missed && Number(missed.hp) === HP_SET,
    "check 2: the spell attack made to miss leaves the bearer's hit points untouched");
});
