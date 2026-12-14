// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./wow-spell-upheaval.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.dnd-world-warcraft.spells.Item.wowsplUpheaval00";
const CAST = "5AGOMBNKfYf0moKp";
const FOE = "mmBanditCaptain0";
const MODULE_ID = "dnd5e-combat";

// covers: cast in combat on a foe 20 feet away, the instantaneous area goes and a difficult-terrain region is left in its
// place; it is still there on the foe's turn and at the caster's next turn, and it goes when that turn of the caster ends.
// Without the rule no such region is left (check 1 fails).
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const caster = await h.caster();
  const foe = await h.target(FOE);
  if (!caster || !foe) { h.expect(false, "the creatures could not be placed"); return; }
  const itemId = await h.give(caster, ITEM, { spell: true });
  await h.setHp(foe, 100);
  await h.pause(1000);

  // The regions the engine marks as lingering terrain (the connector's list holds no flags: each region is read again).
  const lingering = async () => {
    const out = [];
    for (const r of (await ctx.call("list-scene-objects", { type: "Region" })).objects?.Region ?? []) {
      const { data } = await ctx.call("get-scene-object", { type: "Region", objectId: r.id });
      if (data?.flags?.[MODULE_ID]?.lingering) out.push({ ...data, id: r.id });
    }
    return out;
  };
  ctx.restore(async () => {
    for (const r of await lingering().catch(() => [])) {
      await ctx.call("delete-scene-object", { type: "Region", objectId: r.id }).catch(() => {});
    }
  });
  for (const r of await lingering()) await ctx.call("delete-scene-object", { type: "Region", objectId: r.id }).catch(() => {});

  // Informational: the area type the item's data gives the activity (empty: the rule's supplied circle is the one used).
  const own = await h.script(`return ${h.actorOf(caster)}.items.get(${JSON.stringify(itemId)})`
    + `?.system.activities.get(${JSON.stringify(CAST)})?.target?.template?.type ?? null;`);
  h.log(`area type in the item's data: ${own || "none"}`);

  if (!(await h.combat(caster, foe))) return;
  const current = await h.script("return game.combat?.combatant?.tokenId ?? null;");
  if (current !== caster.id && !(await h.casterTurn(caster))) { h.expect(false, "the caster's turn never came"); return; }

  // The circle (two squares of radius) is laid on the foe only; the caster, four squares off, stays outside.
  const box = await ctx.box(foe);
  const grid = await ctx.gridSize();
  const used = await ctx.use({ tokenId: caster.id, itemId, activityId: CAST, targetTokenIds: [],
    usageConfig: { create: { measuredTemplate: false } },
    area: { shape: "circle", x: box.x + box.width / 2, y: box.y + box.height / 2, radius: 2 * grid } });
  if (used?.used === false || !used?.usageMessageId) {
    throw new Error(`the use of activity ${CAST} was refused (${used?.reason ?? used?.error ?? "no usage message"})`);
  }
  if (used.regionId) ctx.restore(() => ctx.call("delete-scene-object", { type: "Region", objectId: used.regionId }).catch(() => {}));
  await ctx.settle(used.usageMessageId).catch(() => null);
  let left = [];
  await h.until(async () => (left = await lingering()).length > 0, 16);
  h.log(`lingering regions after the cast: ${left.length}`);
  h.expect(left.length === 1, "check 1: one lingering region is left where the area was");
  h.expect(JSON.stringify(left[0] ?? {}).includes("dnd5e.difficultTerrain"), "check 2: that region carries dnd5e's difficult terrain");
  if (left.length !== 1) return;

  await h.nextTurn();   // the caster's turn of the cast ends: the foe's turn
  await h.pause(2000);
  h.expect((await lingering()).length === 1, "check 3: on the foe's turn the terrain is still there");
  await h.nextTurn();   // the caster's next turn starts
  await h.pause(2000);
  h.expect((await lingering()).length === 1, "check 4: at the start of the caster's next turn it is still there");
  await h.nextTurn();   // that turn ends
  let gone = false;
  await h.until(async () => (gone = (await lingering()).length === 0), 12);
  h.expect(gone, "check 5: when the caster's next turn ends the terrain is removed");
});
