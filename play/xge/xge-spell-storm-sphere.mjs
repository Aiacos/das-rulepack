// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./xge-spell-storm-sphere.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.world.ddb-base-world-ddb-spells.Item.ddbStormSphere14";
const CAST = "saveStormSphereI";
const ONGOING = "ddbStormSpZoneS1";
const FOE = "mmBanditCaptain0";
const HP = 100;
// covers: a foe under the zone passes the cast save and takes nothing, the zone is difficult terrain, and ending its turn
// inside replays the ongoing save, again for no damage on a pass. The foe's Strength saves are raised for the run, so every
// save passes: without the rule a pass would still cost it half the damage.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const caster = await h.caster();
  const foe = await h.target(FOE);
  if (!caster || !foe) { h.expect(false, "the creatures could not be placed"); return; }
  const itemId = await h.give(caster, ITEM, { spell: true });
  await h.setHp(foe, HP);

  // Every Strength save of the foe passes: a large bonus, put back after the run.
  const actor = h.actorOf(foe);
  const was = await h.script(`return ${actor}?.system?.abilities?.str?.bonuses?.save ?? "";`);
  ctx.restore(() => h.script(`await ${actor}.update({ "system.abilities.str.bonuses.save": ${JSON.stringify(String(was ?? ""))} });
    return true;`).catch(() => null));
  await h.script(`await ${actor}.update({ "system.abilities.str.bonuses.save": "+40" }); return true;`);
  await h.pause(1000);

  if (!(await h.combat(caster, foe))) return;

  // The zone is laid over the foe only (one square around its centre); no creature is targeted by hand.
  const box = await ctx.box(foe);
  const grid = await ctx.gridSize();
  const used = await ctx.use({ tokenId: caster.id, itemId, activityId: CAST, targetTokenIds: [],
    usageConfig: { create: { measuredTemplate: false } },
    area: { shape: "circle", x: box.x + box.width / 2, y: box.y + box.height / 2, radius: grid } });
  if (used?.used === false || !used?.usageMessageId) {
    throw new Error(`the use of activity ${CAST} was refused (${used?.reason ?? used?.error ?? "no usage message"})`);
  }
  const regionId = used.regionId ?? null;
  if (regionId) ctx.restore(() => ctx.call("delete-scene-object", { type: "Region", objectId: regionId }).catch(() => {}));
  const since = used.usageMessageId;
  const cast = await ctx.settle(since);
  const atCast = (cast?.targets ?? []).find((x) => typeof x?.token === "string" && x.token.endsWith(`.Token.${foe.id}`)) ?? null;
  await h.pause(1500);
  const hpAfterCast = await h.hp(foe);
  h.log(`cast: region ${regionId ?? "none"}, save ${atCast?.save?.total ?? "none"} (${atCast?.save?.success}),`
    + ` damage ${atCast?.damage?.applied ?? "none"}, hit points ${hpAfterCast}`);
  h.expect(!!regionId && atCast?.save?.success === true,
    "check 1: the cast lays the zone and the foe under it, not targeted by hand, passes its saving throw");
  h.expect((atCast?.damage?.applied ?? 0) === 0 && hpAfterCast === HP,
    "check 2: a passed save at the cast deals no damage");
  if (!regionId) return;

  // The zone's ground is difficult terrain.
  let behaviors = [];
  const slowed = await h.until(async () => {
    const region = (await ctx.call("get-scene-object", { type: "Region", objectId: regionId }))?.data ?? null;
    behaviors = (region?.behaviors ?? []).map((b) => ({ type: b.type, disabled: b.disabled === true }));
    return behaviors.some((b) => b.type === "dnd5e.difficultTerrain" && !b.disabled);
  }, 12);
  h.log(`zone behaviors: ${JSON.stringify(behaviors)}`);
  h.expect(slowed, "check 3: the zone carries a difficult terrain behaviour");

  // Turns go on until the foe has ended a turn inside the zone and the zone has played again against it.
  const tickOf = (m) => m?.flags?.["dnd5e-combat"]?.areaTick ?? m?.flags?.areaTick ?? null;
  let replayed = null;
  for (let i = 0; i < 4 && !replayed; i++) {
    if (!(await h.nextTurn())) break;
    await h.pause(2500);
    replayed = (await ctx.messagesSince(since)).find((m) => m.type === "usage" && tickOf(m)?.event === "turnEnd"
      && String(tickOf(m)?.token ?? "").endsWith(`.Token.${foe.id}`)) ?? null;
  }
  const activity = replayed
    ? await h.script(`return game.messages.get(${JSON.stringify(replayed.id)})?.getAssociatedActivity?.()?.id ?? null;`)
    : null;
  h.log(`replay: ${replayed ? `${replayed.id}, activity ${activity}` : "none"} (activity ${ONGOING} expected)`);
  h.expect(!!replayed && activity === ONGOING, "check 4: the foe ending its turn in the zone rolls the ongoing save activity");
  if (!replayed) return;

  const r = await ctx.settle(replayed.id);
  const again = (r?.targets ?? []).find((x) => typeof x?.token === "string" && x.token.endsWith(`.Token.${foe.id}`)) ?? null;
  await h.pause(1500);
  const hpAfterReplay = await h.hp(foe);
  h.log(`replay resolution: save ${again?.save?.total ?? "none"} (${again?.save?.success}),`
    + ` damage ${again?.damage?.applied ?? "none"}, hit points ${hpAfterReplay}`);
  h.expect(again?.save?.success === true && (again?.damage?.applied ?? 0) === 0 && hpAfterReplay === HP,
    "check 5: the foe passes the replayed save and takes no damage");
});
