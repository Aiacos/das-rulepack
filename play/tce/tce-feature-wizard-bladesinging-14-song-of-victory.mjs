// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./tce-feature-wizard-bladesinging-14-song-of-victory.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.dnd-tashas-cauldron.tcoe-character-options.Item.tcoeblaVictorySo";
// The book's Bladesong (its played scenario uses the same activity and effect).
const BLADESONG = "Compendium.dnd-tashas-cauldron.tcoe-character-options.Item.tcoeblaBladesong";
const INVOKE = "vwSuAkCkrrXnTIim";
const SONG_EFFECT = "Fw1uZD1bAT2jtg0r";
// A simple melee weapon of the SRD 2024 (dnd5e equipment24), lent to the caster for the run.
const CLUB = "Compendium.dnd5e.equipment24.Item.phbwepClub000000";
const FOE = "mmBanditCaptain0";
// The engine marks a bonus part with the key of its declaration: the identifier the rule is registered under (this one, or
// its edition-scoped form, which ends the same way).
const IDENTIFIER = "song-of-victory";
// A page script: the damage messages a token has spoken so far, each with its rolls (total, type, the engine's bonus mark).
const DAMAGE = (tokenId) => `return game.messages.contents
  .filter((x) => x.type === "damage" && x.speaker?.token === ${JSON.stringify(tokenId)})
  .map((m) => (m.rolls ?? []).map((r) => ({ total: r.total, type: r.options?.type ?? null,
    bonus: r.options?.["dnd5e-combat"]?.bonusPart ?? null })));`;

// covers: a club hit before Bladesong gets no extra part; with Bladesong on, a hit gets one extra part equal to the
// Intelligence modifier (4 at Intelligence 18), and at Intelligence 8 the part is the minimum of 1.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const caster = await h.caster();
  // Beside the caster: a club reaches 5 feet.
  const foe = await h.target(FOE, "Lanceur");
  if (!caster || !foe) { h.expect(false, "the creatures could not be placed"); return; }
  const actor = h.actorOf(caster);
  await h.give(caster, ITEM);
  const songId = await h.give(caster, BLADESONG);
  const clubId = await ctx.ensureItem(caster, CLUB, { system: { equipped: true, proficient: 1 }, byUuid: true });
  await h.pause(1000);
  const attackId = await h.script(`return ${actor}?.items.get(${JSON.stringify(clubId)})`
    + `?.system.activities.find((a) => a.type === "attack")?.id ?? null;`);
  const songName = await h.script(`return ${actor}.items.get(${JSON.stringify(songId)})?.effects.get(${JSON.stringify(SONG_EFFECT)})?.name ?? null;`);
  h.log(`club attack ${attackId}, Bladesong effect ${songName}`);
  if (!attackId || !songName) { h.expect(false, "the club's attack or the Bladesong effect could not be found"); return; }

  // The caster's Intelligence set for the run, put back at the end.
  const was = await h.script(`return ${actor}.system.abilities.int.value;`);
  ctx.restore(() => h.script(`await ${actor}.update({ "system.abilities.int.value": ${Number(was) || 10} }); return true;`)
    .catch(() => {}));
  const setInt = (n) => h.script(`await ${actor}.update({ "system.abilities.int.value": ${Number(n)} }); return true;`);

  const songParts = (rolls) => (rolls ?? []).filter((r) => String(r.bonus ?? "").endsWith(IDENTIFIER));
  // Club swings (no use spent) until one hits; the damage rolls of that hit are handed back, or null.
  const swingUntilHit = async () => {
    const swing = { caster, itemId: clubId, activityId: attackId, targets: [foe], consume: false };
    for (let n = 0; n < 20; n++) {
      await h.setHp(foe, 60);
      await h.pause(400);
      const seen = ((await h.script(DAMAGE(caster.id))) ?? []).length;
      const done = await h.use(swing);
      if (!["hit", "crit"].includes(done.outcome(foe))) continue;
      await h.until(async () => ((await h.script(DAMAGE(caster.id))) ?? []).length > seen, 10);
      await h.pause(800);
      return ((await h.script(DAMAGE(caster.id))) ?? []).slice(seen).flat();
    }
    return null;
  };

  // Check 1: no Bladesong yet — a hit carries no part from the feature.
  await setInt(18);
  await h.pause(500);
  const plain = await swingUntilHit();
  h.log(`hit without Bladesong: ${JSON.stringify(plain)}`);
  h.expect(!!plain && plain.length > 0 && songParts(plain).length === 0, "check 1: without Bladesong a club hit gets no extra part");

  // Check 2: Bladesong invoked (no use spent), its effect on the wizard.
  const placed = await h.fresh(caster);
  const song = async () => (await placed()).filter((e) => e.name === songName || String(e?.origin ?? "").includes(`Item.${songId}`));
  ctx.restore(async () => {
    for (const e of await song()) {
      await h.script(`await ${actor}.effects.get(${JSON.stringify(e?._id ?? e?.id)})?.delete(); return true;`).catch(() => {});
    }
  });
  const used = await ctx.use({ tokenId: caster.id, itemId: songId, activityId: INVOKE, targetTokenIds: [], consume: false });
  if (used?.usageMessageId) await ctx.settle(used.usageMessageId).catch(() => null);
  const on = await h.until(async () => (await song()).length === 1, 16);
  h.expect(on, "check 2: Bladesong's effect is on the wizard");
  if (!on) return;

  // Check 3: with Bladesong on and Intelligence 18, a hit gets one extra part of 4, of the club's type.
  const sung = await swingUntilHit();
  h.log(`hit with Bladesong, Intelligence 18: ${JSON.stringify(sung)}`);
  const parts = songParts(sung);
  h.expect(parts.length === 1 && parts[0].total === 4 && parts[0].type === "bludgeoning",
    "check 3: with Bladesong on, a club hit gets one extra bludgeoning part equal to the Intelligence modifier (4)");

  // Check 4: Intelligence 8 (a modifier of -1): the part is the minimum of 1.
  await setInt(8);
  await h.pause(800);
  const low = await swingUntilHit();
  h.log(`hit with Bladesong, Intelligence 8: ${JSON.stringify(low)}`);
  const lowParts = songParts(low);
  h.expect(lowParts.length === 1 && lowParts[0].total === 1, "check 4: at Intelligence 8 the extra part is the minimum of 1");
});
