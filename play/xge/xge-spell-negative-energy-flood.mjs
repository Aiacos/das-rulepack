// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";
import { isTarget } from "../lib/steps.mjs";

const json = (await import("./xge-spell-negative-energy-flood.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.world.ddb-base-world-ddb-spells.Item.ddbNegatEneFlo14";
const LIVING = "saveNegaEnerFloo";
const UNDEAD_BRANCH = "addUndeadTarget1";
// One undead and one humanoid, the two sides of the rule.
const UNDEAD = "mmZombie00000000";
const HUMANOID = "mmBanditCaptain0";

// covers: the necrotic save branch spares a zombie and hurts a bandit captain; the temporary hit point branch gives nothing to
// the bandit captain and pads the zombie (its healing rolled from the card, since the connector's use rolls no healing).
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const caster = await h.caster();
  const cast = await h.cast({ undead: UNDEAD, humanoid: HUMANOID }, { near: "Cible", disposition: -1 });
  const { undead, humanoid } = cast ?? {};
  if (!caster || !undead || !humanoid) { h.expect(false, "the creatures could not be placed"); return; }
  const itemId = await h.give(caster, ITEM, { spell: true });
  for (const t of [undead, humanoid]) await h.setHp(t, 100);

  // Temporary hit points, read and set on the game master's page (put back at the end of the run).
  const tempOf = async (t) => Number(await h.script(`return ${h.actorOf(t)}?.system?.attributes?.hp?.temp ?? 0;`)) || 0;
  const setTemp = (t, n) => h.script(`await ${h.actorOf(t)}?.update({ "system.attributes.hp.temp": ${Number(n) || 0} }); return true;`);
  for (const t of [undead, humanoid]) {
    const was = await tempOf(t);
    ctx.restore(() => setTemp(t, was).catch(() => {}));
    await setTemp(t, 0);
  }
  await h.pause(1000);

  const once = async (activityId, token) => {
    const done = await h.use({ caster, itemId, activityId, targets: [token], consume: false });
    await h.pause(2500);
    return done;
  };

  // The heal activity on a target it reaches: the connector's use cuts dnd5e's follow-up rolls (subsequentActions: false), so
  // the engine's resolution waits at awaitingRolls for a healing roll nobody makes. The card's healing is rolled here, the way
  // the core's sweep and its Power Word Fortify scenario do it (test function rollCard), then the resolution is awaited.
  const healOnce = async (activityId, token) => {
    const used = await ctx.use({ tokenId: caster.id, itemId, activityId, targetTokenIds: [token.id], consume: false });
    if (used?.used === false || !used?.usageMessageId) {
      throw new Error(`the use of activity ${activityId} was refused (${used?.reason ?? used?.error ?? "no usage message"})`);
    }
    let first = null;
    for (let k = 0; k < 8 && !first; k++) { first = await ctx.resolution(used.usageMessageId); if (!first) await h.pause(500); }
    const waiting = /^awaiting(Rolls|Damage|Healing)$/.test(first?.step ?? "");
    if (waiting) await ctx.engine("rollCard", { messageId: used.usageMessageId }).catch(() => null);
    const resolution = await ctx.settle(used.usageMessageId, { timeoutMs: 45000 });
    await h.pause(2500);
    const of = (t) => (resolution?.targets ?? []).find((x) => isTarget(x, t)) ?? null;
    return { used, resolution, of, rolledByCard: waiting };
  };

  // The necrotic save branch on the zombie: no save, no damage.
  {
    const done = await once(LIVING, undead);
    const r = done.of(undead);
    const hp = await h.hp(undead);
    h.log(`zombie, save branch: unaffected ${JSON.stringify(r?.unaffected ?? null)}, save ${JSON.stringify(r?.save?.total ?? null)}, hp ${hp}`);
    h.expect(!!r?.unaffected && (r?.save?.total ?? null) === null && hp === 100,
      "check 1: the save branch leaves the undead target alone (no save, no damage)");
  }

  // The same branch on the bandit captain: an ordinary save, and necrotic damage whatever its outcome.
  {
    const done = await once(LIVING, humanoid);
    const r = done.of(humanoid);
    await h.until(async () => (await h.hp(humanoid)) < 100, 10);
    const hp = await h.hp(humanoid);
    h.log(`bandit captain, save branch: outcome ${done.outcome(humanoid) ?? "none"}, hp ${hp}`);
    h.expect(!r?.unaffected && !!done.outcome(humanoid) && hp < 100,
      "check 2: the save branch still makes a living target save and hurts it");
  }

  // The temporary hit point branch on the bandit captain: nothing (every target excluded, the resolution ends at once).
  {
    const done = await healOnce(UNDEAD_BRANCH, humanoid);
    const r = done.of(humanoid);
    const temp = await tempOf(humanoid);
    h.log(`bandit captain, undead branch: step ${done.resolution?.step ?? "none"}, unaffected ${JSON.stringify(r?.unaffected ?? null)}, temp ${temp}`);
    h.expect(!!r?.unaffected && temp === 0, "check 3: the undead branch gives a living target no temporary hit points");
  }

  // The same branch on the zombie: it is reached, its healing rolled from the card, and it is padded.
  {
    const done = await healOnce(UNDEAD_BRANCH, undead);
    const r = done.of(undead);
    await h.until(async () => (await tempOf(undead)) > 0, 10);
    const temp = await tempOf(undead);
    h.log(`zombie, undead branch: step ${done.resolution?.step ?? "none"}, rolled from the card ${done.rolledByCard}, `
      + `unaffected ${JSON.stringify(r?.unaffected ?? null)}, temp ${temp}`);
    h.expect(!!r && !r.unaffected && temp > 0, "check 4: the undead branch still gives the undead target temporary hit points");
  }
});
