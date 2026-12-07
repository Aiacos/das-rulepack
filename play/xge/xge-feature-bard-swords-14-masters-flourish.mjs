// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./xge-feature-bard-swords-14-masters-flourish.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.world.ddb-base-world-ddb-classes.Item.v6LMWUE6lxjVjbtx";
const BOW = "Compendium.dnd-players-handbook.equipment.Item.phbwepLongbow000";
const FOE = "mmBanditCaptain0";
const MODULE_ID = "dnd5e-combat";

// covers: with no Bardic Inspiration lent, a longbow hit on the bard's turn offers the feature; taken, a d6 is added
// to the hit's damage as piercing; a second hit in the same turn offers it no more.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const bard = await h.caster();
  const foe = await h.target(FOE);
  if (!bard || !foe) { h.expect(false, "the creatures could not be placed"); return; }
  const actor = h.actorOf(bard);

  const itemId = await h.give(bard, ITEM);
  const bowId = await h.give(bard, BOW);
  await h.setHp(foe, 100);
  const wasEquipped = await h.script(`const i = ${actor}.items.get(${JSON.stringify(bowId)});
    const was = i.system.equipped === true; await i.update({ "system.equipped": true }); return was;`);
  ctx.restore(() => h.script(`await ${actor}.items.get(${JSON.stringify(bowId)})?.update({ "system.equipped": ${wasEquipped === true} });
    return true;`).catch(() => {}));
  const arrows = await h.script(`const [it] = await ${actor}.createEmbeddedDocuments("Item", [{ name: "Test Arrows (masters-flourish)",
    type: "consumable", system: { type: { value: "ammo", subtype: "arrow" }, quantity: 60 } }]); return it.id;`);
  if (!arrows) { h.expect(false, "the test arrows could not be made"); return; }
  ctx.restore(() => h.script(`await ${actor}.items.get(${JSON.stringify(arrows)})?.delete(); return true;`).catch(() => {}));
  await h.pause(1000);

  // The feature's name, read from the lent item: the engine's offer is labelled with it.
  const name = await h.script(`return ${actor}.items.get(${JSON.stringify(itemId)})?.name ?? null;`);
  const inspiration = await h.script(`return ${actor}.items.filter((i) => i.system.identifier === "bardic-inspiration").length;`);
  h.log(`feature ${name}, Bardic Inspiration items on the bard: ${inspiration}`);
  if (!name) { h.expect(false, "the lent feature could not be read"); return; }

  if (!(await h.combat(bard, foe))) return;

  // Longbow shots until one hits; the offer window, when it opens, is answered with the feature (`take`) or "none".
  const shoot = async (take) => {
    for (let n = 1; n <= 20; n++) {
      await h.setHp(foe, 100);
      const mark = (await ctx.engineLog()).length;
      const from = await ctx.lastMessageId();
      const running = ctx.use({ tokenId: bard.id, itemId: bowId, activityType: "attack", targetTokenIds: [foe.id],
        usageConfig: { [MODULE_ID]: { ammunition: arrows } } }).catch((e) => ({ error: e.message }));
      let seen = null;
      for (const stop = Date.now() + 20000; Date.now() < stop;) {
        const r = await ctx.call("list-dialogs", { dialogsOnly: true, waitMs: 800 }).catch(() => null);
        const open = (r?.windows ?? []).find((w) => (w.buttons ?? []).some((b) => b.label === name)) ?? null;
        if (open) {
          seen = (open.buttons ?? []).map((b) => b.label);
          const b = take ? (open.buttons ?? []).find((x) => x.label === name && String(x.action ?? "").startsWith("smite")) : null;
          await ctx.call("answer-dialog", { id: open.id, button: b ? b.action : "none" }).catch(() => {});
          break;
        }
        // A miss ends the wait at once; after a hit the wait goes on (the window opens at the damage roll), 20 seconds at most.
        const lines = (await ctx.engineLog()).slice(mark);
        if (!lines.some((l) => /attack \d+ .*: hit/.test(l)) && lines.some((l) => /: miss|action resolved/.test(l))) {
          await h.pause(2500);
          const last = await ctx.call("list-dialogs", { dialogsOnly: true, waitMs: 800 }).catch(() => null);
          if (!(last?.windows ?? []).some((w) => (w.buttons ?? []).some((b) => b.label === name))) break;
        }
      }
      await running;
      await h.pause(3000);
      const hit = (await ctx.engineLog()).slice(mark).some((l) => /attack \d+ .*: hit/.test(l));
      h.log(`shot ${n}: ${hit ? "hit" : "miss"}, offer window ${seen ? `[${seen.join(", ")}]` : "none"}`);
      if (hit) return { seen, from };
    }
    return null;
  };

  const first = await shoot(true);
  h.expect(!!first?.seen, "check 1: a weapon hit on the bard's turn offers the feature, with no Bardic Inspiration item lent");

  const rolls = first ? ((await h.script(`const all = game.messages.contents;
    const i = all.findIndex((m) => m.id === ${JSON.stringify(first.from)});
    return all.slice(i + 1).flatMap((m) => (m.rolls ?? []).filter((r) => r.options?.type || r.options?.types)
      .map((r) => ({ formula: r.formula, type: r.options?.type ?? (r.options?.types ?? [])[0] ?? null })));`)) ?? []) : [];
  const dice = rolls.filter((r) => r.type === "piercing").flatMap((r) => String(r.formula).match(/\d*d\d+/g) ?? []);
  h.log(`damage after the hit: ${rolls.map((r) => `${r.formula} ${r.type}`).join(" | ") || "none"}`);
  h.expect(dice.length >= 2 && dice.some((d) => /^1?d6$/.test(d)), "check 2: taken, a d6 is added to the hit's damage as piercing");

  const second = await shoot(false);
  h.expect(!!second && !second.seen, "check 3: a second hit in the same turn does not offer the feature again");
});
