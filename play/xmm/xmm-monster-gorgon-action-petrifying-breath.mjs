// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import(
  "./xmm-monster-gorgon-action-petrifying-breath.json", { with: { type: "json" } })).default;
// The monster is placed from its compendium actor (Compendium.dnd-monster-manual.actors.Actor.mmGorgon00000000); the breath is
// its own embedded item (Compendium.dnd-monster-manual.actors.Actor.mmGorgon00000000.Item.mmPetrifyingBrea).
const CREATURE = "mmGorgon00000000";
const ITEM = "mmPetrifyingBrea";
const ACTIVITY = "reU3RXAk0MdPmKCl";
const OTHER = "mmBanditCaptain0";

// covers: two victims, each in its own use with its d20 forced: one misses the DC by exactly 1 and is only Restrained, the other
// misses it by 3 and is only Petrified. Without the rule both conditions land on every failed save.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const cast = await h.cast({ creature: CREATURE }, { near: "Lanceur", disposition: -1 });
  const gorgon = cast?.creature;
  const others = gorgon ? await h.cast({ near1: OTHER, far3: OTHER }, { near: "Cible", disposition: 1 }) : null;
  const { near1, far3 } = others ?? {};
  if (!gorgon || !near1 || !far3) { h.expect(false, "the creatures could not be placed"); return; }
  await h.pause(1000);

  // The save's DC, read on the gorgon's own item, and a victim's Constitution saving throw modifier (both victims are the same).
  const dc = Number(await h.script(`const a = ${h.actorOf(gorgon)}?.items.get(${JSON.stringify(ITEM)})
    ?.system.activities.get(${JSON.stringify(ACTIVITY)}); return a?.save?.dc?.value ?? null;`));
  const bonus = Number(await h.script(`const s = ${h.actorOf(near1)}?.system.abilities.con.save;
    return typeof s === "number" ? s : (s?.value ?? null);`));
  h.log(`breath: DC ${dc}, victims' Constitution save modifier ${bonus}`);

  // One use of the breath on one victim (the cone laid over its own square), its d20 forced to make it miss the DC by `by`;
  // the margin read on the resolution and the conditions on the effects new on the victim.
  const breathe = async (victim, by) => {
    const face = dc - by - bonus;
    if (!(face >= 2 && face <= 19)) return { outcome: null, margin: null, restrained: null, petrified: null, face };
    const placed = await h.fresh(victim);
    const area = { shape: "rectangle", ...(await ctx.box(victim)) };
    await ctx.engine("rigD20", { face, count: 1 });
    const done = await h.use({ caster: gorgon, itemId: ITEM, activityId: ACTIVITY, targets: [victim], consume: false, area });
    await h.pause(2500);
    const total = done.of(victim)?.save?.total;
    const fresh = await placed();
    const has = (s) => fresh.some((e) => (e.statuses ?? []).includes(s));
    return { outcome: done.outcome(victim), margin: Number.isFinite(total) ? dc - total : null,
      restrained: has("restrained"), petrified: has("petrified"), face };
  };

  const one = await breathe(near1, 1);
  h.log(`missed by 1 (d20 ${one.face}): ${one.outcome}, margin ${one.margin}, Restrained ${one.restrained}, Petrified ${one.petrified}`);
  h.expect(one.outcome === "failedSave" && one.margin === 1 && one.restrained === true && one.petrified === false,
    "check 1: a save missed by exactly 1 leaves the target Restrained and not Petrified");

  const three = await breathe(far3, 3);
  h.log(`missed by 3 (d20 ${three.face}): ${three.outcome}, margin ${three.margin}, Restrained ${three.restrained}, Petrified ${three.petrified}`);
  h.expect(three.outcome === "failedSave" && three.margin === 3 && three.petrified === true && three.restrained === false,
    "check 2: a save missed by 3 leaves the target Petrified instead of Restrained");
});
