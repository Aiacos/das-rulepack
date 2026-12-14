// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./wow-feature-paladin-oath-of-the-holy-7-lightbringers-aura.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.dnd-world-warcraft.classes.Item.wowpdnLightbAura";
// A level 1 spell that restores hit points; then a cantrip that heals nobody.
const HEAL_SPELL = "Compendium.dnd-players-handbook.spells.Item.phbsplCureWounds";
const OTHER_SPELL = "Compendium.dnd-players-handbook.spells.Item.phbsplFireBolt00";

// covers: a healing spell on a badly wounded creature brings the question; that creature, chosen, regains the spell's healing
// plus the feature's own 1d6 roll. A cantrip that heals nobody brings no question.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const paladin = await h.caster();
  const foe = paladin ? await h.target("mmBanditCaptain0") : null;
  if (!paladin || !foe) { h.expect(false, "the creatures could not be placed"); return; }
  const actor = h.actorOf(paladin);
  const featId = await h.give(paladin, ITEM);
  const healSpellId = await h.give(paladin, HEAL_SPELL, { spell: true });
  const otherSpellId = await h.give(paladin, OTHER_SPELL, { spell: true });
  await h.pause(800);
  const activityOf = (spellId, type) => h.script(`return ${actor}.items.get(${JSON.stringify(spellId)})?.system.activities
    .find((a) => a.type === ${JSON.stringify(type)})?.id ?? null;`);
  const healId = await activityOf(healSpellId, "heal");
  const boltId = await activityOf(otherSpellId, "attack");
  if (!healId || !boltId) { h.expect(false, "a lent spell lacks the activity the play needs"); return; }

  // The healing spell made a prepared spell cast with slots, two level 1 slots, none above (put back by the lending).
  await h.script(`await ${actor}.items.get(${JSON.stringify(healSpellId)})?.update({ "system.method": "spell", "system.prepared": 1 });
    return true;`);
  const levels = {};
  for (let n = 1; n <= 9; n++) {
    levels[`system.spells.spell${n}.override`] = n === 1 ? 2 : 0;
    levels[`system.spells.spell${n}.value`] = n === 1 ? 2 : 0;
  }
  await h.script(`await ${actor}.update(${JSON.stringify(levels)}); return true;`);
  // The foe well under half its hit points, so far under its maximum that no healing of the play is capped.
  await h.setHp(foe, 4);
  await h.pause(800);
  const hpOf = async (t) => { const v = await h.hp(t); return typeof v === "number" ? v : Number(v?.value); };

  // The healing rolls posted since the mark, each with the id of the item it came from. dnd5e 6 posts a heal activity's roll as a
  // message of type "healing" (a damage roll: type "damage"), its activity under `system.activity.uuid`
  // (wt-main adapter/engine/messages.mjs, readDamageMessage); it sets no `flags.dnd5e.roll.type`, which the first version read.
  const mark = () => h.script("globalThis.__lbaSeen = new Set(game.messages.keys()); return true;");
  const rollsSince = () => h.script(`const seen = globalThis.__lbaSeen ?? new Set();
    return game.messages.contents.filter((m) => !seen.has(m.id) && m.rolls?.length && ["healing", "damage"].includes(m.type))
      .map((m) => ({ kind: m.type,
        item: String(m.system?.activity?.uuid ?? "").match(/Item\\.([^.]+)\\.Activity/)?.[1] ?? m.getAssociatedItem?.()?.id ?? null,
        total: m.rolls.reduce((s, r) => s + (Number(r.total) || 0), 0) }));`);
  const quiet = { "dnd5e-combat": { autoReact: false } };

  // The healing spell on the foe: the question offers the spell's targets; the foe is chosen.
  const before = await hpOf(foe);
  await mark();
  const cast = await ctx.use({ tokenId: paladin.id, itemId: healSpellId, activityId: healId, targetTokenIds: [foe.id], rollDamage: true,
    usageConfig: quiet });
  if (cast?.used === false || !cast?.usageMessageId) {
    h.expect(false, `the healing spell could not be cast (${cast?.reason ?? cast?.error ?? "no usage message"})`);
    return;
  }
  const foeName = await h.script(`return canvas.scene.tokens.get(${JSON.stringify(foe.id)})?.name ?? null;`);
  const asked = await h.answerLabel(foeName, 30);
  h.log(`question after the healing spell answered with ${foeName}: ${asked}`);
  h.expect(asked, "check 1: after a healing spell, the engine offers the feature's extra healing to the healed creature");

  let rolls = [];
  const both = await h.until(async () => {
    rolls = (await rollsSince()) ?? [];
    return rolls.some((r) => r.item === featId) && rolls.some((r) => r.item === healSpellId);
  }, 20);
  await ctx.settle(cast.usageMessageId).catch(() => null);
  const extra = rolls.filter((r) => r.item === featId);
  const spell = rolls.filter((r) => r.item === healSpellId);
  h.log(`healing rolls: ${JSON.stringify(rolls)}`);
  h.expect(both && extra.length === 1 && extra[0].total >= 1 && extra[0].total <= 6,
    "check 2: the feature rolls one extra 1d6 of healing after the spell");

  const want = before + spell.reduce((s, r) => s + r.total, 0) + extra.reduce((s, r) => s + r.total, 0);
  let after = before;
  await h.until(async () => { after = await hpOf(foe); return after === want; }, 20);
  h.log(`foe hit points ${before} -> ${after}, expected ${want}`);
  h.expect(extra.length === 1 && after === want, "check 3: the healed creature regains the spell's healing plus the extra 1d6");

  // A cantrip that heals nobody: no question (one that opens anyway is answered with nobody).
  await mark();
  const bolt = await ctx.use({ tokenId: paladin.id, itemId: otherSpellId, activityId: boltId, targetTokenIds: [foe.id], usageConfig: quiet });
  if (bolt?.used === false || !bolt?.usageMessageId) {
    h.expect(false, `the cantrip could not be cast (${bolt?.reason ?? bolt?.error ?? "no usage message"})`);
    return;
  }
  const askedBolt = await h.answer(0, 12);
  await ctx.settle(bolt.usageMessageId).catch(() => null);
  const extraAfterBolt = ((await rollsSince()) ?? []).filter((r) => r.item === featId).length;
  h.log(`question after the cantrip: ${askedBolt}, extra healing rolls: ${extraAfterBolt}`);
  h.expect(!askedBolt && extraAfterBolt === 0, "check 4: a cantrip that heals nobody brings no question and no extra healing");
});
