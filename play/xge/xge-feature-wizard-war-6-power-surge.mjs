// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./xge-feature-wizard-war-6-power-surge.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.world.ddb-base-world-ddb-classes.Item.Y45pdcAdk64WMVMJ";
const FIRE_BOLT = "Compendium.dnd-players-handbook.spells.Item.phbsplFireBolt00";
const BOLT_ATTACK = "23hcoYMwc0GUIB6V";
const FOE = "mmBanditCaptain0";
const LEVELS = 10;
const SURGE = Math.floor(LEVELS / 2);

// The engine's on-hit window (its optional bonus boxes): every bonus box ticked when `take`, then the strike button pressed.
// Returns the names of the bonus boxes it offered, or null when no such window is open.
const PICK = (take) => `const boxes = [...document.querySelectorAll('.das-hit-options input[name^="bonus-"]')];
  if (!boxes.length) return null;
  const win = boxes[0].closest("dialog, .application");
  const button = win?.querySelector('button[data-action="strike"]');
  if (!button) return null;
  for (const b of boxes) b.checked = ${take ? "true" : "false"};
  const names = boxes.map((b) => b.name);
  button.click();
  return names;`;

// covers: a wizard of level 10 hits with a wizard cantrip; the surge offered on the hit is taken, adds 5 force and spends one
// stored surge; a second hit in the same turn, surges refilled, is offered nothing and deals no force.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const wizard = await h.caster();
  const foe = await h.target(FOE);
  if (!wizard || !foe) { h.expect(false, "the creatures could not be placed"); return; }
  const actor = h.actorOf(wizard);
  const itemId = await h.give(wizard, ITEM);
  const boltId = await h.give(wizard, FIRE_BOLT, { spell: true });
  await h.pause(1000);

  // Ten wizard levels for the run: the caster's own wizard class raised, or a bare one made (put back or removed at the end).
  const cls = await h.script(`const a = ${actor}; const c = a.classes?.wizard;
    if (c) { const was = c.system.levels; await c.update({ "system.levels": ${LEVELS} }); return { id: c.id, was }; }
    const [it] = await a.createEmbeddedDocuments("Item", [{ name: "Test Wizard (power surge)", type: "class",
      system: { identifier: "wizard", levels: ${LEVELS} } }]);
    return { id: it.id, was: null };`);
  if (!cls?.id) { h.expect(false, "the wizard levels could not be set"); return; }
  ctx.restore(() => h.script(cls.was === null
    ? `await ${actor}.items.get(${JSON.stringify(cls.id)})?.delete(); return true;`
    : `await ${actor}.items.get(${JSON.stringify(cls.id)})?.update({ "system.levels": ${Number(cls.was) || 1} }); return true;`)
    .catch(() => {}));
  // The cantrip filed as a wizard spell for the run.
  const oldClass = await h.script(`return ${actor}.items.get(${JSON.stringify(boltId)})?.system.sourceClass ?? "";`);
  ctx.restore(() => h.script(`await ${actor}.items.get(${JSON.stringify(boltId)})?.update({ "system.sourceClass":
    ${JSON.stringify(String(oldClass ?? ""))} }); return true;`).catch(() => {}));
  await h.script(`await ${actor}.items.get(${JSON.stringify(boltId)})?.update({ "system.sourceClass": "wizard" }); return true;`);
  const levels = await h.script(`return ${actor}.getRollData()?.classes?.wizard?.levels ?? null;`);
  h.log(`wizard levels for the run: ${levels}`);

  const spent = () => h.script(`return Number(${actor}.items.get(${JSON.stringify(itemId)})?.system.uses.spent) || 0;`);
  const refill = () => h.script(`await ${actor}.items.get(${JSON.stringify(itemId)})?.update({ "system.uses.spent": 0 }); return true;`);
  if (!(await h.combat(wizard, foe))) return;

  // Fire Bolt at the foe until it hits; the engine's on-hit window answered while the use runs (`take`: the surge ticked).
  const strike = async (take) => {
    for (let n = 0; n < 20; n++) {
      await h.setHp(foe, 100);
      const mark = (await ctx.engineLog()).length;
      let finished = false;
      const settled = ctx.use({ tokenId: wizard.id, itemId: boltId, activityId: BOLT_ATTACK, targetTokenIds: [foe.id], consume: false })
        .then(async (u) => ({ u, r: u?.usageMessageId ? await ctx.settle(u.usageMessageId).catch(() => null) : null }))
        .catch((e) => ({ u: { error: String(e?.message ?? e) }, r: null }))
        .finally(() => { finished = true; });
      let offered = null;
      while (!finished) {
        if (!offered) offered = (await h.script(PICK(take))) ?? null;
        await h.pause(400);
      }
      const { u, r } = await settled;
      if (!u?.usageMessageId) throw new Error(`the cast of activity ${BOLT_ATTACK} was refused (${u?.reason ?? u?.error ?? "no usage message"})`);
      const t = (r?.targets ?? []).find((x) => String(x?.token ?? "").endsWith(`.Token.${foe.id}`)) ?? null;
      if (t?.hit !== true) continue;
      await h.pause(1500);
      const lines = (await ctx.engineLog()).slice(mark).map((l) => l.replace(/^dnd5e-combat \| /, "").slice(0, 160))
        .filter((l) => /bonus damage/i.test(l));
      const force = (r?.damageRoll?.damages ?? []).filter((d) => d?.type === "force").reduce((s, d) => s + (Number(d.value) || 0), 0);
      return { tries: n + 1, offered, force, lines };
    }
    return null;
  };

  // 1. The first hit of the turn: the surge is offered and taken.
  await refill();
  await h.pause(500);
  const before = await spent();
  const first = await strike(true);
  let after = before;
  await h.until(async () => (after = await spent()) !== before, 12);
  h.log(`first hit: ${JSON.stringify(first)?.slice(0, 700)}; surges spent ${before} -> ${after}`);
  h.expect(!!first && (first.offered ?? []).some((x) => /surge/i.test(x)) && first.force === SURGE,
    `check 1: on a wizard cantrip hit the surge is offered and, taken, adds ${SURGE} force damage`);
  h.expect(!!first && after === before + 1, "check 2: taking the surge spends one stored surge of the item");

  // 2. The same turn, surges refilled: a second hit is offered nothing and deals no force damage.
  await refill();
  await h.pause(500);
  const again = await spent();
  const second = await strike(true);
  await h.pause(1000);
  const last = await spent();
  h.log(`second hit, same turn: ${JSON.stringify(second)?.slice(0, 700)}; surges spent ${again} -> ${last}`);
  h.expect(!!second && !(second.offered ?? []).some((x) => /surge/i.test(x)) && second.force === 0 && last === again,
    "check 3: a second hit in the same turn gets no surge offer, no force damage, and spends nothing");
});
