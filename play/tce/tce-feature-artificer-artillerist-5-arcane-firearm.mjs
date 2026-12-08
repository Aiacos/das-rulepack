// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./tce-feature-artificer-artillerist-5-arcane-firearm.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.dnd-tashas-cauldron.tcoe-character-options.Item.tcoeartArcaneFir";
// An artificer class for the run (the one the test world already has), so that the lent spell reads as an Artificer spell.
const CLASS = "Compendium.dnd-forge-artificer.options.Item.efaArtificer0000";
// Scorching Ray (dnd5e's 2024 spells): three rays, chained by the engine, each with its own damage roll.
const SPELL = "Compendium.dnd5e.spells24.Item.phbsplScorchingR";
const MODULE_ID = "dnd5e-combat";

// covers: an artificer's Scorching Ray with several rays hitting: exactly one damage roll of the cast gets a d8 of fire.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const artificer = await h.caster();
  const target = await h.target("mmBanditCaptain0");
  if (!target) return;
  await ctx.ensureItem(artificer, CLASS, { system: { levels: 5 } });
  const spellId = await h.give(artificer, SPELL, { spell: true });
  const itemId = await h.give(artificer, ITEM);
  // The spell counted as the artificer's own for the run.
  const was = await h.script(`const i = ${h.actorOf(artificer)}?.items.get(${JSON.stringify(spellId)});
    if (!i) return null; const before = i.system.sourceClass ?? ""; await i.update({ "system.sourceClass": "artificer" }); return before;`);
  ctx.restore(() => h.script(`const i = ${h.actorOf(artificer)}?.items.get(${JSON.stringify(spellId)});
    if (i) await i.update({ "system.sourceClass": ${JSON.stringify(was ?? "")} }); return true;`));
  // The target's AC at 1 for the run, so that rays hit and one cast gives several damage rolls (nothing left to chance).
  const ac = await h.script(`const a = ${h.actorOf(target)}; if (!a) return null;
    const before = { calc: a.system.attributes.ac.calc, flat: a.system.attributes.ac.flat ?? null };
    await a.update({ "system.attributes.ac.calc": "flat", "system.attributes.ac.flat": 1 }); return before;`);
  if (ac) {
    ctx.restore(() => h.script(`const a = ${h.actorOf(target)}; if (a) await a.update({ "system.attributes.ac.calc": ${JSON.stringify(ac.calc)},
      "system.attributes.ac.flat": ${JSON.stringify(ac.flat)} }); return true;`));
  }
  await h.pause(1000);
  h.log(`lent: spell ${spellId}, feature ${itemId}`);

  // One cast at the target, waited until its chained rays are settled: the damage cards of the cast.
  const cast = async () => {
    await h.setHp(target, 300);
    const since = await ctx.lastMessageId();
    const used = await ctx.use({ tokenId: artificer.id, itemId: spellId, activityType: "attack", consume: false,
      targetTokenIds: [target.id] });
    if (used?.usageMessageId) await ctx.settle(used.usageMessageId, { timeoutMs: 45000 }).catch(() => null);
    for (const stop = Date.now() + 60000; Date.now() < stop; await h.pause(1000)) {
      const chained = (await ctx.messagesSince(since)).filter((m) => (m.type === "usage")
        && (m.flags?.[MODULE_ID]?.projectileOf ?? m.flags?.projectileOf));
      const steps = chained.map((m) => (m.flags?.[MODULE_ID] ?? m.flags)?.resolution?.step);
      if ((chained.length >= 2) && steps.every((s) => ["done", "missed"].includes(s))) break;
    }
    await h.pause(2500);
    return (await ctx.messagesSince(since)).filter((m) => m.type === "damage");
  };
  let damages = null;
  for (let i = 0; i < 4 && !damages; i++) {
    const d = await cast();
    h.log(`cast ${i + 1}: ${d.length} damage roll(s) — ${d.map((m) => (m.rolls ?? []).map((r) => r.formula).join(" + ")).join(" | ")}`);
    if (d.length >= 2) damages = d;
  }
  if (!h.expect(!!damages, "check 1: at least two rays of one cast hit and roll damage (4 casts at most)")) return;
  const ours = (m) => ((m.flags?.[MODULE_ID] ?? m.flags)?.bonuses ?? [])
    .filter((b) => (b.identifier ?? b.key) === "arcane-firearm" || /Arcane Firearm/i.test(b.name ?? ""));
  const carrying = damages.filter((m) => ours(m).length);
  h.expect(carrying.length === 1,
    `check 2: the feature's d8 on exactly one of the cast's ${damages.length} damage rolls (${carrying.length})`);
  const part = carrying.length ? ours(carrying[0])[0] : null;
  h.log(`the bonus part: ${JSON.stringify(part ? { formula: part.formula, damageType: part.damageType } : null)}`);
  h.expect(!!part && /^1d8$/.test(String(part.formula).replace(/\s/g, "")) && part.damageType === "fire",
    "check 3: that bonus is 1d8 of the spell's own type (fire)");
});
