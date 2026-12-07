// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./xge-feature-fighter-arcane-archer-3-arcane-shot.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.world.ddb-base-world-ddb-classes.Item.xEvPn9UiS2oqgsAy";
const SHOT = "utilityArShclNe0";

// covers: in combat, a first Arcane Shot use on the archer's turn goes through; a second one that turn is stopped by the
// engine's once-per-turn warning and spends nothing; on the archer's next turn a use goes through again.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const archer = await h.caster();
  const target = await h.target("mmBanditCaptain0");
  if (!target) return;
  const actor = h.actorOf(archer);
  const itemId = await h.give(archer, ITEM);
  await h.pause(1000);
  const item = `${actor}.items.get(${JSON.stringify(itemId)})`;
  const spent = async () => h.script(`return Number(${item}?.system?.uses?.spent ?? -1);`);
  await h.script(`await ${item}.update({ "system.uses.spent": 0 }); return true;`);
  if (!(await h.combat(archer, target))) return;

  // The first use of the turn, by the runner (a utility with nothing to resolve: its result is read on the actor).
  const used = await ctx.use({ tokenId: archer.id, itemId, activityId: SHOT, targetTokenIds: [] });
  if (used?.usageMessageId) await ctx.settle(used.usageMessageId).catch(() => null);
  await h.pause(1500);
  const first = used?.used !== false && !!used?.usageMessageId;
  const s0 = await spent();
  h.log(`first use: ${first}, spent ${s0}`);
  h.expect(first && s0 >= 0, "check 1: the first Arcane Shot use of the archer's turn goes through");

  // A second use the same turn, as a player would: the engine's once-per-turn window stops it; closed, nothing is spent.
  await h.playerUse({ caster: archer, itemId, activityId: SHOT });
  const warned = await h.warned("oncePerTurn");
  await h.pause(1500);
  const s1 = await spent();
  h.log(`second use same turn: warned ${warned}, spent ${s1}`);
  h.expect(warned && s1 === s0, "check 2: a second use on the same turn is stopped by the once-per-turn warning and spends nothing");

  // The archer's next turn: the same player use goes through and spends one use.
  const back = await h.casterTurn(archer);
  await h.playerUse({ caster: archer, itemId, activityId: SHOT });
  const warnedAgain = await h.warned("oncePerTurn", 6);
  const spentAgain = await h.until(async () => (await spent()) === s0 + 1, 16);
  h.log(`next turn: back ${back}, warned ${warnedAgain}, spent ${await spent()}`);
  h.expect(back && !warnedAgain && spentAgain, "check 3: on the archer's next turn a use goes through again");
});
