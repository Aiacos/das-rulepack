// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./xge-spell-dust-devil.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.world.ddb-base-world-ddb-spells.Item.ddbDustDevil14II";
const CAST = "utilityDustDevil";
const ONGOING = "addOngoinSave1II";
const FOE = "mmBanditCaptain0";

// covers: the cast lays a lasting 15-foot square whose replay is the ongoing save; a foe on its edge (next to the centre cell)
// that ends its turn there saves with that activity; once moved out of the square, ending its turn brings no replay.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const caster = await h.caster();
  const foe = await h.target(FOE);
  if (!caster || !foe) { h.expect(false, "the creatures could not be placed"); return; }
  const itemId = await h.give(caster, ITEM, { spell: true });
  await h.setHp(foe, 100);
  await h.pause(1000);

  // The square (three cells a side) extends away from the caster, so the foe stands in its edge cell nearest the caster: the
  // whirlwind's own cell (the centre) is next to the foe, not on it, and the caster stays outside.
  const home = await ctx.position(foe);
  const from = await ctx.position(caster);
  const grid = await ctx.gridSize();
  const dir = (home.x >= from.x) ? 1 : -1;
  const box = await ctx.box(foe);
  const x0 = dir > 0 ? box.x : box.x - 2 * grid;
  ctx.restore(async () => {
    await ctx.call("move-token", { tokenId: foe.id, x: home.x, y: home.y, elevation: home.elevation ?? 0 }).catch(() => {});
  });
  // The cast is a utility activity: it rolls nothing and only lays the square, so the engine opens no resolution for it
  // (engine-areas: a zone whose moments are all later than the pose returns before any opening). The use is therefore
  // NOT settled (h.use would wait 30 s for a resolution that never exists); the lasting-zone flag is polled instead.
  const used = await ctx.use({ tokenId: caster.id, itemId, activityId: CAST, targetTokenIds: [],
    usageConfig: { create: { measuredTemplate: false } },
    area: { shape: "rectangle", x: x0, y: box.y - grid, width: 3 * grid, height: 3 * grid } });
  if (used?.used === false || !used?.usageMessageId) {
    throw new Error(`the use of activity ${CAST} was refused (${used?.reason ?? used?.error ?? "no usage message"})`);
  }
  const regionId = used.regionId ?? null;
  if (regionId) ctx.restore(() => ctx.call("delete-scene-object", { type: "Region", objectId: regionId }).catch(() => {}));
  const since = used.usageMessageId;

  // The engine keeps the square as a lasting zone that replays the ongoing save (its area state on the region).
  const AREA = `return canvas.scene.regions.get(${JSON.stringify(regionId)})?.getFlag("dnd5e-combat", "area") ?? null;`;
  let area = null;
  if (regionId) await h.until(async () => !!(area = await h.script(AREA))?.usage, 12);
  h.log(`cast: region ${regionId ?? "none"}, area state ${area ? `usage ${area.usage}, activity ${area.activity}` : "none"}`);
  h.expect(!!regionId && area?.activity === ONGOING, "check 1: the cast lays a lasting square that replays the ongoing save");
  if (!regionId) return;

  const seen = new Set();
  const tickOf = (m) => m.flags?.["dnd5e-combat"]?.areaTick ?? m.flags?.areaTick ?? null;
  const replayFor = async (event) => {
    for (let k = 0; k < 16; k++) {
      await h.pause(500);
      const found = (await ctx.messagesSince(since)).find((m) => m.type === "usage" && !seen.has(m.id)
        && tickOf(m)?.event === event && String(tickOf(m)?.token ?? "").endsWith(`.Token.${foe.id}`));
      if (found) { seen.add(found.id); return found; }
    }
    return null;
  };
  const activityOf = (id) => h.script(`return game.messages.get(${JSON.stringify(id)})?.getAssociatedActivity?.()?.id ?? null;`);

  // The foe ends its turn beside the whirlwind.
  if (!(await h.combat(caster, foe))) return;
  await h.nextTurn();
  await h.nextTurn();
  const atEnd = await replayFor("turnEnd");
  h.log(`turn end: ${atEnd ? `replay ${atEnd.id}` : "no replay"}`);
  h.expect(!!atEnd, "check 2: the foe ending its turn next to the whirlwind is made to save");
  if (!atEnd) return;
  const endActivity = await activityOf(atEnd.id);
  const endRes = await ctx.settle(atEnd.id);
  const endFoe = (endRes?.targets ?? []).find((t) => String(t.token ?? "").endsWith(`.Token.${foe.id}`)) ?? null;
  h.log(`turn end replay: activity ${endActivity}, save ${endFoe?.save?.total ?? "none"}, damage ${endFoe?.damage?.applied ?? "none"}`);
  h.expect(endActivity === ONGOING && Number.isFinite(endFoe?.save?.total),
    "check 3: that replay is the item's ongoing save activity, rolled by the foe");

  // On the caster's turn the foe is put four cells away from the square, then ends its own turn out there.
  await ctx.call("move-token", { tokenId: foe.id, x: home.x + dir * 4 * grid, y: home.y, elevation: home.elevation ?? 0 });
  await h.pause(1200);
  await h.nextTurn();
  await h.nextTurn();
  const outside = await replayFor("turnEnd");
  h.log(`turn end outside: ${outside ? `replay ${outside.id}` : "no replay"}`);
  h.expect(!outside, "check 4: ending a turn outside the square brings no save");
});
