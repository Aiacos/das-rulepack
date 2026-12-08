// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./tce-feature-rogue-soulknife-3-psi-bolstered-knack.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.dnd-tashas-cauldron.tcoe-character-options.Item.tcoePsibolstered";
const KNACK = "XyMqIMhALh8AoDDN";
// The Psionic Energy pool the knack's activity pays from, and the subclass whose scale value gives the die.
const POOL = "Compendium.dnd-tashas-cauldron.tcoe-character-options.Item.tcoesouPsionicPo";
const SOULKNIFE = "Compendium.dnd-tashas-cauldron.tcoe-character-options.Item.tcoeSoulknife000";
const SKILL = "ste";
const TRIES = 30;
// The rogue class of the system's classes compendium, found by its identifier (its levels feed the subclass scale).
const FIND_ROGUE = `const pack = game.packs.get("dnd5e.classes"); if (!pack) return null;
  const index = await pack.getIndex({ fields: ["system.identifier"] });
  return index.find((e) => e.type === "class" && e.system?.identifier === "rogue")?.uuid ?? null;`;
// Since `t0` (the page's clock): the total of the check rolled against `dc`, and what the engine's die card added to it.
const READ = (t0, dc) => `const ms = game.messages.contents.filter((m) => m.timestamp >= ${Number(t0) || 0});
  const check = ms.find((m) => (m.rolls ?? []).some((r) => r.options?.target === ${Number(dc)} && /d20/.test(r.formula ?? "")));
  const card = ms.find((m) => m.flags?.["dnd5e-combat"]?.rollBonus?.kind === "check");
  return { total: check?.rolls?.find((r) => /d20/.test(r.formula ?? ""))?.total ?? null,
    added: card?.flags["dnd5e-combat"].rollBonus.added ?? null };`;

// covers: Stealth checks (proficient) against a DC set on the roll; a miss offers the die; a die that saves the check keeps one
// Psionic Energy use spent, one that does not gives it back; a check that already succeeds asks nothing.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const knife = await h.caster();
  if (!knife) { h.expect(false, "the caster could not be found"); return; }
  const actor = h.actorOf(knife);

  // Three rogue levels, the Soulknife subclass, the pool (before the knack, which names it), and the knack.
  const rogue = await h.script(FIND_ROGUE);
  if (!rogue) { h.expect(false, "no rogue class in the system's classes compendium"); return; }
  await ctx.ensureItem(knife, rogue, { system: { levels: 3 } });
  await h.give(knife, SOULKNIFE);
  const poolId = await h.give(knife, POOL);
  const itemId = await h.give(knife, ITEM);
  await h.pause(1500);

  // Proficiency in Stealth for the run, put back after.
  const was = await h.script(`return ${actor}.system.skills?.${SKILL}?.value ?? null;`);
  ctx.restore(() => h.script(`await ${actor}.update({ "system.skills.${SKILL}.value": ${Number(was) || 0} }); return true;`).catch(() => {}));
  await h.script(`await ${actor}.update({ "system.skills.${SKILL}.value": 1 }); return true;`);
  await h.pause(800);
  const mod = await h.script(`return ${actor}.system.skills?.${SKILL}?.total ?? null;`);
  const shape = await h.script(`const a = ${actor}.items.get(${JSON.stringify(itemId)})?.system.activities.get(${JSON.stringify(KNACK)});
    return { formula: a?.roll?.formula ?? null, targets: (a?.consumption?.targets ?? []).map((t) => t.target ?? null),
      scale: ${actor}.getRollData().scale?.soulknife ?? null };`);
  h.log(`Stealth modifier ${mod}; knack activity ${JSON.stringify(shape)}`);
  if (!Number.isFinite(mod)) { h.expect(false, "the Stealth modifier could not be read"); return; }

  const poolRef = `${actor}.items.get(${JSON.stringify(poolId)})`;
  const spent = () => h.script(`return ${poolRef}?.system.uses.spent ?? null;`);
  // One Stealth check against `dc`, not awaited: the engine's question comes once the roll is made; `take` answers it.
  const check = async (dc, take, tries) => {
    await h.script(`await ${poolRef}?.update({ "system.uses.spent": 0 }); return true;`);
    await h.pause(400);
    const t0 = await h.script("return Date.now();");
    await h.script(`${actor}.rollSkill({ skill: "${SKILL}", target: ${Number(dc)} }, { configure: false }); return true;`);
    const asked = await h.answer(take ? 1 : 0, tries);
    if (!asked) return { asked };
    let read = null;
    await h.until(async () => { read = await h.script(READ(t0, dc)); return Number.isFinite(read?.added); }, 20);
    await h.pause(1500);
    return { asked, ...read, spent: await spent() };
  };

  // A DC of the modifier plus 11: about half the checks miss it, and some of those are saved by the die. Repeated until both a
  // saved check and one that still fails have been seen.
  const dc = mod + 11;
  let offered = 0;
  let saved = null;
  let failed = null;
  for (let n = 1; n <= TRIES && !(saved && failed); n++) {
    const r = await check(dc, true, 12);
    if (!r.asked) continue;
    offered += 1;
    const ok = Number.isFinite(r.total) && Number.isFinite(r.added) ? (r.total + r.added >= dc) : null;
    h.log(`try ${n}: total ${r.total} + die ${r.added} vs DC ${dc}: ${ok === null ? "unread" : ok ? "saved" : "still failed"}, pool spent ${r.spent}`);
    if (ok === true && !saved) saved = r;
    if (ok === false && !failed) failed = r;
  }
  h.expect(offered > 0, "check 1: a proficient check that misses its DC offers the knack's die");
  h.expect(!!saved && saved.spent === 1, "check 2: a die that turns the check into a success keeps one Psionic Energy use spent");
  h.expect(!!failed && failed.spent === 0, "check 3: a die that leaves the check failed gives the Psionic Energy use back");

  // A DC the check cannot miss: nothing is asked.
  const easy = await check(mod + 1, false, 10);
  h.log(`check against DC ${mod + 1}: asked ${easy.asked}`);
  h.expect(!easy.asked, "check 4: a check that already succeeds brings no offer");
});
