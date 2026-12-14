// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import(
  "./wow-monster-crimson-proto-whelp-action-sting.json", { with: { type: "json" } })).default;
// The monster is placed from its compendium actor; the sting is its own embedded item (the id at the end of the item uuid
// Compendium.dnd-world-warcraft.actors.Actor.wowCrimsonProtow.Item.mmSting000000000), used on the placed actor.
const CREATURE = ["Compendium.dnd-world-warcraft.actors.Actor.wowCrimsonProtow", "wowCrimsonProtow"];
const ITEM = "mmSting000000000";
const ACTIVITY = "OqZfznbyuzdtMOb5";
const EFFECT = "q8stMoNP0ENULsOn";
const OTHER = "mmBanditCaptain0";

// covers: a failed save leaves the target with the item's effect carrying Poisoned and Unconscious; a creature beside it ends
// it with its action; after a second failed save, one point of damage ends it. Without the rule the effect only poisons, no
// action is offered to end it, and damage leaves it in place.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const cast = await h.cast({ whelp: CREATURE }, { near: "Lanceur", disposition: -1 });
  const whelp = cast?.whelp ?? null;
  const others = whelp ? await h.cast({ victim: OTHER, waker: OTHER }, { near: "Cible", disposition: 1 }) : null;
  const { victim, waker } = others ?? {};
  if (!whelp || !victim || !waker) { h.expect(false, "the creatures could not be placed"); return; }
  await h.pause(1000);

  // The victim stands within 5 feet of the whelp, on a free square touching it, with no wall in between.
  const at = await ctx.position(whelp);
  const spot = await h.script(`const g = canvas.scene.grid.size; const at = { x: ${Number(at.x)}, y: ${Number(at.y)} };
    const me = canvas.scene.tokens.get(${JSON.stringify(whelp.id)}); const mw = Math.max(1, Math.ceil(me.width ?? 1));
    const rest = canvas.scene.tokens.contents.filter((t) => t.id !== ${JSON.stringify(victim.id)});
    const mid = (p, n) => ({ x: p.x + n * g / 2, y: p.y + n * g / 2 });
    for (let dx = -1; dx <= mw; dx++) for (let dy = -1; dy <= mw; dy++) {
      if (dx > -1 && dx < mw && dy > -1 && dy < mw) continue;
      const c = { x: at.x + dx * g, y: at.y + dy * g };
      if (c.x < 0 || c.y < 0 || c.x + g > canvas.dimensions.width || c.y + g > canvas.dimensions.height) continue;
      if (rest.some((o) => o._source.x < c.x + g && c.x < o._source.x + (o.width ?? 1) * g
        && o._source.y < c.y + g && c.y < o._source.y + (o.height ?? 1) * g)) continue;
      if (["move", "sight"].some((type) => CONFIG.Canvas.polygonBackends[type]
        .testCollision(mid(at, mw), mid(c, 1), { type, mode: "any" }))) continue;
      return c;
    }
    return null;`);
  if (!spot) { h.expect(false, "no free square beside the whelp"); return; }
  await ctx.call("move-token", { tokenId: victim.id, x: spot.x, y: spot.y, elevation: at.elevation ?? 0 });
  await h.pause(800);

  const use = { caster: whelp, itemId: ITEM, activityId: ACTIVITY, targets: [victim], consume: false };
  // The item's effect placed by the sting: a copy of the effect EFFECT, read among the effects new on the victim.
  const stung = async (placed) => (await placed()).filter((e) => String(e?.origin ?? "").includes(`Item.${ITEM}`)
    || String(e?._id ?? e?.id ?? "") === EFFECT || String(e?.name ?? "") === "Poisoned");
  const statusesOf = (list) => new Set(list.flatMap((e) => [...(e?.statuses ?? [])]));

  // First failed save: the effect carries Poisoned and, through the rule, Unconscious.
  let placed = await h.fresh(victim);
  if (!(await h.useUntil("failedSave", use, victim))) return;
  await h.pause(1500);
  const first = await stung(placed);
  const s1 = statusesOf(first);
  h.log(`after the first failure: ${first.length} effect(s), statuses ${[...s1].join(", ")}`);
  h.expect(first.length >= 1 && s1.has("poisoned") && s1.has("unconscious") && (await h.hasStatus(victim, "unconscious")),
    "check 1: the failed save leaves the target Poisoned and Unconscious");

  // Another creature may end it with its action: the engine lists the ending, and taking it wakes the target.
  const endings = await ctx.engine("endings", { tokenId: victim.id });
  const offered = (endings?.byOther ?? []).filter((e) => e.by === "other");
  h.log(`endings another creature can bring on the victim: ${offered.map((e) => `${e.name} (${e.item})`).join(", ") || "none"}`);
  h.expect(offered.length >= 1, "check 2: the effect is listed as ended by another creature's action");
  const woken = await ctx.engine("actionEnd", { tokenId: waker.id, targetId: victim.id });
  const up = await h.until(async () => !(await h.hasStatus(victim, "unconscious")), 10);
  h.log(`wake: done ${woken?.done}, awake ${up}`);
  h.expect(woken?.done === true && up, "check 3: a creature that takes its action beside the target wakes it");

  // Second failed save, then one point of damage from elsewhere: the effect ends.
  placed = await h.fresh(victim);
  if (!(await h.useUntil("failedSave", use, victim))) return;
  await h.pause(1500);
  const again = await h.hasStatus(victim, "unconscious");
  h.log(`after the second failure: Unconscious ${again}, ${(await stung(placed)).length} effect(s)`);
  await h.script(`await ${h.actorOf(victim)}.applyDamage([{ value: 1, type: "bludgeoning" }]); return true;`);
  const ended = await h.until(async () => !(await h.hasStatus(victim, "unconscious")), 12);
  h.expect(again && ended, "check 4: after a second failure, damage to the target ends the Unconscious effect");
});
