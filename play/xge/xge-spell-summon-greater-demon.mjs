// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./xge-spell-summon-greater-demon.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.world.ddb-base-world-ddb-spells.Item.ddbSummoGreDem14";
const SUMMON = "summonSummGreDem";
// Demons of the allowed challenge band, tried in order, from the Monster Manual 2025 when the world has it, else the SRD 2024.
const DEMON_IDS = ["mmBarlgura000000", "mmShadowDemon000", "mmQuasit00000000"];

// covers: in a running combat the demon gets a combatant with its own rolled initiative, and it leaves the scene at 0 HP.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const caster = await h.caster();
  if (!caster) { h.expect(false, "the caster could not be found"); return; }
  const foe = await h.target("mmBanditCaptain0");
  if (!foe) return;
  const itemId = await h.give(caster, ITEM, { spell: true });
  await h.pause(800);
  const grid = await ctx.gridSize();
  const p = await ctx.position(caster);
  const summoned = [];
  const live = async () => (await ctx.call("list-scene-objects", { type: "Token" })).objects.Token.map((t) => t.id);
  // The summon imports its creature into the world. Afterwards: the tokens this run summoned go first, then the creatures
  // it imported (a restore of its own would run before the tokens are gone).
  const actorsBefore = await h.script("return game.actors.map((a) => a.id);");
  ctx.restore(async () => {
    const now = await live();
    for (const id of summoned) {
      if (now.includes(id)) await ctx.call("delete-scene-object", { type: "Token", objectId: id }).catch(() => {});
    }
    await h.script(`const before = new Set(${JSON.stringify(actorsBefore)});
      for (const a of game.actors.filter((x) => !before.has(x.id) && !x.getActiveTokens().length)) await a.delete();
      return true;`);
  });

  // The demon the play calls: which one does not matter to the rule. A profile by challenge rating takes it from summonAt's
  // actorUuid; a profile naming a creature the world cannot resolve is pointed at it on the lent copy of the spell only.
  const demon = await h.script(`const ids = ${JSON.stringify(DEMON_IDS)};
    for (const id of ids) {
      const pack = ["dnd-monster-manual.actors", "dnd5e.actors24"].find((p) => game.packs.get(p)?.index?.has(id));
      if (pack) return \`Compendium.\${pack}.Actor.\${id}\`;
    }
    return null;`);
  if (!demon) { h.expect(false, "no demon of the allowed band on the server: nothing could be checked"); return; }
  const profile = await h.script(`const item = ${h.actorOf(caster)}?.items.get(${JSON.stringify(itemId)});
    const a = item?.system.activities.get(${JSON.stringify(SUMMON)});
    if (!a) return { found: false };
    const mode = a.summon?.mode ?? "";
    const first = a.profiles?.[0] ?? null;
    let resolved = mode === "cr";
    if (!resolved && first?.uuid) resolved = !!(await fromUuid(first.uuid).catch(() => null));
    if (!resolved) {
      const profiles = item.toObject().system.activities[${JSON.stringify(SUMMON)}].profiles ?? [];
      if (profiles.length) profiles[0].uuid = ${JSON.stringify(demon)};
      else profiles.push({ _id: foundry.utils.randomID(), count: "1", name: "", uuid: ${JSON.stringify(demon)} });
      await item.update({ ${JSON.stringify(`system.activities.${SUMMON}.profiles`)}: profiles });
    }
    return { found: true, mode, uuid: first?.uuid ?? null, patched: !resolved };`);
  h.log(`summon profile: ${JSON.stringify(profile)}`);
  if (!profile?.found) { h.expect(false, "the spell's summon activity could not be found"); return; }

  // A combat with fixed initiatives: the caster at 20, the foe at 10.
  if (!(await h.combat(caster, foe))) return;
  await h.pause(800);

  // The demon is summoned two squares below the caster (the row to the east holds the arena's own tokens).
  const s = await ctx.engine("summonAt", { tokenId: caster.id, itemId, activityId: SUMMON, actorUuid: demon,
    x: p.x, y: p.y + 2 * grid });
  const fiend = s.tokens?.[0];
  if (fiend) summoned.push(fiend.id);
  await h.pause(2500);
  h.expect(!!fiend && (await live()).includes(fiend.id), "check 1: the demon is on the scene");
  if (!fiend) return;

  // Without the rule the engine leaves a summoned creature out of the combat; with it, the demon rolls its own initiative.
  const seat = async () => h.script(`const c = game.combat?.combatants.find((x) => x.tokenId === ${JSON.stringify(fiend.id)});
    return c ? { initiative: c.initiative } : null;`);
  let joined = null;
  await h.until(async () => { joined = await seat(); return Number.isFinite(joined?.initiative); }, 12);
  h.log(`demon combatant: ${JSON.stringify(joined)}`);
  h.expect(Number.isFinite(joined?.initiative), "check 2: the demon is in the running combat with an initiative of its own");

  await ctx.engine("hurt", { tokenId: fiend.id, amount: 999, type: "force" });
  const gone = await h.until(async () => !(await live()).includes(fiend.id), 12);
  h.expect(gone, "check 3: at 0 hit points the demon vanishes from the scene");
});
