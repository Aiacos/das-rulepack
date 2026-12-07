// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./xge-feature-warlock-hexblade-6-accursed-specter.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.world.ddb-base-world-ddb-classes.Item.t3CNt06hRQ9JC33y";
const SUMMON = "summonAccSpclass";
const SPECTER_ID = "mmSpecter0000000";

// covers: in a running combat the bound specter gets a combatant with its own rolled initiative, and the warlock's long rest
// sends it off the scene.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const warlock = await h.caster();
  if (!warlock) { h.expect(false, "the caster could not be found"); return; }
  const foe = await h.target("mmBanditCaptain0");
  if (!foe) return;
  const itemId = await h.give(warlock, ITEM);
  await h.pause(800);
  const grid = await ctx.gridSize();
  const p = await ctx.position(warlock);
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
  // The long rest refills the warlock's hit points: they are put back afterwards.
  const hp0 = await h.hp(warlock);
  ctx.restore(() => ctx.setHp(warlock, hp0));

  // The specter: the Monster Manual 2025 one when the world has it, else the SRD 2024 one by name. A profile naming a
  // creature the world cannot resolve is pointed at it on the lent copy of the feature only.
  const specter = await h.script(`const mm = game.packs.get("dnd-monster-manual.actors");
    if (mm?.index?.has(${JSON.stringify(SPECTER_ID)})) return "Compendium.dnd-monster-manual.actors.Actor." + ${JSON.stringify(SPECTER_ID)};
    const srd = game.packs.get("dnd5e.actors24");
    const e = srd ? (await srd.getIndex()).find((x) => x.name === "Specter") : null;
    return e ? (e.uuid ?? "Compendium.dnd5e.actors24.Actor." + e._id) : null;`);
  if (!specter) { h.expect(false, "no specter on the server: nothing could be checked"); return; }
  const profile = await h.script(`const item = ${h.actorOf(warlock)}?.items.get(${JSON.stringify(itemId)});
    const a = item?.system.activities.get(${JSON.stringify(SUMMON)});
    if (!a) return { found: false };
    const mode = a.summon?.mode ?? "";
    const first = a.profiles?.[0] ?? null;
    let resolved = mode === "cr";
    if (!resolved && first?.uuid) resolved = !!(await fromUuid(first.uuid).catch(() => null));
    if (!resolved) {
      const profiles = item.toObject().system.activities[${JSON.stringify(SUMMON)}].profiles ?? [];
      if (profiles.length) profiles[0].uuid = ${JSON.stringify(specter)};
      else profiles.push({ _id: foundry.utils.randomID(), count: "1", name: "", uuid: ${JSON.stringify(specter)} });
      await item.update({ ${JSON.stringify(`system.activities.${SUMMON}.profiles`)}: profiles });
    }
    return { found: true, mode, uuid: first?.uuid ?? null, patched: !resolved };`);
  h.log(`summon profile: ${JSON.stringify(profile)}`);
  if (!profile?.found) { h.expect(false, "the feature's summon activity could not be found"); return; }

  // A combat with fixed initiatives: the warlock at 20, the foe at 10.
  if (!(await h.combat(warlock, foe))) return;
  await h.pause(800);

  // The specter is raised two squares below the warlock (the row to the east holds the arena's own tokens).
  const s = await ctx.engine("summonAt", { tokenId: warlock.id, itemId, activityId: SUMMON, actorUuid: specter,
    x: p.x, y: p.y + 2 * grid });
  const spirit = s.tokens?.[0];
  if (spirit) summoned.push(spirit.id);
  await h.pause(2500);
  h.expect(!!spirit && (await live()).includes(spirit.id), "check 1: the specter is on the scene");
  if (!spirit) return;

  // Without the rule the engine leaves a summoned creature out of the combat; with it, the specter rolls its own initiative.
  const seat = async () => h.script(`const c = game.combat?.combatants.find((x) => x.tokenId === ${JSON.stringify(spirit.id)});
    return c ? { initiative: c.initiative } : null;`);
  let joined = null;
  await h.until(async () => { joined = await seat(); return Number.isFinite(joined?.initiative); }, 12);
  h.log(`specter combatant: ${JSON.stringify(joined)}`);
  h.expect(Number.isFinite(joined?.initiative), "check 2: the specter is in the running combat with an initiative of its own");

  // The warlock finishes a long rest (the engine's own test call: no window, the system's rest hook fires as for a player).
  const rest = await ctx.engine("longRest", { tokenId: warlock.id });
  h.log(`long rest: ${JSON.stringify(rest)}`);
  const gone = await h.until(async () => !(await live()).includes(spirit.id), 16);
  h.expect(rest?.done === true && gone, "check 3: the warlock's long rest sends the specter off the scene");
});
