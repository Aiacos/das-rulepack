// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./xge-feature-monk-kensei-6-one-with-the-blade.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.world.ddb-base-world-ddb-classes.Item.Xt2egUEsBthoh4Id";
const BOW = "Compendium.dnd-players-handbook.equipment.Item.phbwepLongbow000";
const FOE = "mmBanditCaptain0";
const MODULE_ID = "dnd5e-combat";
// An item of the DDB Importer's world compendiums found by its identifier (and type): the monk class, and the Ki feature whose
// uses pay the rule.
const FIND = (identifier, type) => `for (const pack of game.packs.filter((p) => p.collection.startsWith("world.ddb"))) {
    const index = await pack.getIndex({ fields: ["system.identifier"] });
    const hit = index.find((e) => e.type === ${JSON.stringify(type)} && e.system?.identifier === ${JSON.stringify(identifier)});
    if (hit) return hit.uuid;
  } return null;`;

// covers: a longbow hit on the monk's turn offers the feature; taken, one Ki use is spent and the Martial Arts die of the
// monk's level is added as piercing; a second hit in the same turn offers it no more.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const monk = await h.caster();
  const foe = await h.target(FOE);
  if (!monk || !foe) { h.expect(false, "the creatures could not be placed"); return; }
  const actor = h.actorOf(monk);

  // Five monk levels when the compendium has the class (Martial Arts die d6), the Ki feature with five uses, the kensei
  // feature, and a held longbow with arrows.
  const monkClass = await h.script(FIND("monk", "class"));
  if (monkClass) await ctx.ensureItem(monk, monkClass, { system: { levels: 5 } });
  const kiUuid = await h.script(FIND("ki", "feat"));
  h.log(`monk class ${monkClass}, Ki feature ${kiUuid}`);
  h.expect(!!kiUuid, "check 1: the DDB Importer compendiums hold a Ki feature of identifier ki (what the rule's payment names)");
  if (!kiUuid) return;
  const kiId = await h.give(monk, kiUuid);
  await h.pause(800);
  await h.script(`await ${actor}.items.get(${JSON.stringify(kiId)})?.update({ "system.uses.max": "5", "system.uses.spent": 0 });
    return true;`);
  const itemId = await h.give(monk, ITEM);
  const bowId = await h.give(monk, BOW);
  await h.setHp(foe, 100);
  const wasEquipped = await h.script(`const i = ${actor}.items.get(${JSON.stringify(bowId)});
    const was = i.system.equipped === true; await i.update({ "system.equipped": true }); return was;`);
  ctx.restore(() => h.script(`await ${actor}.items.get(${JSON.stringify(bowId)})?.update({ "system.equipped": ${wasEquipped === true} });
    return true;`).catch(() => {}));
  const arrows = await h.script(`const [it] = await ${actor}.createEmbeddedDocuments("Item", [{ name: "Test Arrows (one-with-the-blade)",
    type: "consumable", system: { type: { value: "ammo", subtype: "arrow" }, quantity: 60 } }]); return it.id;`);
  if (!arrows) { h.expect(false, "the test arrows could not be made"); return; }
  ctx.restore(() => h.script(`await ${actor}.items.get(${JSON.stringify(arrows)})?.delete(); return true;`).catch(() => {}));
  await h.pause(1000);

  // The feature's name (the engine's offer is labelled with it), and the Martial Arts die the monk's level gives.
  const name = await h.script(`return ${actor}.items.get(${JSON.stringify(itemId)})?.name ?? null;`);
  const levels = Number(await h.script(`return ${actor}.getRollData()?.classes?.monk?.levels ?? 0;`)) || 0;
  const faces = 4 + 2 * (levels >= 5) + 2 * (levels >= 11) + 2 * (levels >= 17);
  h.log(`feature ${name}, monk levels ${levels}, Martial Arts die d${faces}`);
  if (!name) { h.expect(false, "the lent feature could not be read"); return; }
  const spent = () => h.script(`return ${actor}.items.get(${JSON.stringify(kiId)})?.system.uses.spent ?? null;`);

  if (!(await h.combat(monk, foe))) return;

  // Longbow shots until one hits; the offer window, when it opens, is answered with the feature (`take`) or "none".
  const offered = (w) => (w.buttons ?? []).some((b) => String(b.label ?? "").includes(name));
  const shoot = async (take) => {
    for (let n = 1; n <= 20; n++) {
      await h.setHp(foe, 100);
      const mark = (await ctx.engineLog()).length;
      const from = await ctx.lastMessageId();
      const running = ctx.use({ tokenId: monk.id, itemId: bowId, activityType: "attack", targetTokenIds: [foe.id],
        usageConfig: { [MODULE_ID]: { ammunition: arrows } } }).catch((e) => ({ error: e.message }));
      let seen = null;
      for (const stop = Date.now() + 20000; Date.now() < stop;) {
        const r = await ctx.call("list-dialogs", { dialogsOnly: true, waitMs: 800 }).catch(() => null);
        const open = (r?.windows ?? []).find(offered) ?? null;
        if (open) {
          seen = (open.buttons ?? []).map((b) => b.label);
          const b = take ? (open.buttons ?? []).find((x) => String(x.label ?? "").includes(name)
            && String(x.action ?? "").startsWith("smite")) : null;
          await ctx.call("answer-dialog", { id: open.id, button: b ? b.action : "none" }).catch(() => {});
          break;
        }
        // A miss ends the wait at once; after a hit the wait goes on (the window opens at the damage roll), 20 seconds at most.
        const lines = (await ctx.engineLog()).slice(mark);
        if (!lines.some((l) => /attack \d+ .*: hit/.test(l)) && lines.some((l) => /: miss|action resolved/.test(l))) {
          await h.pause(2500);
          const last = await ctx.call("list-dialogs", { dialogsOnly: true, waitMs: 800 }).catch(() => null);
          if (!(last?.windows ?? []).some(offered)) break;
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

  const before = await spent();
  const first = await shoot(true);
  h.expect(!!first?.seen, "check 2: a longbow hit on the monk's turn offers the feature");
  const after = await spent();
  h.log(`Ki spent ${before} -> ${after}`);
  h.expect(Number.isFinite(before) && after === before + 1, "check 3: taking it spends one Ki use");

  // The damage rolls posted after that hit: their types and the faces of their dice.
  const rolls = first ? ((await h.script(`const all = game.messages.contents;
    const i = all.findIndex((m) => m.id === ${JSON.stringify(first.from)});
    return all.slice(i + 1).flatMap((m) => (m.rolls ?? []).filter((r) => r.options?.type || r.options?.types)
      .map((r) => ({ formula: r.formula, type: r.options?.type ?? (r.options?.types ?? [])[0] ?? null,
        faces: (r.dice ?? []).map((d) => d.faces) })));`)) ?? []) : [];
  const piercing = rolls.filter((r) => r.type === "piercing");
  const dice = piercing.flatMap((r) => r.faces ?? []);
  h.log(`damage after the hit: ${rolls.map((r) => `${r.formula} ${r.type} [d${(r.faces ?? []).join(",d")}]`).join(" | ") || "none"}`);
  h.expect(dice.length >= 2 && dice.includes(faces),
    `check 4: taken, the d${faces} Martial Arts die is added to the hit's damage as piercing`);

  const second = await shoot(false);
  h.expect(!!second && !second.seen, "check 5: a second hit in the same turn does not offer the feature again");
});
