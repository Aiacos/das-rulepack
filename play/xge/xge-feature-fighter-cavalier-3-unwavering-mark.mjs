// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./xge-feature-fighter-cavalier-3-unwavering-mark.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.world.ddb-base-world-ddb-classes.Item.He0DDqNwB3piEr5f";
const MARK_ACTIVITY = "utilityUnMaclass";
const EFFECT = "d9pavVKYFm6rlDLu";
const FOE = "mmBanditCaptain0";

// covers: the mark activity places its effect on a foe beside the fighter; the fighter knocked Prone keeps it; the fighter
// made Incapacitated ends it.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const fighter = await h.caster();
  const foe = await h.target(FOE, "Lanceur");
  if (!foe) return;
  const itemId = await h.give(fighter, ITEM);
  await h.pause(800);
  const actor = h.actorOf(fighter);
  // The name of the item's own effect, read from the lent item: the copy the activity places carries it.
  const name = await h.script(`return ${actor}.items.get(${JSON.stringify(itemId)})?.effects.get(${JSON.stringify(EFFECT)})?.name ?? null;`);
  const placed = await h.fresh(foe);
  const mark = async () => (await placed()).filter((e) => (!!name && e.name === name)
    || String(e?.origin ?? "").includes(`Item.${itemId}`));

  // A utility use: nothing to resolve, so it is read on the foe, not settled. No use of the item is spent.
  const used = await ctx.use({ tokenId: fighter.id, itemId, activityId: MARK_ACTIVITY, targetTokenIds: [foe.id], consume: false });
  const on = await h.until(async () => (await mark()).length === 1, 16);
  h.log(`effect name: ${name}, use: ${used?.used !== false}, marks on the foe: ${(await mark()).length}`);
  h.expect(!!name && on, "check 1: the mark activity places its effect on the foe");
  if (!on) return;

  // A condition that does not incapacitate: the mark stays.
  await h.status(fighter, "prone");
  await h.pause(3000);
  const kept = (await mark()).length === 1;
  h.expect(kept, "check 2: the fighter knocked Prone keeps the mark on the foe");

  // Incapacitated: the rule ends the mark (the item's own data would keep it to the end of the fighter's next turn).
  await h.status(fighter, "incapacitated");
  const gone = await h.until(async () => (await mark()).length === 0, 16);
  h.log(`after Incapacitated: marks on the foe ${(await mark()).length}`);
  h.expect(gone, "check 3: the mark ends once the fighter is Incapacitated");
});
