// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./tce-feature-artificer-battle-smith-9-arcane-jolt.json", { with: { type: "json" } })).default;
// An Unarmed Strike (dnd5e 2024 Player's Handbook) for the artificer's attack: one attack roll, settled by the engine.
const STRIKE = "Compendium.dnd-players-handbook.classes.Item.phbmnkUnarmedStr";
const JOLT = "Compendium.dnd-tashas-cauldron.tcoe-character-options.Item.tcoebatArcaneJol";
// The class and subclass the item's damage reads its dice from (@scale.battle-smith.jolt), lent for the run.
const ARTIFICER = "Compendium.dnd-tashas-cauldron.tcoe-character-options.Item.tcoeArtificer000";
const BATTLE_SMITH = "Compendium.dnd-tashas-cauldron.tcoe-character-options.Item.tcoeBattleSmith0";

// covers: on a hit the engine offers the feature; taken, one use is spent and its force dice join the strike's damage.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const artificer = await h.caster();
  // Beside the artificer: an Unarmed Strike reaches 5 feet.
  const target = await h.target("mmBanditCaptain0", "Lanceur");
  if (!target) return;
  await ctx.ensureItem(artificer, ARTIFICER, { system: { levels: 9 } });
  await h.give(artificer, BATTLE_SMITH);
  const strikeId = await h.give(artificer, STRIKE);
  const joltId = await h.give(artificer, JOLT);
  await h.pause(1500);
  h.log(`lent item: ${JSON.stringify(await h.script(`const i = ${h.actorOf(artificer)}?.items.get(${JSON.stringify(joltId)});
    const of = game.modules.get("dnd5e-combat").api.content.of(i);
    return { source: i?._stats?.compendiumSource ?? null, own: i?.system.identifier, engine: of?.identifier, keys: Object.keys(of?.entry ?? {}) };`))}`);
  const uses = () => h.script(`const i = ${h.actorOf(artificer)}?.items.get(${JSON.stringify(joltId)});
    return i ? { spent: i.system.uses.spent, max: i.system.uses.max } : null;`);
  const known = async () => (await ctx.call("list-dialogs", {})).windows.map((w) => w.id);
  // The engine's on-hit window: the button that names the feature is pressed; what the window offered is handed back.
  const take = async (ids, ms = 30000) => {
    // Read on the page itself: the engine's own windows, by their class. The target's reaction window is declined and the
    // wait goes on (the on-hit window comes after it); in the on-hit window the feature's button is pressed.
    for (const stop = Date.now() + ms; Date.now() < stop;) {
      const r = await h.script(`for (const app of foundry.applications.instances.values()) {
          const cls = app.options?.classes ?? [];
          if (!app.rendered || !app.element) continue;
          const buttons = [...app.element.querySelectorAll("button[data-action]")];
          if (cls.includes("dnd5e-combat-reaction")) {
            buttons.find((b) => /Do not react/i.test(b.textContent))?.click();
            continue;
          }
          if (!cls.includes("dnd5e-combat-smite")) continue;
          const labels = buttons.map((b) => b.textContent.trim()).filter(Boolean);
          const b = buttons.find((x) => /^smite/.test(x.dataset.action) && /Arcane Jolt/i.test(x.textContent));
          if (b) { b.click(); return { labels }; }
          return { labels, declined: true };
        }
        return null;`).catch(() => null);
      if (r?.declined) { h.log(`an on-hit window without the feature: [${r.labels.join(", ")}]`); return null; }
      if (r) return r;
      await h.pause(400);
    }
    return null;
  };

  // The strike again until it hits (15 tries at most): the attack roll is random.
  let seen = null;
  for (let n = 0; n < 15 && !seen; n++) {
    await h.setHp(target, 200);
    const before = await uses();
    const ids = await known();
    const since = await ctx.lastMessageId();
    const u = await ctx.use({ tokenId: artificer.id, itemId: strikeId, activityType: "attack", targetTokenIds: [target.id],
      usageConfig: { "dnd5e-combat": { autoReact: false } } });
    const asked = await take(ids);
    if (!asked) h.log(`no window: use ${JSON.stringify(u)?.slice(0, 300)}; all ${JSON.stringify((await ctx.call("list-dialogs", {})).windows.map((w) => w.title ?? w.id)).slice(0, 300)}`);
    if (asked?.declined) break;
    const r = await ctx.settle(u.usageMessageId, { timeoutMs: 45000 }).catch(() => null);
    const hit = (r?.targets ?? []).some((t) => t.hit === true);
    if (!hit) continue;
    await h.pause(4000);
    const msgs = await ctx.messagesSince(since);
    seen = { asked, before, after: await uses(), damage: msgs.filter((m) => m.type === "damage") };
  }
  if (!seen) { h.expect(false, "the artificer never hit the target (15 tries at most)"); return; }
  const rolls = seen.damage.flatMap((m) => (m.rolls ?? []).map((x) => String(x.formula)));
  h.log(`offered: ${(seen.asked?.labels ?? []).join(", ")} — uses ${JSON.stringify(seen.before)} → ${JSON.stringify(seen.after)}`
    + ` — damage rolls: ${rolls.join(" | ")}`);
  h.expect(!!seen.asked, "check 1: on the hit the engine's window offers the feature");
  h.expect(seen.after?.spent === (seen.before?.spent ?? 0) + 1, "check 2: taking it spends one use of the feature");
  // The item's damage activity rolls d6 force dice (2d6 in its data).
  h.expect(rolls.length >= 2 && rolls.slice(1).some((f) => /^\d+d6\b/.test(f)),
    "check 3: the feature's own d6 roll is added to the strike's damage");
});
