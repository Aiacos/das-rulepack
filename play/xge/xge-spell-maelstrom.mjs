// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./xge-spell-maelstrom.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.world.ddb-base-world-ddb-spells.Item.ddbMaelstrom14II";
const CAST = "utilityMaelstrom";
const ONGOING = "addOngoinSave1II";
const FOE = "mmBanditCaptain0";

// covers: the whirl laid on a foe slows movement, lasts, makes the foe save again with the ongoing activity when its turn
// starts inside, and a saved roll of that activity costs it nothing.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const caster = await h.caster();
  const foe = await h.target(FOE);
  if (!caster || !foe) { h.expect(false, "the creatures could not be placed"); return; }
  const itemId = await h.give(caster, ITEM, { spell: true });
  await h.setHp(foe, 100);
  if (!(await h.combat(caster, foe))) return;

  // The zone is laid over the foe only (one square around its centre), on the caster's turn; nobody is targeted by hand.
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
  if (!regionId) { h.expect(false, "check 1: the whirl zone could not be laid"); return; }

  const regionData = async () => (await ctx.call("get-scene-object", { type: "Region", objectId: regionId }))?.data ?? null;
  let behaviors = [];
  await h.until(async () => (behaviors = ((await regionData())?.behaviors ?? []).map((b) => b.type))
    .includes("dnd5e.difficultTerrain"), 12);
  h.log(`zone behaviors: ${behaviors.join(", ") || "none"}`);
  h.expect(behaviors.includes("dnd5e.difficultTerrain"), "check 1: the whirl zone is difficult terrain");

  // The foe's turn starts inside the zone: the zone, still there, replays the ongoing save against it.
  const tickOf = (m) => m?.flags?.["dnd5e-combat"]?.areaTick ?? m?.flags?.areaTick ?? null;
  let replayed = null;
  if (await h.nextTurn()) {
    for (let k = 0; k < 16 && !replayed; k++) {
      await h.pause(500);
      replayed = (await ctx.messagesSince(since)).find((m) => m.type === "usage" && tickOf(m)?.event === "turnStart"
        && String(tickOf(m)?.token ?? "").endsWith(`.Token.${foe.id}`)) ?? null;
    }
  }
  const still = !!(await regionData());
  const activity = replayed
    ? await h.script(`return game.messages.get(${JSON.stringify(replayed.id)})?.getAssociatedActivity?.()?.id ?? null;`)
    : null;
  const r = replayed ? await ctx.settle(replayed.id) : null;
  const again = (r?.targets ?? []).find((x) => String(x?.token ?? "").endsWith(`.Token.${foe.id}`)) ?? null;
  h.log(`turn start: zone ${still ? "kept" : "gone"}, replay ${replayed?.id ?? "none"}, activity ${activity}, `
    + `save ${again?.save?.total ?? "none"}, damage ${again?.damage?.applied ?? "none"}`);
  h.expect(still && activity === ONGOING && Number.isFinite(again?.save?.total),
    "check 2: the zone lasts and the foe starting its turn inside rolls the ongoing save again");

  // A saved roll of the ongoing save: the rule leaves the foe unharmed (the item's own data would halve the damage).
  const use = { caster, itemId, activityId: ONGOING, targets: [foe], consume: false };
  const saved = await h.useUntil("savedSave", use, foe);
  if (!saved) return;
  const applied = saved.of(foe)?.damage?.applied ?? 0;
  const left = await h.hp(foe);
  h.log(`saved: damage applied ${applied}, hit points ${JSON.stringify(left)}`);
  const hpNow = typeof left === "number" ? left : Number(left?.value);
  h.expect(applied === 0 && hpNow === 100, "check 3: a success against the ongoing save deals no damage");
});
