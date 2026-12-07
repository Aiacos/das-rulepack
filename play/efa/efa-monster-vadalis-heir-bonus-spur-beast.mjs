// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./efa-monster-vadalis-heir-bonus-spur-beast.json", { with: { type: "json" } })).default;
// The monster placed from its compendium actor; the feature is its own embedded item
// (Compendium.dnd-forge-artificer.actors.Actor.efaVadalisHeir00.Item.auSo2QetyWkCGUCR).
const CREATURE = ["Compendium.dnd-forge-artificer.actors.Actor.efaVadalisHeir00", "efaVadalisHeir00"];
const ITEM = "auSo2QetyWkCGUCR";
const SPUR = "qQU6m36m5S6FPTIn";
const BEAST = "mmWolf0000000000";
const FOE = "mmBanditCaptain0";

// covers: on the heir's turn, the feature used on a wolf records the order in the wolf's budget; the wolf's bite on that same
// turn then costs its Reaction, leaves its action whole, and serves the order.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const cast = await h.cast({ heir: CREATURE }, { near: "Lanceur", disposition: 1 });
  const heir = cast?.heir ?? null;
  const wolf = heir ? (await h.cast({ wolf: BEAST }, { near: "Cible", disposition: 1 }))?.wolf ?? null : null;
  const wPos = wolf ? await ctx.position(wolf) : null;
  const foe = wolf ? await h.target(FOE, { x: wPos.x, y: wPos.y }) : null;
  if (!heir || !wolf || !foe) { h.expect(false, "the creatures could not be placed"); return; }
  await h.setHp(foe, 100);
  await h.pause(1000);
  if (!(await h.combat(heir, wolf))) return;

  // A utility activity: nothing to resolve, so it is used and its result read on the wolf's budget.
  const used = await ctx.use({ tokenId: heir.id, itemId: ITEM, activityId: SPUR, targetTokenIds: [wolf.id], consume: false });
  if (used?.used === false || !used?.usageMessageId) {
    throw new Error(`the use of activity ${SPUR} was refused (${used?.reason ?? used?.error ?? "no usage message"})`);
  }
  let b0 = null;
  await h.until(async () => !!(b0 = await ctx.engine("budget", { tokenId: wolf.id }))?.commanded, 12);
  h.log(`wolf's budget after the spur: ${JSON.stringify(b0 && { commanded: b0.commanded, action: b0.action, reaction: b0.reaction })}`);
  h.expect(!!b0?.commanded, "check 1: the wolf's budget holds the heir's order");
  if (!b0?.commanded) return;

  // The wolf bites the foe during the heir's turn.
  const wolfActor = await ctx.call("get-actor", { actorId: wolf.actorId });
  const bite = (wolfActor?.items ?? []).find((i) => (i.type === "weapon")
    && Object.values(i.system?.activities ?? {}).some((a) => a.type === "attack"));
  if (!bite) { h.expect(false, "the wolf has no weapon attack"); return; }
  const a = await ctx.use({ tokenId: wolf.id, itemId: bite._id, activityType: "attack", targetTokenIds: [foe.id], consume: false });
  if (a?.usageMessageId) await ctx.settle(a.usageMessageId, { timeoutMs: 45000 }).catch(() => null);
  await h.pause(2500);
  const b1 = await ctx.engine("budget", { tokenId: wolf.id });
  h.log(`wolf's budget after the bite: ${JSON.stringify(b1 && { commanded: b1.commanded, action: b1.action, reaction: b1.reaction })}`);
  h.expect(!!a?.usageMessageId && (b1?.reaction ?? 1) < (b0.reaction ?? 1) && b1?.action === b0.action && !b1?.commanded,
    "check 2: the ordered bite costs the wolf's Reaction, not its action, and the order is served");
});
