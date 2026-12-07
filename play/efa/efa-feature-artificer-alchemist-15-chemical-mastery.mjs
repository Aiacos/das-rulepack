// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./efa-feature-artificer-alchemist-15-chemical-mastery.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.dnd-forge-artificer.options.Item.efaalcChemicalMa";
// A single-target fire cantrip with an attack roll (the played Power Surge scenario uses it), filed under a class for the run.
const FIRE_BOLT = "Compendium.dnd-players-handbook.spells.Item.phbsplFireBolt00";
const BOLT_ATTACK = "23hcoYMwc0GUIB6V";
const FOE = "mmBanditCaptain0";
const RESISTED = ["acid", "poison"];

// The engine's on-hit window, if one opens (as the played Power Surge scenario reads it): its bonus boxes left unticked, the
// strike button pressed. True when one was answered.
const STRIKE = `const boxes = [...document.querySelectorAll('.das-hit-options input[name^="bonus-"]')];
  if (!boxes.length) return false;
  const win = boxes[0].closest("dialog, .application");
  const button = win?.querySelector('button[data-action="strike"]');
  if (!button) return false;
  for (const b of boxes) b.checked = false;
  button.click();
  return true;`;

// covers: lent the feature, the actor resists Acid and Poison and is immune to Poisoned; on its own turn in combat a Fire Bolt
// filed as a Wizard spell hits with no Force damage, filed as an Artificer spell hits with Force damage added, and a second
// hit in the same turn gets none. Without the rule there is no resistance, no immunity and never Force damage.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const caster = await h.caster();
  const foe = await h.target(FOE);
  if (!caster || !foe) { h.expect(false, "the creatures could not be placed"); return; }
  const actor = h.actorOf(caster);

  const TRAITS = `const t = ${actor}.system.traits;
    return { dr: Array.from(t.dr?.value ?? []), ci: Array.from(t.ci?.value ?? []) };`;
  const own = (await h.script(TRAITS)) ?? { dr: [], ci: [] };
  const itemId = await h.give(caster, ITEM);
  const boltId = await h.give(caster, FIRE_BOLT, { spell: true });
  await h.pause(1000);

  // 1. The traits the engine grants for the feature, read on the actor.
  let traits = null;
  const granted = await h.until(async () => {
    traits = await h.script(TRAITS);
    return RESISTED.every((t) => (traits?.dr ?? []).includes(t)) && (traits?.ci ?? []).includes("poisoned");
  }, 16);
  h.log(`before the feature dr [${own.dr.join(", ")}] ci [${own.ci.join(", ")}]; with it ${JSON.stringify(traits)}`);
  h.expect(granted, "check 1: lent the feature, the actor resists Acid and Poison and is immune to the Poisoned condition");

  // The cantrip's class for the run (put back at the end).
  const oldClass = await h.script(`return ${actor}.items.get(${JSON.stringify(boltId)})?.system.sourceClass ?? "";`);
  ctx.restore(() => h.script(`await ${actor}.items.get(${JSON.stringify(boltId)})?.update({ "system.sourceClass":
    ${JSON.stringify(String(oldClass ?? ""))} }); return true;`).catch(() => {}));
  const fileAs = (cls) => h.script(`await ${actor}.items.get(${JSON.stringify(boltId)})?.update({ "system.sourceClass":
    ${JSON.stringify(cls)} }); return true;`);
  if (!(await h.combat(caster, foe))) return;

  // Fire Bolt at the foe until it hits (the d20 is random: the cast is repeated); the force damage the hit dealt, from the
  // engine's resolution.
  const strike = async () => {
    for (let n = 0; n < 20; n++) {
      await h.setHp(foe, 100);
      let finished = false;
      const settled = ctx.use({ tokenId: caster.id, itemId: boltId, activityId: BOLT_ATTACK, targetTokenIds: [foe.id], consume: false })
        .then(async (u) => ({ u, r: u?.usageMessageId ? await ctx.settle(u.usageMessageId).catch(() => null) : null }))
        .catch((e) => ({ u: { error: String(e?.message ?? e) }, r: null }))
        .finally(() => { finished = true; });
      while (!finished) {
        await h.script(STRIKE);
        await h.pause(400);
      }
      const { u, r } = await settled;
      if (!u?.usageMessageId) throw new Error(`the cast of activity ${BOLT_ATTACK} was refused (${u?.reason ?? u?.error ?? "no usage message"})`);
      const t = (r?.targets ?? []).find((x) => String(x?.token ?? "").endsWith(`.Token.${foe.id}`)) ?? null;
      if (t?.hit !== true) continue;
      await h.pause(1500);
      const damages = r?.damageRoll?.damages ?? [];
      const force = damages.filter((d) => d?.type === "force").reduce((s, d) => s + (Number(d.value) || 0), 0);
      const fire = damages.filter((d) => d?.type === "fire").reduce((s, d) => s + (Number(d.value) || 0), 0);
      return { tries: n + 1, force, fire };
    }
    return null;
  };

  // 2. Filed as a Wizard spell: a hit deals fire and no force.
  await fileAs("wizard");
  await h.pause(500);
  const wizard = await strike();
  h.log(`as a Wizard spell: ${JSON.stringify(wizard)}`);
  h.expect(!!wizard && wizard.fire > 0 && wizard.force === 0, "check 2: a Fire Bolt filed as a Wizard spell adds no Force damage");

  // 3. Filed as an Artificer spell, still the caster's turn: the hit adds Force damage.
  await fileAs("artificer");
  await h.pause(500);
  const first = await strike();
  h.log(`as an Artificer spell, first hit: ${JSON.stringify(first)}`);
  h.expect(!!first && first.fire > 0 && first.force > 0, "check 3: a Fire Bolt filed as an Artificer spell adds Force damage to the hit");

  // 4. A second hit in the same turn: no Force damage again.
  const second = await strike();
  h.log(`as an Artificer spell, second hit in the same turn: ${JSON.stringify(second)}`);
  h.expect(!!second && second.fire > 0 && second.force === 0, "check 4: a second hit in the same turn adds no Force damage");
});
