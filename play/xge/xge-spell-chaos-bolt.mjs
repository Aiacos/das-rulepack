// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./xge-spell-chaos-bolt.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.world.ddb-base-world-ddb-spells.Item.ddbChaosBolt14II";
const ATTACK = "attackChaosBoltI";
const MODULE_ID = "dnd5e-combat";
const SECOND = "rulepack-chaos-second";

// covers: the bounce of the bolt is refused toward the creature already struck and toward one 40 ft away, and goes through
// toward a fresh creature 10 ft from the struck one; the bounce is driven directly, so no die has to come up equal.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const caster = await h.caster();
  const first = await h.target("mmBanditCaptain0");
  if (!caster || !first) return;
  const cast = await h.cast({ [SECOND]: "mmBanditCaptain0" }, { near: "Cible", disposition: -1 });
  const second = cast?.[SECOND] ?? null;
  if (!second) { h.expect(false, "the second creature could not be placed"); return; }
  const itemId = await h.give(caster, ITEM, { spell: true });
  await h.setHp(first, 100);
  await h.setHp(second, 100);
  await h.pause(1000);

  // The rule is on the lent item: the engine reads a bounce of 30 feet on it.
  const leapRule = await h.script(`const item = ${h.actorOf(caster)}?.items.get(${JSON.stringify(itemId)});
    return item ? (game.modules.get(${JSON.stringify(MODULE_ID)}).api.content.of(item)?.entry?.leap ?? null) : null;`);
  h.log(`bounce rule on the lent item: ${JSON.stringify(leapRule)}`);
  h.expect(leapRule?.radius === 30 && leapRule?.units === "ft", "check 1: the lent bolt carries a bounce of 30 feet");

  // The first bolt, at the first creature (its outcome does not matter: the bounce below is driven directly).
  const opening = await h.use({ caster, itemId, activityId: ATTACK, targets: [first], consume: false });
  h.log(`first bolt: ${opening.outcome(first) ?? "no outcome"}`);
  const uuidOf = (token) => h.script(`return canvas.scene.tokens.get(${JSON.stringify(token.id)})?.uuid ?? null;`);
  const firstUuid = await uuidOf(first);
  const leap = { of: opening.used.usageMessageId, from: firstUuid, chain: [firstUuid], left: 98 };
  const bounce = (to) => ctx.use({ tokenId: caster.id, itemId, activityId: ATTACK, targetTokenIds: [to.id], consume: false,
    usageConfig: { [MODULE_ID]: { cost: "free", leap } } }).catch((e) => ({ used: false, error: String(e?.message ?? e).slice(0, 160) }));

  // Second creature placed 8 squares (40 ft) from the first, then 2 squares (10 ft).
  const grid = await ctx.gridSize();
  const at = await ctx.position(first);
  const home = await ctx.position(second);
  ctx.restore(async () => {
    await ctx.call("move-token", { tokenId: second.id, x: home.x, y: home.y, elevation: home.elevation ?? 0 }).catch(() => {});
  });
  await ctx.call("move-token", { tokenId: second.id, x: at.x + 8 * grid, y: at.y, elevation: at.elevation ?? 0 });
  await h.pause(1500);

  const far = await bounce(second);
  h.log(`bounce at 40 ft: ${far?.usageMessageId ? `used (${far.usageMessageId})` : `refused (${far?.reason ?? far?.error ?? "no usage"})`}`);
  h.expect(!far?.usageMessageId, "check 2: a bounce toward a creature 40 ft from the struck one is refused");

  const back = await bounce(first);
  h.log(`bounce at the struck creature: ${back?.usageMessageId ? `used (${back.usageMessageId})` : `refused (${back?.reason ?? back?.error ?? "no usage"})`}`);
  h.expect(!back?.usageMessageId, "check 3: a bounce back at the creature already struck this cast is refused");

  await ctx.call("move-token", { tokenId: second.id, x: at.x + 2 * grid, y: at.y, elevation: at.elevation ?? 0 });
  await h.pause(1500);
  const near = await bounce(second);
  const settled = near?.usageMessageId ? await ctx.settle(near.usageMessageId) : null;
  const onSecond = (settled?.targets ?? []).find((x) => typeof x?.token === "string" && x.token.endsWith(`.Token.${second.id}`));
  h.log(`bounce at 10 ft: ${near?.usageMessageId ? `used, hit ${onSecond?.hit ?? "none"}` : `refused (${near?.reason ?? near?.error ?? "no usage"})`}`);
  h.expect(!!near?.usageMessageId && typeof onSecond?.hit === "boolean",
    "check 4: a bounce toward a fresh creature 10 ft from the struck one goes through with its own attack roll");
});
