// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./wow-spell-metamorphosis.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.dnd-world-warcraft.spells.Item.wowsplMetamorpho";
// The Havoc option: its utility activity and the effect it places on the caster.
const HAVOC = "eYXcEuLIO29JNIYH";
const HAVOC_EFFECT = "brX1xoLYHNZ10oXV";
// A simple melee weapon of the SRD 2024 (dnd5e equipment24), lent to the caster for the run.
const CLUB = "Compendium.dnd5e.equipment24.Item.phbwepClub000000";
const FOE = "mmBanditCaptain0";
// The engine marks a bonus part with the key of its declaration: the identifier the rule is registered under (this one, or
// its edition-scoped form, which ends the same way).
const IDENTIFIER = "metamorphosis";
// A page script: the damage messages a token has spoken so far, each with its rolls (total, type, the engine's bonus mark).
const DAMAGE = (tokenId) => `return game.messages.contents
  .filter((x) => x.type === "damage" && x.speaker?.token === ${JSON.stringify(tokenId)})
  .map((m) => (m.rolls ?? []).map((r) => ({ total: r.total, type: r.options?.type ?? null,
    bonus: r.options?.["dnd5e-combat"]?.bonusPart ?? null })));`;

// covers: a club hit before the Havoc option gets no extra part; once Havoc's effect is on the caster, a club hit gets one
// extra fire part of 1 to 6.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const caster = await h.caster();
  // Beside the caster: a club reaches 5 feet.
  const foe = await h.target(FOE, "Lanceur");
  if (!caster || !foe) { h.expect(false, "the creatures could not be placed"); return; }
  const actor = h.actorOf(caster);
  const itemId = await h.give(caster, ITEM, { spell: true });
  const clubId = await ctx.ensureItem(caster, CLUB, { system: { equipped: true, proficient: 1 }, byUuid: true });
  await h.pause(1000);
  const attackId = await h.script(`return ${actor}?.items.get(${JSON.stringify(clubId)})`
    + `?.system.activities.find((a) => a.type === "attack")?.id ?? null;`);
  const havocName = await h.script(`return ${actor}.items.get(${JSON.stringify(itemId)})?.effects`
    + `.get(${JSON.stringify(HAVOC_EFFECT)})?.name ?? null;`);
  h.log(`club attack ${attackId}, Havoc effect ${havocName}`);
  if (!attackId || !havocName) { h.expect(false, "the club's attack or the Havoc effect could not be found"); return; }

  const ownParts = (rolls) => (rolls ?? []).filter((r) => String(r.bonus ?? "").endsWith(IDENTIFIER));
  // Club swings (no use spent) until one hits; the damage rolls of that hit are handed back, or null.
  const swingUntilHit = async () => {
    const swing = { caster, itemId: clubId, activityId: attackId, targets: [foe], consume: false };
    for (let n = 0; n < 20; n++) {
      await h.setHp(foe, 60);
      await h.pause(400);
      const seen = ((await h.script(DAMAGE(caster.id))) ?? []).length;
      const done = await h.use(swing);
      if (!["hit", "crit"].includes(done.outcome(foe))) continue;
      await h.until(async () => ((await h.script(DAMAGE(caster.id))) ?? []).length > seen, 10);
      await h.pause(800);
      return ((await h.script(DAMAGE(caster.id))) ?? []).slice(seen).flat();
    }
    return null;
  };

  // Check 1: no Havoc yet, the spell only held: a hit carries no part from it.
  const plain = await swingUntilHit();
  h.log(`hit without Havoc: ${JSON.stringify(plain)}`);
  h.expect(!!plain && plain.length > 0 && ownParts(plain).length === 0, "check 1: without Havoc a club hit gets no extra part");

  // Check 2: the Havoc option used (no use spent): its effect lands on the caster.
  const placed = await h.fresh(caster);
  const havoc = async () => (await placed()).filter((e) => e.name === havocName);
  ctx.restore(async () => {
    for (const e of await havoc()) {
      await h.script(`await ${actor}.effects.get(${JSON.stringify(e?._id ?? e?.id)})?.delete(); return true;`).catch(() => {});
    }
  });
  const used = await ctx.use({ tokenId: caster.id, itemId, activityId: HAVOC, targetTokenIds: [], consume: false });
  if (used?.usageMessageId) await ctx.settle(used.usageMessageId).catch(() => null);
  const on = await h.until(async () => (await havoc()).length === 1, 16);
  h.expect(on, "check 2: the Havoc option places its effect on the caster");
  if (!on) return;

  // Check 3: with Havoc on, a club hit gets one extra fire part rolled on a d6.
  const hot = await swingUntilHit();
  h.log(`hit with Havoc: ${JSON.stringify(hot)}`);
  const parts = ownParts(hot);
  h.expect(parts.length === 1 && parts[0].type === "fire" && parts[0].total >= 1 && parts[0].total <= 6,
    "check 3: with Havoc on, a melee weapon hit gets one extra fire part of 1 to 6");
});
