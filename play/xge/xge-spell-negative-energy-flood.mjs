// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./xge-spell-negative-energy-flood.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.world.ddb-base-world-ddb-spells.Item.ddbNegatEneFlo14";
const LIVING = "saveNegaEnerFloo";
const UNDEAD_BRANCH = "addUndeadTarget1";
// One undead and one humanoid, the two sides of the rule.
const UNDEAD = "mmZombie00000000";
const HUMANOID = "mmBanditCaptain0";

// covers: the necrotic save branch spares a zombie and hurts a bandit captain; the temporary hit point branch gives nothing to
// the bandit captain and pads the zombie.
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

  // The temporary hit point branch on the bandit captain: nothing.
  {
    const done = await once(UNDEAD_BRANCH, humanoid);
    const r = done.of(humanoid);
    const temp = await tempOf(humanoid);
    h.log(`bandit captain, undead branch: unaffected ${JSON.stringify(r?.unaffected ?? null)}, temp ${temp}`);
    h.expect(!!r?.unaffected && temp === 0, "check 3: the undead branch gives a living target no temporary hit points");
  }

  // The same branch on the zombie: it is padded.
  {
    const done = await once(UNDEAD_BRANCH, undead);
    const r = done.of(undead);
    await h.until(async () => (await tempOf(undead)) > 0, 10);
    const temp = await tempOf(undead);
    h.log(`zombie, undead branch: unaffected ${JSON.stringify(r?.unaffected ?? null)}, temp ${temp}`);
    h.expect(!r?.unaffected && temp > 0, "check 4: the undead branch still gives the undead target temporary hit points");
  }
});
