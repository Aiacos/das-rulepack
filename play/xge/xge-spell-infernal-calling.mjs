// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./xge-spell-infernal-calling.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.world.ddb-base-world-ddb-spells.Item.ddbInfernCalli14";
const SUMMON = "summonInferCalli";
// A devil of the allowed challenge band, from the Monster Manual 2025 when the world has it, else from the SRD 2024 of dnd5e.
const DEVIL_ID = "mmBeardedDevil00";

// covers: the called devil arrives hostile and owned by no player, and it is gone once it drops to 0 hit points.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const caster = await h.caster();
  if (!caster) { h.expect(false, "the caster could not be found"); return; }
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

  // The devil the play calls: which one does not matter to the rule. A profile by challenge rating takes it from summonAt's
  // actorUuid; a profile naming a creature the world cannot resolve is pointed at it on the lent copy of the spell only.
  const devil = await h.script(`const id = ${JSON.stringify(DEVIL_ID)};
    const pack = ["dnd-monster-manual.actors", "dnd5e.actors24"].find((p) => game.packs.get(p)?.index?.has(id));
    return pack ? \`Compendium.\${pack}.Actor.\${id}\` : null;`);
  if (!devil) { h.expect(false, `no creature ${DEVIL_ID} on the server: nothing could be checked`); return; }
  const profile = await h.script(`const item = ${h.actorOf(caster)}?.items.get(${JSON.stringify(itemId)});
    const a = item?.system.activities.get(${JSON.stringify(SUMMON)});
    if (!a) return { found: false };
    const mode = a.summon?.mode ?? "";
    const first = a.profiles?.[0] ?? null;
    let resolved = mode === "cr";
    if (!resolved && first?.uuid) resolved = !!(await fromUuid(first.uuid).catch(() => null));
    if (!resolved) {
      const profiles = item.toObject().system.activities[${JSON.stringify(SUMMON)}].profiles ?? [];
      if (profiles.length) profiles[0].uuid = ${JSON.stringify(devil)};
      else profiles.push({ _id: foundry.utils.randomID(), count: "1", name: "", uuid: ${JSON.stringify(devil)} });
      await item.update({ ${JSON.stringify(`system.activities.${SUMMON}.profiles`)}: profiles });
    }
    return { found: true, mode, uuid: first?.uuid ?? null, patched: !resolved };`);
  h.log(`summon profile: ${JSON.stringify(profile)}`);
  if (!profile?.found) { h.expect(false, "the spell's summon activity could not be found"); return; }

  // The devil is called two squares below the caster (the row to the east holds the arena's own tokens).
  const s = await ctx.engine("summonAt", { tokenId: caster.id, itemId, activityId: SUMMON, actorUuid: devil,
    x: p.x, y: p.y + 2 * grid });
  const fiend = s.tokens?.[0];
  if (fiend) summoned.push(fiend.id);
  await h.pause(2500);
  h.expect(!!fiend && (await live()).includes(fiend.id), "check 1: the devil is on the scene");
  if (!fiend) return;

  const state = await ctx.engine("owners", { tokenId: fiend.id });
  h.log(`devil: disposition ${state?.disposition}, players ${(state?.players ?? []).join(", ") || "none"}, gm ${state?.gmOwned}`);
  h.expect(state?.disposition === -1 && !(state?.players ?? []).length,
    "check 2: the devil is hostile and no player owns it");

  await ctx.engine("hurt", { tokenId: fiend.id, amount: 999, type: "force" });
  const gone = await h.until(async () => !(await live()).includes(fiend.id), 12);
  h.expect(gone, "check 3: at 0 hit points the devil vanishes from the scene");
});
