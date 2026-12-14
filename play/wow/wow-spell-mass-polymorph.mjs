// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./wow-spell-mass-polymorph.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.dnd-world-warcraft.spells.Item.wowsplMassPolymo";
// The spell's Wisdom save activity.
const CAST = "KOOCru0op5N1dVaw";
// Two creatures of types the rule spares (Undead, Construct), two it does not (Humanoid, Beast).
const UNDEAD = "mmZombie00000000";
const CONSTRUCT = "mmAnimatedArmor0";
const HUMANOID = "mmBanditCaptain0";
const BEAST = "mmWolf0000000000";

// covers: one cast at four foes: the Undead and the Construct succeed with no roll, the Humanoid and the Beast roll their save.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const caster = await h.caster();
  const foes = await h.cast({ undead: UNDEAD, construct: CONSTRUCT, humanoid: HUMANOID, beast: BEAST },
    { near: "Cible", disposition: -1 });
  const { undead, construct, humanoid, beast } = foes ?? {};
  if (!caster || !undead || !construct || !humanoid || !beast) { h.expect(false, "the creatures could not be placed"); return; }
  const itemId = await h.give(caster, ITEM, { spell: true });
  // The two creatures that roll are made to succeed for the run (+40 to Wisdom saves): nobody is transformed, and the
  // check reads only whether a save was rolled. Put back at the end.
  for (const token of [humanoid, beast]) {
    const was = await h.script(`return ${h.actorOf(token)}?._source?.system?.abilities?.wis?.bonuses?.save ?? "";`);
    ctx.restore(() => h.script(`await ${h.actorOf(token)}?.update({ "system.abilities.wis.bonuses.save": ${JSON.stringify(was ?? "")} });`
      + " return true;").catch(() => {}));
    await h.script(`await ${h.actorOf(token)}.update({ "system.abilities.wis.bonuses.save": "+40" }); return true;`);
  }
  await h.pause(1000);

  // The save activity takes the spell's own target (override false): a 30-foot radius from the caster. The engine reads such a use as
  // an area and waits for its template before it opens any resolution (wt-main runtime/engine/engine-messages.mjs, onUsageMessage:
  // "area of effect: waiting for the template to be placed"), so the first version, which named targets and laid no area, timed out
  // with no resolution at all. The area is now laid by the runner, a circle over the four foes, the caster left outside.
  const grid = await ctx.gridSize();
  const centre = (b) => ({ x: b.x + b.width / 2, y: b.y + b.height / 2 });
  const spots = [];
  for (const t of [undead, construct, humanoid, beast]) spots.push(centre(await ctx.box(t)));
  const mid = { x: spots.reduce((s, p) => s + p.x, 0) / spots.length, y: spots.reduce((s, p) => s + p.y, 0) / spots.length };
  const radius = Math.max(...spots.map((p) => Math.hypot(p.x - mid.x, p.y - mid.y))) + grid / 2;
  const own = centre(await ctx.box(caster));
  h.log(`area: radius ${Math.round(radius)} px, caster ${Math.round(Math.hypot(own.x - mid.x, own.y - mid.y))} px from its centre`);
  const used = await ctx.use({ tokenId: caster.id, itemId, activityId: CAST, targetTokenIds: [],
    usageConfig: { create: { measuredTemplate: false } }, area: { shape: "circle", ...mid, radius } });
  if (used?.used === false || !used?.usageMessageId) {
    throw new Error(`the use of activity ${CAST} was refused (${used?.reason ?? used?.error ?? "no usage message"})`);
  }
  if (used.regionId) ctx.restore(() => ctx.call("delete-scene-object", { type: "Region", objectId: used.regionId }).catch(() => {}));
  const resolution = await ctx.settle(used.usageMessageId);
  const of = (token) => (resolution?.targets ?? []).find((x) => typeof x?.token === "string" && x.token.endsWith(`.Token.${token.id}`)) ?? null;
  const outcomeOf = (t) => (typeof t?.save?.success === "boolean" ? (t.save.success ? "savedSave" : "failedSave") : null);
  const view = (token) => {
    const t = of(token);
    return { outcome: outcomeOf(t), total: t?.save?.total ?? null, auto: t?.save?.auto ?? t?.autoSucceed ?? null };
  };
  const seen = { undead: view(undead), construct: view(construct), humanoid: view(humanoid), beast: view(beast) };
  h.log(`saves: ${JSON.stringify(seen)}`);

  h.expect(seen.undead.outcome === "savedSave" && seen.undead.total === null && seen.undead.auto === "type:undead",
    "check 1: the Undead succeeds on the save without a roll");
  h.expect(seen.construct.outcome === "savedSave" && seen.construct.total === null && seen.construct.auto === "type:construct",
    "check 2: the Construct succeeds on the save without a roll");
  h.expect(Number.isFinite(seen.humanoid.total) && !seen.humanoid.auto && Number.isFinite(seen.beast.total) && !seen.beast.auto,
    "check 3: the Humanoid and the Beast roll their Wisdom save");
});
