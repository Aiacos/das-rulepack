// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./xge-spell-abi-dalzims-horrid-wilting.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.world.ddb-base-world-ddb-spells.Item.ddbAbiDaHorWil14";
const ACTIVITY = "saveAbiDHorrWilt";
// One creature of each type the rule names (tools/pipeline/scenarios.mjs TARGETS), and a humanoid the rule leaves alone.
const UNDEAD = "mmZombie00000000";
const CONSTRUCT = "mmAnimatedArmor0";
const PLANT = "mmShriekerFungus";
const HUMANOID = "mmBanditCaptain0";

// covers: the cube spares an undead and a construct (no save, no damage), a plant saves at Disadvantage, a humanoid saves
// normally and is hurt.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const caster = await h.caster();
  const cast = await h.cast({ undead: UNDEAD, construct: CONSTRUCT, plant: PLANT, humanoid: HUMANOID },
    { near: "Cible", disposition: -1 });
  const { undead, construct, plant, humanoid } = cast ?? {};
  if (!caster || !undead || !construct || !plant || !humanoid) { h.expect(false, "the creatures could not be placed"); return; }
  const itemId = await h.give(caster, ITEM, { spell: true });
  for (const t of [undead, construct, plant, humanoid]) await h.setHp(t, 100);
  await h.pause(1000);

  // The engine's log lines written since `mark` (the list may have been read empty in between: then all of it).
  const logSince = async (mark) => {
    const all = await ctx.engineLog();
    return all.length >= mark ? all.slice(mark) : all;
  };
  // One cast whose area is laid over one creature only, that creature targeted; the log lines it wrote.
  const castOn = async (token) => {
    const mark = (await ctx.engineLog()).length;
    const done = await h.use({ caster, itemId, activityId: ACTIVITY, targets: [token],
      area: { shape: "rectangle", ...(await ctx.box(token)) } });
    const regionId = done.used?.regionId ?? null;
    if (regionId) ctx.restore(() => ctx.call("delete-scene-object", { type: "Region", objectId: regionId }).catch(() => {}));
    await h.pause(2500);
    return { done, lines: await logSince(mark) };
  };
  const disadvantaged = (lines, type) => lines.filter((l) => l.includes(`(${type}) has Disadvantage on its saving throw`));

  // The undead and the construct: left unaffected, whatever their save would have been.
  for (const [token, type, n] of [[undead, "undead", 1], [construct, "construct", 2]]) {
    const { done } = await castOn(token);
    const r = done.of(token);
    const hp = await h.hp(token);
    h.log(`${type}: unaffected ${JSON.stringify(r?.unaffected ?? null)}, save ${JSON.stringify(r?.save?.total ?? null)}, hp ${hp}`);
    h.expect(!!r?.unaffected && (r?.save?.total ?? null) === null && hp === 100,
      `check ${n}: the ${type} in the cube makes no save and takes no damage`);
  }

  // The plant: rolls its save, with Disadvantage given by the rule.
  {
    const { done, lines } = await castOn(plant);
    const r = done.of(plant);
    const dis = disadvantaged(lines, "plant");
    h.log(`plant: outcome ${done.outcome(plant) ?? "none"}, save ${JSON.stringify(r?.save?.total ?? null)},`
      + ` engine: ${JSON.stringify(dis.map((l) => l.slice(0, 140)))}`);
    h.expect(!r?.unaffected && !!done.outcome(plant) && dis.length >= 1,
      "check 3: the plant in the cube saves, and with Disadvantage");
  }

  // The humanoid: an ordinary save, and necrotic damage whatever its outcome.
  {
    const { done, lines } = await castOn(humanoid);
    const r = done.of(humanoid);
    await h.until(async () => (await h.hp(humanoid)) < 100, 10);
    const hp = await h.hp(humanoid);
    const dis = disadvantaged(lines, "humanoid");
    h.log(`humanoid: outcome ${done.outcome(humanoid) ?? "none"}, hp ${hp}, disadvantage lines ${dis.length}`);
    h.expect(!r?.unaffected && !!done.outcome(humanoid) && hp < 100 && dis.length === 0,
      "check 4: a humanoid in the cube saves normally and is hurt");
  }
});
