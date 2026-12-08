// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./tce-feature-monk-mercy-3-hand-of-harm.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.dnd-tashas-cauldron.tcoe-character-options.Item.tcoemerHarmHand0";
// The Ki feature the item's own activity names as what it consumes: the rule's payment is its identifier.
const KI = "Compendium.dnd5e.classfeatures.Item.10b6z2W1txNkrGP7";
const STRIKE = "Compendium.dnd-players-handbook.classes.Item.phbmnkUnarmedStr";
const PHB_MONK = "Compendium.dnd-players-handbook.classes.Item.phbmnkMonk000000";
const FOE = "mmBanditCaptain0";
// The monk class of the system's own classes compendium, found by its identifier (its scale values feed the item's formula).
const FIND_MONK = `const pack = game.packs.get("dnd5e.classes"); if (!pack) return null;
  const index = await pack.getIndex({ fields: ["system.identifier"] });
  return index.find((e) => e.type === "class" && e.system?.identifier === "monk")?.uuid ?? null;`;

// covers: an unarmed hit on the monk's turn offers the feature; taken, one Ki use is spent and a Necrotic roll with dice is added;
// a second hit in the same turn offers it no more.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const monk = await h.caster();
  // Beside the monk: an unarmed strike reaches 5 feet.
  const foe = await h.target(FOE, "Lanceur");
  if (!monk || !foe) { h.expect(false, "the creatures could not be placed"); return; }
  const actor = h.actorOf(monk);

  // Five monk levels (the Martial Arts die scales with them), the Ki feature with five uses, the strike and the feature.
  const monkClass = (await h.script(FIND_MONK)) ?? PHB_MONK;
  await ctx.ensureItem(monk, monkClass, { system: { levels: 5 } });
  const kiId = await h.give(monk, KI);
  await h.pause(800);
  const kiIdentifier = await h.script(`const i = ${actor}.items.get(${JSON.stringify(kiId)});
    await i?.update({ "system.uses.max": "5", "system.uses.spent": 0 }); return i?.system.identifier ?? null;`);
  h.log(`monk class ${monkClass}, Ki feature identifier ${kiIdentifier}`);
  h.expect(kiIdentifier === "monks-focus", "check 1: the Ki feature the item consumes carries the identifier the rule's payment names");
  const strikeId = await h.give(monk, STRIKE);
  const itemId = await h.give(monk, ITEM);
  await h.pause(1500);
  const name = await h.script(`return ${actor}.items.get(${JSON.stringify(itemId)})?.name ?? null;`);
  if (!name) { h.expect(false, "the lent feature could not be read"); return; }
  const spent = () => h.script(`return ${actor}.items.get(${JSON.stringify(kiId)})?.system.uses.spent ?? null;`);

  if (!(await h.combat(monk, foe))) return;

  // Unarmed strikes until one hits; the offer window, when it opens, is answered with the feature (`take`) or "none".
  const offered = (w) => (w.buttons ?? []).some((b) => String(b.label ?? "").includes(name));
  const strike = async (take) => {
    for (let n = 1; n <= 20; n++) {
      await h.setHp(foe, 100);
      const mark = (await ctx.engineLog()).length;
      const from = await ctx.lastMessageId();
      const running = ctx.use({ tokenId: monk.id, itemId: strikeId, activityType: "attack", targetTokenIds: [foe.id] })
        .catch((e) => ({ error: e.message }));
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
      h.log(`strike ${n}: ${hit ? "hit" : "miss"}, offer window ${seen ? `[${seen.join(", ")}]` : "none"}`);
      if (hit) return { seen, from };
    }
    return null;
  };

  const before = await spent();
  const first = await strike(true);
  h.expect(!!first?.seen, "check 2: an unarmed hit on the monk's turn offers the feature");
  const after = await spent();
  h.log(`Ki spent ${before} -> ${after}`);
  h.expect(Number.isFinite(before) && after === before + 1, "check 3: taking it spends one Ki use");

  // The damage rolls posted after that hit: their types and the faces of their dice.
  const rolls = first ? ((await h.script(`const all = game.messages.contents;
    const i = all.findIndex((m) => m.id === ${JSON.stringify(first.from)});
    return all.slice(i + 1).flatMap((m) => (m.rolls ?? []).filter((r) => r.options?.type || r.options?.types)
      .map((r) => ({ formula: r.formula, type: r.options?.type ?? (r.options?.types ?? [])[0] ?? null,
        faces: (r.dice ?? []).map((d) => d.faces) })));`)) ?? []) : [];
  h.log(`damage after the hit: ${rolls.map((r) => `${r.formula} ${r.type} [d${(r.faces ?? []).join(",d")}]`).join(" | ") || "none"}`);
  const necrotic = rolls.filter((r) => r.type === "necrotic");
  h.expect(necrotic.some((r) => (r.faces ?? []).some((f) => f > 0)),
    "check 4: taken, a Necrotic roll with dice (the item's own damage) is added to the hit's damage");

  const second = await strike(false);
  h.expect(!!second && !second.seen, "check 5: a second hit in the same turn does not offer the feature again");
});
