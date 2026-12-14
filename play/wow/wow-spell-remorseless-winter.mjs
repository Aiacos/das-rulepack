// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./wow-spell-remorseless-winter.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.dnd-world-warcraft.spells.Item.wowsplRemorsWint";
const CAST = "5sfrMohdMMW3ExmV";
const SLOW = "sIPukNxn5pV3VEFE";
const FOE = "mmBanditCaptain0";

// covers: the lent copy carries the slowing effect on a successful save too; a foe that succeeds is slowed to 10 feet,
// still slowed during its own next turn, and free again once that turn has ended.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const caster = await h.caster();
  const foe = await h.target(FOE);
  if (!caster || !foe) { h.expect(false, "the creatures could not be placed"); return; }
  const actor = h.actorOf(caster);
  const itemId = await h.give(caster, ITEM, { spell: true });

  // The rule's data fix, written by the engine when the copy is created: the effect is applied whatever the save.
  const REFS = `const a = ${actor}?.items?.get(${JSON.stringify(itemId)})?.system?.activities?.get(${JSON.stringify(CAST)});
    return (a?.effects ?? []).map((e) => ({ id: e._id, onSave: e.onSave === true }));`;
  let refs = [];
  await h.until(async () => (refs = (await h.script(REFS)) ?? []).some((r) => r.id === SLOW && r.onSave), 12);
  h.log(`activity effects on the lent copy: ${JSON.stringify(refs)}`);
  h.expect(refs.length === 1 && refs[0].id === SLOW && refs[0].onSave === true,
    "check 1: the save activity applies the slowing effect on a success as well");

  const speed = () => h.script(`return ${h.actorOf(foe)}?.system?.attributes?.movement?.walk ?? null;`);
  const walk0 = await speed();
  if (!(await h.combat(caster, foe))) return;

  // A use repeated until the foe succeeds on its save (the failures' effects are removed between tries).
  const placed = await h.fresh(foe);
  const area = { shape: "rectangle", ...(await ctx.box(foe)) };
  const done = await h.useUntil("savedSave", { caster, itemId, activityId: CAST, targets: [foe], area }, foe);
  if (!done) return;
  await h.pause(1000);
  const own = await placed();
  const walk1 = await speed();
  h.log(`saved: walk ${walk0} -> ${walk1}, new effects ${own.length}`);
  h.expect(own.length >= 1 && walk1 === 10 && walk0 !== 10, "check 2: a foe that succeeds on the save is slowed to 10 feet");
  if (!own.length) return;
  const ids = new Set(own.map((e) => e._id ?? e.id));
  // Fix (wow-fix lot 4): in combat Foundry v14 marks an effect that runs out `duration.expired` and dnd5e does not delete it (the
  // engine reads it so too: adapter/effects/traces.mjs); an expired effect no longer applies, so it counts as gone.
  const present = async () => (await h.effects(foe)).some((e) => ids.has(e._id ?? e.id) && !e.disabled && e.duration?.expired !== true);

  // The foe's own turn: still slowed; once it has ended (the caster's turn back), the effect is gone.
  await h.nextTurn();
  const during = await present();
  h.log(`foe's turn: slowed ${during}`);
  h.expect(during, "check 3: the foe is still slowed during its next turn");
  await h.nextTurn();
  let gone = false;
  await h.until(async () => (gone = !(await present())), 10);
  const walk2 = await speed();
  h.log(`after the foe's turn: effect gone ${gone}, walk ${walk2}`);
  h.expect(gone && walk2 === walk0, "check 4: the slowing ends when the foe's next turn ends");
});
