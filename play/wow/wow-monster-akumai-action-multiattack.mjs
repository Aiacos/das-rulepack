// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import(
  "./wow-monster-akumai-action-multiattack.json", { with: { type: "json" } })).default;
// The monster is placed from its compendium actor; Multiattack is its own embedded item (the id at the end of the item uuid
// Compendium.dnd-world-warcraft.actors.Actor.wowAkumaipHWGdqQ.Item.uM5xriTXMaZvaVDD), used through its utility activity.
// The Bite it repeats is the action Bite of the same actor.
const CREATURE = ["Compendium.dnd-world-warcraft.actors.Actor.wowAkumaipHWGdqQ", "wowAkumaipHWGdqQ"];
const ITEM = "uM5xriTXMaZvaVDD";
const ACTIVITY = "eTo8imKY24z472AX";
const BITE = "CzcfEEpNZzk1kWc2";
const FOE = "mmBanditCaptain0";

// covers: on its turn the monster opens Multiattack with three Bites granted (the engine's own reading grants an open-ended
// count); three Bites fit the action, and a fourth is flagged as having no action left.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const cast = await h.cast({ monster: CREATURE }, { near: "Lanceur", disposition: -1 });
  const monster = cast?.monster ?? null;
  const other = monster ? await h.cast({ foe: FOE }, { near: "Cible", disposition: 1 }) : null;
  const foe = other?.foe ?? null;
  if (!monster || !foe) { h.expect(false, "the creatures could not be placed"); return; }
  await h.pause(1000);

  // The foe stands on a free square touching the monster, with no wall in between (within the Bite's reach).
  const at = await ctx.position(monster);
  const spot = await h.script(`const g = canvas.scene.grid.size; const at = { x: ${Number(at.x)}, y: ${Number(at.y)} };
    const me = canvas.scene.tokens.get(${JSON.stringify(monster.id)}); const mw = Math.max(1, Math.ceil(me.width ?? 1));
    const rest = canvas.scene.tokens.contents.filter((t) => t.id !== ${JSON.stringify(foe.id)});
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
  if (!spot) { h.expect(false, "no free square beside the monster"); return; }
  await ctx.call("move-token", { tokenId: foe.id, x: spot.x, y: spot.y, elevation: at.elevation ?? 0 });
  await h.pause(800);
  await h.setHp(foe, 300);
  if (!(await h.combat(monster, foe))) return;
  await h.pause(800);

  // The Bite on the placed actor: its first activity.
  const bite = await h.script(`const item = ${h.actorOf(monster)}?.items.get(${JSON.stringify(BITE)});
    const act = item ? [...item.system.activities.values()][0] : null;
    return act ? { itemId: item.id, activityId: act.id } : null;`);
  if (!bite) { h.expect(false, "the Bite was not found on the placed monster"); return; }

  const budget = () => ctx.engine("budget", { tokenId: monster.id });
  // Multiattack itself (a utility with nothing to resolve: used, not settled) opens the plan and spends the action.
  await ctx.use({ tokenId: monster.id, itemId: ITEM, activityId: ACTIVITY, targetTokenIds: [], consume: false });
  let b1 = null;
  await h.until(async () => !!(b1 = await budget())?.multi, 16);
  h.log(`after Multiattack: budget ${JSON.stringify(b1)?.slice(0, 800)}`);
  const groups = (b1?.multi?.plan?.options ?? []).flat();
  h.expect(Number(b1?.attacks?.granted) === 3 && groups.some((g) => g.n === 3 && (g.refs ?? []).includes("name:bite")),
    "check 1: the opened plan grants three Bite attacks");

  // Three Bites inside the plan (their hits and damage are not what is checked).
  for (let i = 0; i < 3; i++) {
    await h.setHp(foe, 300);
    const used = await ctx.use({ tokenId: monster.id, itemId: bite.itemId, activityId: bite.activityId,
      targetTokenIds: [foe.id], consume: false });
    if (used?.usageMessageId) await ctx.settle(used.usageMessageId).catch(() => null);
    await h.until(async () => ((await budget())?.multi?.used ?? []).length === i + 1, 20);
  }
  const b2 = await budget();
  h.log(`after three Bites: budget ${JSON.stringify(b2)?.slice(0, 800)}`);
  h.expect((b2?.multi?.used ?? []).length === 3, "check 2: three Bites fit the open Multiattack");

  const noAction = await h.script('return game.i18n.localize("DND5ECOMBAT.Souci.noAction");');
  const issues = (await ctx.engine("issues", { tokenId: monster.id, itemId: bite.itemId, activityId: bite.activityId })) ?? [];
  h.log(`issues of a fourth Bite: ${issues.join(" / ") || "none"}`);
  h.expect(typeof noAction === "string" && issues.some((l) => String(l).includes(noAction)),
    "check 3: a fourth Bite does not fit the plan (the action is gone)");
});
