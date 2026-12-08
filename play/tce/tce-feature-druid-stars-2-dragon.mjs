// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./tce-feature-druid-stars-2-dragon.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.dnd-tashas-cauldron.tcoe-character-options.Item.tcoeStarrydragon";
const ACTIVITY = "gsavRAYdj2F2j2Fu";
const EFFECT = "UgnBfC6Iibi7Nvdj";
// A temporary bearer: nothing of the arena's own caster (its class, features, items) plays a part.
const BEARER = "mmBerserker00000";

// covers: before the Dragon activity a forced natural 3 on an Intelligence check stays 3; once its effect is on the bearer, a
// forced 3 counts as 10 on an Intelligence check, a Wisdom (Insight) check and a concentration save, and stays 3 on Strength.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const cast = await h.cast({ bearer: BEARER }, { near: "Cible lointaine", disposition: 1 });
  const bearer = cast?.bearer;
  if (!bearer) { h.expect(false, "the bearer could not be placed"); return; }
  const actor = h.actorOf(bearer);
  const itemId = await h.give(bearer, ITEM);

  // The engine corrects the lent item's effect on its creation (the active game master): wait for its three changes.
  const changesOf = () => h.script(`const e = ${actor}?.items.get(${JSON.stringify(itemId)})?.effects.get(${JSON.stringify(EFFECT)});
    return e ? { name: e.name, keys: (e.system?.changes ?? e.changes ?? []).map((c) => c.key) } : null;`);
  const fixed = await h.until(async () => ((await changesOf())?.keys ?? []).length === 3, 16);
  const item = await changesOf();
  h.log(`item effect: ${JSON.stringify(item)}`);
  h.expect(fixed && !!item?.keys?.includes("system.attributes.concentration.roll.min"),
    "check 1: the item's Dragon's Wisdom effect carries its three d20 floors");

  // One roll, its single d20 forced to a natural 3.
  const check = async (args) => {
    await ctx.engine("rigD20", { face: 3, count: 1 });
    const r = await ctx.engine("rollCheck", { tokenId: bearer.id, ...args });
    h.log(`check ${JSON.stringify(args)}: ${JSON.stringify(r)}`);
    return r?.d20 ?? null;
  };
  const concentration = async () => {
    await ctx.engine("rigD20", { face: 3, count: 1 });
    const d20 = await h.script(`const r = await ${actor}.rollConcentration({ target: 10 }, { configure: false }, { create: false });
      return r?.[0]?.d20?.total ?? null;`);
    h.log(`concentration d20: ${d20}`);
    return d20;
  };

  h.expect((await check({ ability: "int" })) === 3, "check 2: without the effect, a natural 3 on an Intelligence check stays 3");

  // The Dragon activity used without spending anything; its effect read among the effects new on the bearer.
  const placed = await h.fresh(bearer);
  const used = await ctx.use({ tokenId: bearer.id, itemId, activityId: ACTIVITY, targetTokenIds: [], consume: false });
  if (used?.usageMessageId) await ctx.settle(used.usageMessageId).catch(() => null);
  const wisdom = async () => (await placed()).filter((e) => e.name === item?.name);
  const on = await h.until(async () => (await wisdom()).length === 1, 16);
  const floors = await h.script(`const s = ${actor}?.system ?? {};
    return { int: s.abilities?.int?.check?.roll?.min ?? null, wis: s.abilities?.wis?.check?.roll?.min ?? null,
      str: s.abilities?.str?.check?.roll?.min ?? null, con: s.attributes?.concentration?.roll?.min ?? null };`);
  h.log(`floors: ${JSON.stringify(floors)}`);
  h.expect(on && floors?.int === 10 && floors?.wis === 10 && floors?.con === 10 && floors?.str !== 10,
    "check 3: the placed effect gives the bearer floors of 10 on Int and Wis checks and concentration, none on Str");

  h.expect((await check({ ability: "int" })) === 10, "check 4: a natural 3 on an Intelligence check counts as 10");
  h.expect((await check({ skill: "ins" })) === 10, "check 5: a natural 3 on a Wisdom (Insight) check counts as 10");
  h.expect((await concentration()) === 10, "check 6: a natural 3 on a concentration save counts as 10");
  h.expect((await check({ ability: "str" })) === 3, "check 7: a natural 3 on a Strength check stays 3");
});
