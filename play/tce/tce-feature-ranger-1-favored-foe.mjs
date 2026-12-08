// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./tce-feature-ranger-1-favored-foe.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.dnd-tashas-cauldron.tcoe-character-options.Item.tcoeranFavoredFo";
const MARK = "Sltzj5dNESmsWXZs";
const EFFECT = "bJA8uVRwWHpeGVMo";
// A simple melee weapon of the SRD 2024 (dnd5e equipment24), lent to the caster for the run.
const CLUB = "Compendium.dnd5e.equipment24.Item.phbwepClub000000";
const FOE = "mmBanditCaptain0";
// A page script: the damage messages a token has spoken so far, each with its rolls (formula, and the engine's bonus-part key).
const DAMAGE = (tokenId) => `return game.messages.contents
  .filter((x) => x.type === "damage" && x.speaker?.token === ${JSON.stringify(tokenId)})
  .map((m) => (m.rolls ?? []).map((r) => ({ formula: String(r.formula ?? "").replace(/\\s+/g, ""), total: r.total,
    bonus: r.options?.["dnd5e-combat"]?.bonusPart ?? null })));`;

// covers: the mark's own use spends the turn's extra die (a later hit that turn adds none); on the ranger's next turn the first
// hit on the marked foe adds the die, a second hit that turn adds none.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const caster = await h.caster();
  // Beside the caster: a club reaches 5 feet.
  const foe = await h.target(FOE, "Lanceur");
  if (!caster || !foe) return;
  const actor = h.actorOf(caster);
  const itemId = await h.give(caster, ITEM);
  const clubId = await ctx.ensureItem(caster, CLUB, { system: { equipped: true, proficient: 1 }, byUuid: true });
  await h.pause(1000);
  const attackId = await h.script(`return ${actor}?.items.get(${JSON.stringify(clubId)})`
    + `?.system.activities.find((a) => a.type === "attack")?.id ?? null;`);
  const effectName = await h.script(`return ${actor}.items.get(${JSON.stringify(itemId)})?.effects.get(${JSON.stringify(EFFECT)})?.name ?? null;`);
  // The die the rule rolls at the caster's ranger level (none: d4).
  const levels = Number(await h.script(`return ${actor}?.classes?.ranger?.system?.levels ?? 0;`)) || 0;
  const die = 4 + (levels >= 6 ? 2 : 0) + (levels >= 14 ? 2 : 0);
  h.log(`club attack ${attackId}, mark effect ${effectName}, ranger levels ${levels}, expected bonus 1d${die}`);
  if (!attackId || !effectName) { h.expect(false, "the club's attack or the item's effect could not be found"); return; }

  if (!(await h.combat(caster, foe))) return;
  const bonusRolls = (rolls) => (rolls ?? []).filter((r) => !!r.bonus);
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

  // Check 1: the item's activity marks the foe (its own damage rolled), without spending a use.
  const placed = await h.fresh(foe);
  await h.use({ caster, itemId, activityId: MARK, targets: [foe], consume: false, rollDamage: true });
  const marked = await h.until(async () => (await placed()).some((e) => e.name === effectName
    || String(e?.origin ?? "").includes(`Item.${itemId}`)), 16);
  h.expect(marked, "check 1: the item's activity places its mark on the foe");
  if (!marked) return;

  // Check 2: the same turn, a club hit on the marked foe adds no die: the mark's own roll was that turn's.
  const sameTurn = await swingUntilHit();
  h.log(`same turn as the mark: ${JSON.stringify(sameTurn)}`);
  h.expect(!!sameTurn && bonusRolls(sameTurn).length === 0, "check 2: a hit in the turn of the mark adds no extra die");

  // Check 3: the ranger's next turn, the first hit on the marked foe adds the die.
  if (!(await h.casterTurn(caster))) { h.expect(false, "the caster's turn never came back"); return; }
  const stillMarked = (await h.effects(foe)).some((e) => !e.disabled && (e.name === effectName
    || String(e?.origin ?? "").includes(`Item.${itemId}`)));
  const first = await swingUntilHit();
  h.log(`next turn, first hit (mark still there: ${stillMarked}): ${JSON.stringify(first)}`);
  h.expect(!!first && bonusRolls(first).some((r) => r.formula === `1d${die}`),
    `check 3: the first hit of the ranger's next turn on the marked foe adds 1d${die}`);

  // Check 4: a second hit in that turn adds nothing.
  const second = await swingUntilHit();
  h.log(`next turn, second hit: ${JSON.stringify(second)}`);
  h.expect(!!second && bonusRolls(second).length === 0, "check 4: a second hit in the same turn adds no extra die");
});
