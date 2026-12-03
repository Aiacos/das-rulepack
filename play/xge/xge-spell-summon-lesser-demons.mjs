// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./xge-spell-summon-lesser-demons.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.world.ddb-base-world-ddb-spells.Item.ddbSummoLesDem14";
const SUMMON = "summonSummLesDem";
const FOE = "mmBanditCaptain0";
// A lesser demon from the Monster Manual 2025 when the world has it, else from the SRD 2024 of dnd5e.
const DEMON_IDS = ["mmDretch00000000", "mmManes000000000"];

// covers: a demon called in a running combat rolls into the turn order, is hostile and owned by no player, and leaves at 0 HP.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const caster = await h.caster();
  const foe = await h.target(FOE);
  if (!caster || !foe) { h.expect(false, "the creatures could not be placed"); return; }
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

  // The demon the play calls: which one does not matter to the rule. A profile naming a creature the world cannot resolve
  // is pointed at it on the lent copy of the spell only.
  const demon = await h.script(`const ids = ${JSON.stringify(DEMON_IDS)};
    for (const id of ids) {
      const pack = ["dnd-monster-manual.actors", "dnd5e.actors24"].find((p) => game.packs.get(p)?.index?.has(id));
      if (pack) return \`Compendium.\${pack}.Actor.\${id}\`;
    }
    return null;`);
  if (!demon) { h.expect(false, "no lesser demon on the server: nothing could be checked"); return; }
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
    return { found: true, mode, profiles: a.profiles?.length ?? 0, uuid: first?.uuid ?? null, patched: !resolved };`);
  h.log(`summon profile: ${JSON.stringify(profile)}`);
  if (!profile?.found) { h.expect(false, "the spell's summon activity could not be found"); return; }

  // A combat with fixed initiatives (the caster at 20, the foe at 10), started before the call: the demon must join it.
  if (!(await h.combat(caster, foe))) return;
  await h.pause(800);

  // The demon is called two squares below the caster (the row to the east holds the arena's own tokens).
  const s = await ctx.engine("summonAt", { tokenId: caster.id, itemId, activityId: SUMMON, actorUuid: demon,
    x: p.x, y: p.y + 2 * grid });
  const fiend = s.tokens?.[0];
  if (fiend) summoned.push(fiend.id);
  await h.pause(2500);
  h.expect(!!fiend && (await live()).includes(fiend.id), "check 1: the demon is on the scene");
  if (!fiend) return;

  // Rolled initiative may land after the dice settle: asked again for a few seconds.
  const seat = () => h.script(`const c = (game.combat?.combatants ?? []).find((x) => x.tokenId === ${JSON.stringify(fiend.id)});
    return c ? { initiative: c.initiative } : null;`);
  let joined = null;
  await h.until(async () => { joined = await seat(); return Number.isFinite(joined?.initiative); }, 12);
  h.log(`demon in combat: ${JSON.stringify(joined)}`);
  h.expect(Number.isFinite(joined?.initiative), "check 2: the demon joins the running combat with an initiative of its own");

  const state = await ctx.engine("owners", { tokenId: fiend.id });
  h.log(`demon: disposition ${state?.disposition}, players ${(state?.players ?? []).join(", ") || "none"}, gm ${state?.gmOwned}`);
  h.expect(state?.disposition === -1 && !(state?.players ?? []).length,
    "check 3: the demon is hostile and no player owns it");

  await ctx.engine("hurt", { tokenId: fiend.id, amount: 999, type: "force" });
  const gone = await h.until(async () => !(await live()).includes(fiend.id), 12);
  h.expect(gone, "check 4: at 0 hit points the demon vanishes from the scene");
});
