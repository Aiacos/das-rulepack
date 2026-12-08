// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./tce-feature-wizard-scribes-2-awakened-spellbook.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.dnd-tashas-cauldron.tcoe-character-options.Item.tcoescrAwakenedS";
// The cantrip and attack activity the played Power Surge scenario uses.
const FIRE_BOLT = "Compendium.dnd-players-handbook.spells.Item.phbsplFireBolt00";
const BOLT_ATTACK = "23hcoYMwc0GUIB6V";
const FOE = "mmBanditCaptain0";
const PICKED = "cold";
// A page script: the engine's damage type window (one button per type) answered with PICKED. The damage types it offered, in
// order (the window's other buttons left out), or null when no such window is open.
const ANSWER_TYPE = `for (const app of foundry.applications.instances.values()) {
    if (!app.rendered || !app.element) continue;
    const buttons = [...app.element.querySelectorAll("button[data-action]")];
    const actions = buttons.map((b) => b.dataset.action).filter((a) => a in (CONFIG.DND5E?.damageTypes ?? {}));
    if (!["fire", "cold", "thunder", "force", "necrotic"].every((t) => actions.includes(t))) continue;
    buttons.find((b) => b.dataset.action === ${JSON.stringify(PICKED)})?.click();
    return actions;
  }
  return null;`;

// covers: Fire Bolt filed as a wizard spell asks the damage type before its roll (its own fire first) and, cold picked, deals
// cold; the same cantrip filed as a cleric spell asks nothing and deals fire.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const caster = await h.caster();
  const foe = await h.target(FOE);
  if (!caster || !foe) { h.expect(false, "the creatures could not be placed"); return; }
  const actor = h.actorOf(caster);
  await h.give(caster, ITEM);
  const boltId = await h.give(caster, FIRE_BOLT, { spell: true });
  await h.pause(1000);

  // The cantrip's class for the run, put back at the end.
  const oldClass = await h.script(`return ${actor}.items.get(${JSON.stringify(boltId)})?.system.sourceClass ?? "";`);
  ctx.restore(() => h.script(`await ${actor}.items.get(${JSON.stringify(boltId)})?.update({ "system.sourceClass":
    ${JSON.stringify(String(oldClass ?? ""))} }); return true;`).catch(() => {}));
  const fileAs = (cls) => h.script(`await ${actor}.items.get(${JSON.stringify(boltId)})?.update({ "system.sourceClass":
    ${JSON.stringify(cls)} }); return true;`);

  // Fire Bolt at the foe until it hits; the type window answered while the use runs. The damage types of the hit.
  const strike = async () => {
    for (let n = 0; n < 20; n++) {
      await h.setHp(foe, 100);
      let finished = false;
      const settled = ctx.use({ tokenId: caster.id, itemId: boltId, activityId: BOLT_ATTACK, targetTokenIds: [foe.id], consume: false })
        .then(async (u) => ({ u, r: u?.usageMessageId ? await ctx.settle(u.usageMessageId).catch(() => null) : null }))
        .catch((e) => ({ u: { error: String(e?.message ?? e) }, r: null }))
        .finally(() => { finished = true; });
      let offered = null;
      while (!finished) {
        const seen = await h.script(ANSWER_TYPE);
        if (Array.isArray(seen) && !offered) offered = seen;
        await h.pause(300);
      }
      const { u, r } = await settled;
      if (!u?.usageMessageId) throw new Error(`the cast of activity ${BOLT_ATTACK} was refused (${u?.reason ?? u?.error ?? "no usage message"})`);
      const t = (r?.targets ?? []).find((x) => String(x?.token ?? "").endsWith(`.Token.${foe.id}`)) ?? null;
      if (t?.hit !== true) continue;
      await h.pause(1500);
      const types = (r?.damageRoll?.damages ?? []).filter((d) => (Number(d?.value) || 0) > 0).map((d) => d?.type);
      return { tries: n + 1, offered, types };
    }
    return null;
  };

  // 1-2. Filed as a wizard spell: the window offers fire first and the other types; cold picked, the hit deals cold only.
  await fileAs("wizard");
  await h.pause(500);
  const wizard = await strike();
  h.log(`wizard spell: ${JSON.stringify(wizard)}`);
  h.expect(!!wizard && Array.isArray(wizard.offered) && wizard.offered[0] === "fire" && wizard.offered.length >= 13,
    "check 1: a wizard spell's damage roll is preceded by the type window, its own fire first, every type offered");
  h.expect(!!wizard && wizard.types.length > 0 && wizard.types.every((t) => t === PICKED),
    `check 2: with ${PICKED} picked, the hit deals ${PICKED} damage only`);

  // 3. Filed as a cleric spell: no window, the hit deals fire.
  await fileAs("cleric");
  await h.pause(500);
  const cleric = await strike();
  h.log(`cleric spell: ${JSON.stringify(cleric)}`);
  h.expect(!!cleric && cleric.offered === null && cleric.types.length > 0 && cleric.types.every((t) => t === "fire"),
    "check 3: the same cantrip filed as a cleric spell asks nothing and deals fire");
});
