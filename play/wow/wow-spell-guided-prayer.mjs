// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./wow-spell-guided-prayer.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.dnd-world-warcraft.spells.Item.wowsplGuidedPray";
const HEAL = "SqTyKZiXd4jtKBho";
// A simple melee weapon of the SRD 2024 (dnd5e equipment24), lent to the caster for the run.
const CLUB = "Compendium.dnd5e.equipment24.Item.phbwepClub000000";
const FOE = "mmBanditCaptain0";

// Fix (wow-fix lot 1, unplayed): the mark is read by the engine's trace flag on the page.
// covers: a club blow before the prayer is rolled normally, the first one after it with Advantage, the next one normally; cast
// again and left unused, the mark outlasts the casting turn and is gone once the caster's following turn has ended.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const caster = await h.caster();
  // Beside the caster: a club reaches 5 feet.
  const foe = await h.target(FOE, "Lanceur");
  if (!caster || !foe) { h.expect(false, "the creatures could not be placed"); return; }
  const me = h.actorOf(caster);
  const itemId = await h.give(caster, ITEM, { spell: true });
  const clubId = await ctx.ensureItem(caster, CLUB, { system: { equipped: true, proficient: 1 }, byUuid: true });
  await h.pause(1000);
  const attackId = await h.script(`return ${me}?.items.get(${JSON.stringify(clubId)})`
    + `?.system.activities.find((a) => a.type === "attack")?.id ?? null;`);
  if (!attackId) { h.expect(false, "the club's attack could not be found"); return; }
  if (!(await h.combat(caster, foe))) return;

  // One club blow (no use spent), and how its attack roll was rolled (the caster's last attack roll in the chat log).
  const blow = async () => {
    await h.setHp(foe, 60);
    await h.use({ caster, itemId: clubId, activityId: attackId, targets: [foe], consume: false });
    await h.pause(1500);
    return h.script(`const m = game.messages.contents.filter((x) => x.type === "attack"
        && x.speaker?.token === ${JSON.stringify(caster.id)}).at(-1);
      const roll = m?.rolls?.[0]; return { formula: roll?.formula ?? null, mode: roll?.options?.advantageMode ?? null };`);
  };
  // The prayer's mark on the caster: the engine's trace of the lent spell, read on the page by its flag (flags["dnd5e-combat"].trace
  // = the item's uuid; adapter/effects/traces.mjs leaveTrace). The first play read it through the effects list of the runner, and
  // never saw a trace the engine logged as placed and then consumed.
  const mark = async () => (await h.script(`const actor = ${me};
    const item = actor?.items.get(${JSON.stringify(itemId)});
    return (actor?.effects ?? []).filter((e) => item && e.getFlag("dnd5e-combat", "trace") === item.uuid && !e.disabled)
      .map((e) => e.id);`)) ?? [];
  const pray = () => h.use({ caster, itemId, activityId: HEAL, targets: [], rollDamage: true });

  const plain = await blow();
  await pray();
  const marked = await h.until(async () => (await mark()).length === 1, 16);
  h.expect(plain.mode === 0, "check 1: before the prayer the blow is rolled normally");
  h.expect(marked, "check 2: the prayer leaves its mark on the caster");
  const aided = await blow();
  const spent = await h.until(async () => (await mark()).length === 0, 10);
  const after = await blow();
  h.log(`before ${JSON.stringify(plain)} — after the prayer ${JSON.stringify(aided)} — the blow after ${JSON.stringify(after)}`);
  h.expect(aided.mode === 1 && spent, "check 3: the first blow after the prayer is rolled with Advantage and spends the mark");
  h.expect(after.mode === 0, "check 4: the next blow is rolled normally again");

  // Cast again and left unused: the mark outlasts this turn, and goes when the caster's next turn ends.
  await pray();
  const again = await h.until(async () => (await mark()).length === 1, 16);
  if (!again) { h.expect(false, "the prayer left no mark the second time"); return; }
  await h.nextTurn();
  const kept = (await mark()).length === 1;
  h.expect(kept, "check 5: the unused mark is still there once the casting turn has ended");
  await h.nextTurn();
  await h.nextTurn();
  const gone = await h.until(async () => (await mark()).length === 0, 10);
  h.expect(gone, "check 6: the unused mark is gone once the caster's following turn has ended");
});
