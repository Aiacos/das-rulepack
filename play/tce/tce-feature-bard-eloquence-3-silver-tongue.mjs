// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./tce-feature-bard-eloquence-3-silver-tongue.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.dnd-tashas-cauldron.tcoe-character-options.Item.tcoeeloSilverTon";
// A temporary bearer: nothing of the arena's own caster (its skills, features) plays a part.
const BEARER = "mmBerserker00000";

// covers: lent the feature, the bearer's Persuasion and Deception checks get a d20 floor of 10 (a forced natural 3 counts
// as 10), while Intimidation keeps the forced 3.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const cast = await h.cast({ bearer: BEARER }, { near: "Cible lointaine", disposition: 1 });
  const bearer = cast?.bearer;
  if (!bearer) { h.expect(false, "the bearer could not be placed"); return; }
  await h.give(bearer, ITEM);
  const floors = () => h.script(`const s = ${h.actorOf(bearer)}?.system.skills ?? {};
    return { per: s.per?.roll?.min ?? null, dec: s.dec?.roll?.min ?? null, itm: s.itm?.roll?.min ?? null };`);
  // The engine corrects the item's effect on its creation (the active game master): wait for the floors.
  const fixed = await h.until(async () => { const f = await floors(); return f?.per === 10 && f?.dec === 10; }, 16);
  const f = await floors();
  h.log(`skill floors: ${JSON.stringify(f)}`);
  h.expect(fixed && f.per === 10 && f.dec === 10 && f.itm !== 10,
    "check 1: Persuasion and Deception carry a d20 floor of 10, Intimidation none");

  // One check per skill, its single d20 forced to a natural 3.
  const rolled = async (skill) => {
    await ctx.engine("rigD20", { face: 3, count: 1 });
    const r = await ctx.engine("rollCheck", { tokenId: bearer.id, skill });
    h.log(`${skill}: ${JSON.stringify(r)}`);
    return r;
  };
  const per = await rolled("per");
  h.expect(per?.d20 === 10, "check 2: a natural 3 on a Persuasion check counts as 10");
  const dec = await rolled("dec");
  h.expect(dec?.d20 === 10, "check 3: a natural 3 on a Deception check counts as 10");
  const itm = await rolled("itm");
  h.expect(itm?.d20 === 3, "check 4: a natural 3 on an Intimidation check stays 3");
});
