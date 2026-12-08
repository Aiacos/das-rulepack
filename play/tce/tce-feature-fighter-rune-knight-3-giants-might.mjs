// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./tce-feature-fighter-rune-knight-3-giants-might.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.dnd-tashas-cauldron.tcoe-character-options.Item.tcoerunGiantsMig";
// Owned at level 18: the rule reads its presence to raise the die to a d10.
const JUGGERNAUT = "Compendium.dnd-tashas-cauldron.tcoe-character-options.Item.tcoerunJuggernau";
// An Unarmed Strike (dnd5e 2024 Player's Handbook): a weapon item with no die of its own, one attack roll settled by the engine.
const STRIKE = "Compendium.dnd-players-handbook.classes.Item.phbmnkUnarmedStr";
const GROW = "6WAZ3tQmTRZTVWe8";
const IMBUED = "y8qsRV9N1oa9jYBf";
const DIE = (n) => new RegExp(`(^|[^0-9])1d${n}([^0-9]|$)`);

// covers: without the feature's effect a hit adds no die; with it the first hit of the bearer's turn adds a d6 and the second
// adds none; once Runic Juggernaut is owned, the next turn's first hit adds a d10 instead.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const bearer = await h.caster();
  // Beside the bearer: an Unarmed Strike reaches 5 feet.
  const target = await h.target("mmBanditCaptain0", "Lanceur");
  if (!target) return;
  const strikeId = await h.give(bearer, STRIKE);
  // The activity's effects are level-gated (3 and 18): the Fighter class lent at level 3 for the run.
  await ctx.ensureItem(bearer, "Compendium.dnd5e.classes.Item.ABEBgWyRhVlDUIfq", { system: { levels: 3 } });
  const mightId = await h.give(bearer, ITEM);
  await h.pause(1500);
  const actor = h.actorOf(bearer);
  if (!(await h.combat(bearer, target))) return;

  // One strike again until it hits (15 tries at most: the attack roll is random); the formulas of that hit's damage rolls.
  const hitRolls = async () => {
    for (let n = 0; n < 15; n++) {
      await h.setHp(target, 200);
      const since = await ctx.lastMessageId();
      const u = await ctx.use({ tokenId: bearer.id, itemId: strikeId, activityType: "attack", targetTokenIds: [target.id] });
      const r = u?.usageMessageId ? await ctx.settle(u.usageMessageId, { timeoutMs: 45000 }).catch(() => null) : null;
      if (!(r?.targets ?? []).some((t) => t.hit === true)) continue;
      await h.pause(4000);
      const msgs = await ctx.messagesSince(since);
      return msgs.filter((m) => m.type === "damage").flatMap((m) => (m.rolls ?? []).map((x) => String(x.formula).trim()));
    }
    return null;
  };

  // A hit before the feature is used: the rule must add nothing.
  const bare = await hitRolls();
  h.log(`hit without the effect: ${JSON.stringify(bare)}`);

  // The feature's own activity, once: its effect on the bearer (read among the effects new on the actor).
  const name = await h.script(`return ${actor}.items.get(${JSON.stringify(mightId)})?.effects.get(${JSON.stringify(IMBUED)})?.name ?? null;`);
  const placed = await h.fresh(bearer);
  const used = await ctx.use({ tokenId: bearer.id, itemId: mightId, activityId: GROW, targetTokenIds: [], consume: false });
  if (used?.usageMessageId) await ctx.settle(used.usageMessageId).catch(() => null);
  const grown = await h.until(async () => (await placed()).some((e) => e.name === name), 16);
  h.log(`effect name: ${name}; new effects: ${JSON.stringify((await placed()).map((e) => e.name))}`);
  h.expect(!!name && grown, "check 1: the feature's activity puts its effect on the bearer");

  const first = await hitRolls();
  const second = first ? await hitRolls() : null;
  h.log(`under the effect, first hit: ${JSON.stringify(first)}; second hit, same turn: ${JSON.stringify(second)}`);
  h.expect(!!bare && !bare.some((f) => DIE(6).test(f)) && !!first && first.some((f) => DIE(6).test(f)),
    "check 2: a hit adds no d6 without the effect, and the first hit under it adds one");
  h.expect(!!second && second.length > 0 && !second.some((f) => DIE(6).test(f)),
    "check 3: the second hit in the same turn adds no extra die");

  // Runic Juggernaut owned from now on; the bearer's next turn (the effect lasts a minute).
  await h.give(bearer, JUGGERNAUT);
  await h.pause(1000);
  const back = await h.casterTurn(bearer);
  const third = back ? await hitRolls() : null;
  h.log(`next turn (${back}), with Runic Juggernaut: ${JSON.stringify(third)}`);
  h.expect(!!third && third.some((f) => DIE(10).test(f)) && !third.some((f) => DIE(6).test(f)),
    "check 4: with Runic Juggernaut owned, the first hit of the next turn adds a d10 instead of a d6");
});
