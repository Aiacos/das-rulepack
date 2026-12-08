// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./tce-item-2-moon-sickle.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.dnd-tashas-cauldron.tcoe-magic-items.Item.tcoeMoonSickle20";
const FOE = "mmBanditCaptain0";
const HEAL = "tstMoonSickHeal1";
const FIXED = 10;

// covers: with the sickle on the caster, a healing spell of fixed amount cast on another creature restores that amount plus
// one d4, and the healing card carries the extra d4 part.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const caster = await h.caster();
  const other = await h.target(FOE);
  if (!caster || !other) { h.expect(false, "the creatures could not be placed"); return; }
  const actor = h.actorOf(caster);

  await h.give(caster, ITEM);

  // A test healing spell with a fixed amount (no dice), cast at will: only the rule's d4 can make the amount vary.
  const spellId = await h.script(`const [it] = await ${actor}.createEmbeddedDocuments("Item", [{ name: "Test Mending Light",
    type: "spell", system: { level: 1, school: "evo", method: "atwill", prepared: 1,
      activities: { ${HEAL}: { _id: "${HEAL}", type: "heal", activation: { type: "action" },
        range: { units: "ft", value: "60" }, target: { affects: { type: "creature", count: "1" } },
        healing: { types: ["healing"], custom: { enabled: true, formula: "${FIXED}" } } } } } }]); return it?.id ?? null;`);
  if (spellId) ctx.restore(() => h.script(`await ${actor}.items.get(${JSON.stringify(spellId)})?.delete(); return true;`).catch(() => {}));
  if (!spellId) { h.expect(false, "the test healing spell could not be made"); return; }
  await h.pause(1000);

  await h.setHp(other, 10);
  const seen = new Set(await h.script("return game.messages.contents.map((m) => m.id);"));
  const card = () => h.script(`const seen = new Set(${JSON.stringify([...seen])});
    const m = game.messages.contents.filter((x) => (x.type === "healing") && !seen.has(x.id)).at(-1);
    if (!m) return null;
    return { formulas: (m.rolls ?? []).map((r) => r.formula), total: (m.rolls ?? []).reduce((n, r) => n + (Number(r.total) || 0), 0) };`);

  // One cast on the other creature, its healing roll asked for; any window is answered with its first button and logged.
  const using = ctx.use({ tokenId: caster.id, itemId: spellId, activityId: HEAL, targetTokenIds: [other.id], consume: false, rollDamage: true })
    .catch((e) => ({ error: e.message }));
  for (let i = 0; i < 10 && !((await h.hp(other)) > 10); i++) {
    await h.pause(1500);
    const r = await ctx.call("list-dialogs", { waitMs: 500 }).catch(() => null);
    const open = (r?.windows ?? [])[0];
    if (open) {
      h.log(`window during the use: ${JSON.stringify(open).slice(0, 400)}`);
      const b = (open.buttons ?? [])[0];
      await ctx.call("answer-dialog", { id: open.id, button: b?.action ?? b?.label ?? "ok" }).catch(() => {});
    }
  }
  h.log(`the use: ${JSON.stringify(await Promise.race([using, h.pause(200).then(() => "still pending")]))?.slice(0, 500)}`);
  await h.until(async () => (await h.hp(other)) > 10, 16);
  const rolled = await card();
  const gained = (await h.hp(other)) - 10;
  h.log(`healing card: ${JSON.stringify(rolled)}, hit points gained: ${gained}`);

  h.expect(!!rolled && rolled.formulas.some((f) => /^\s*1d4\s*$/.test(String(f))),
    "check 1: the healing card of the spell carries an extra 1d4 part");
  h.expect(gained >= FIXED + 1 && gained <= FIXED + 4 && (!rolled || rolled.total === gained),
    "check 2: the creature regains the fixed amount plus one d4 (11 to 14), as the card totals");
});
