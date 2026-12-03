// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./xge-spell-temple-of-the-gods.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.world.ddb-base-world-ddb-spells.Item.ddbTemplOfThGo14";
const ACTIVITY = "saveTemOfTheGodI";
// One creature of a kind the rule opposes, and a humanoid it leaves alone.
const UNDEAD = "mmZombie00000000";
const HUMANOID = "mmBanditCaptain0";

// covers: the cast lays an empty zone that rolls nothing; an undead walking in makes the item's save, a humanoid walking in
// is left unaffected and rolls none.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const caster = await h.caster();
  const cast = await h.cast({ undead: UNDEAD, humanoid: HUMANOID }, { near: "Cible", disposition: -1 });
  const { undead, humanoid } = cast ?? {};
  if (!caster || !undead || !humanoid) { h.expect(false, "the creatures could not be placed"); return; }
  const itemId = await h.give(caster, ITEM, { spell: true });
  for (const t of [undead, humanoid]) await h.setHp(t, 100);
  const grid = await ctx.gridSize();
  const homeU = await ctx.position(undead);
  const homeH = await ctx.position(humanoid);
  let regionId = null;
  ctx.restore(async () => {
    if (regionId) await ctx.call("delete-scene-object", { type: "Region", objectId: regionId }).catch(() => {});
    await h.pause(1000);
    for (const [t, p] of [[undead, homeU], [humanoid, homeH]]) {
      await ctx.call("move-token", { tokenId: t.id, x: p.x, y: p.y, elevation: p.elevation }).catch(() => {});
    }
  });
  await h.pause(1000);
  if (!(await h.combat(caster, undead))) return;

  // The zone: a strip of three squares four squares above the undead, with nobody in it.
  const zone = { x: homeU.x - grid, y: homeU.y - 4 * grid, width: 3 * grid, height: grid };
  const used = await ctx.use({ tokenId: caster.id, itemId, activityId: ACTIVITY, targetTokenIds: [],
    usageConfig: { create: { measuredTemplate: false } }, area: { shape: "rectangle", ...zone } });
  if (used?.used === false || !used?.usageMessageId) {
    throw new Error(`the use of activity ${ACTIVITY} was refused (${used?.reason ?? used?.error ?? "no usage message"})`);
  }
  regionId = used.regionId ?? null;
  const since = used.usageMessageId;
  await h.pause(2000);
  const region = regionId ? (await ctx.call("get-scene-object", { type: "Region", objectId: regionId }))?.data ?? null : null;
  h.log(`cast: region ${regionId ?? "none"}`);
  h.expect(!!region, "check 1: the cast lays the temple zone, which the item's data has no area for");
  if (!region) return;

  // The usage card a creature's entering replays, for that creature.
  const seen = new Set();
  const tickOf = (m) => m?.flags?.["dnd5e-combat"]?.areaTick ?? m?.flags?.areaTick ?? null;
  const enterFor = async (token) => {
    for (let k = 0; k < 16; k++) {
      await h.pause(500);
      const found = (await ctx.messagesSince(since)).find((m) => m.type === "usage" && !seen.has(m.id)
        && tickOf(m)?.event === "enter" && String(tickOf(m)?.token ?? "").endsWith(`.Token.${token.id}`));
      if (found) { seen.add(found.id); return found; }
    }
    return null;
  };
  const activityOf = (id) => h.script(`return game.messages.get(${JSON.stringify(id)})?.getAssociatedActivity?.()?.id ?? null;`);
  const resolvedFor = async (message, token) => ((await ctx.settle(message.id))?.targets ?? [])
    .find((x) => String(x?.token ?? "").endsWith(`.Token.${token.id}`)) ?? null;

  // The undead walks into the zone: it makes the item's save.
  await ctx.call("move-token", { tokenId: undead.id, x: homeU.x, y: zone.y, elevation: homeU.elevation });
  const inU = await enterFor(undead);
  const actU = inU ? await activityOf(inU.id) : null;
  const rU = inU ? await resolvedFor(inU, undead) : null;
  h.log(`undead: replay ${inU?.id ?? "none"}, activity ${actU}, unaffected ${JSON.stringify(rU?.unaffected ?? null)}, `
    + `save ${JSON.stringify(rU?.save?.total ?? null)}`);
  h.expect(!!inU && actU === ACTIVITY && !rU?.unaffected && Number.isFinite(rU?.save?.total),
    "check 2: an undead entering the temple rolls the item's saving throw");

  // The humanoid walks into another square of the zone: the zone acts, but the humanoid is out of its reach.
  await ctx.call("move-token", { tokenId: humanoid.id, x: homeU.x + grid, y: zone.y, elevation: homeH.elevation });
  const inH = await enterFor(humanoid);
  const rH = inH ? await resolvedFor(inH, humanoid) : null;
  h.log(`humanoid: replay ${inH?.id ?? "none"}, unaffected ${JSON.stringify(rH?.unaffected ?? null)}, `
    + `save ${JSON.stringify(rH?.save?.total ?? null)}`);
  h.expect(!!inH && rH?.unaffected?.reason === "type" && (rH?.save?.total ?? null) === null,
    "check 3: a humanoid entering the temple is left unaffected and rolls no save");
});
