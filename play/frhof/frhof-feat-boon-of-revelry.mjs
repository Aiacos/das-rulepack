// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./frhof-feat-boon-of-revelry.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.dnd-heroes-faerun.options.Item.hofBoonofRevelry";
const SPELL = "Compendium.dnd-players-handbook.spells.Item.phbsplOttosIrres";
const CAST = "DonYhtwZ56TnAk3B";
const FOE = "mmBanditCaptain0";
const TEMP = 100;
const BLOW = 80;

// covers: the boon's bearer concentrates on the dance spell, then takes 80 damage (all to temporary hit points, so the
// concentration DC is at its highest and cannot be met by chance): no save is asked and the concentration stays.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const caster = await h.caster();
  const foe = await h.target(FOE);
  if (!caster || !foe) { h.expect(false, "the creatures could not be placed"); return; }
  const actor = h.actorOf(caster);
  await h.give(caster, ITEM);
  const spellId = await h.give(caster, SPELL, { spell: true });
  await h.setHp(foe, 100);

  // The caster's concentration effects on the lent spell (dnd5e's flag, as the engine reads it).
  const CONC = `const a = ${actor};
    return (a?.effects?.contents ?? []).filter((e) => e.statuses?.has?.("concentrating")).filter((e) => {
      const d = e.getFlag("dnd5e", "item") ?? {}; return (d.id === ${JSON.stringify(spellId)}) || (d.data?._id === ${JSON.stringify(spellId)});
    }).map((e) => e.id);`;

  const cast = await h.use({ caster, itemId: spellId, activityId: CAST, targets: [foe] });
  let conc = [];
  await h.until(async () => (conc = (await h.script(CONC)) ?? []).length > 0, 12);
  h.log(`cast: foe ${cast.outcome(foe) ?? "no outcome"}, concentration ${JSON.stringify(conc)}`);
  h.expect(conc.length === 1, "check 1: the caster concentrates on the dance spell");
  if (conc.length !== 1) return;
  const held = conc[0];

  // Temporary hit points for the run (put back after), then the blow, through dnd5e's own damage path, which asks for the
  // concentration save. Without the rule the DC (half the damage, at least 30) is out of reach and the save fails.
  const tempWas = await h.script(`return ${actor}?.system?.attributes?.hp?.temp ?? 0;`);
  ctx.restore(() => h.script(`await ${actor}.update({ "system.attributes.hp.temp": ${Number(tempWas) || 0} }); return true;`).catch(() => {}));
  await h.script(`await ${actor}.update({ "system.attributes.hp.temp": ${TEMP} }); return true;`);
  const conSave = await h.script(`return ${actor}?.system?.abilities?.con?.save?.value ?? ${actor}?.system?.abilities?.con?.save ?? null;`);
  const hpBefore = await h.hp(caster);
  const after = await h.script(`const a = ${actor}; await a.applyDamage(${BLOW});
    return { hp: a.system.attributes.hp.value, temp: a.system.attributes.hp.temp ?? 0 };`);
  h.log(`blow: hp ${hpBefore} -> ${after?.hp}, temp ${TEMP} -> ${after?.temp}, Constitution save ${JSON.stringify(conSave)}`);
  h.expect(after?.hp === hpBefore && after?.temp === TEMP - BLOW, "check 2: the blow lands on the temporary hit points");

  // Time for the engine to settle the concentration prompt dnd5e posts.
  await h.pause(6000);
  const left = (await h.script(CONC)) ?? [];
  h.log(`concentration after the blow: ${JSON.stringify(left)} (held ${held})`);
  h.expect(left.length === 1 && left[0] === held, "check 3: the damage leaves the concentration on the dance spell in place");
});
