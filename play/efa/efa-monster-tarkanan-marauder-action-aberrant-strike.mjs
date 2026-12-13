// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./efa-monster-tarkanan-marauder-action-aberrant-strike.json", { with: { type: "json" } })).default;
// The marauder is placed from its compendium actor; Aberrant Strike is its own embedded weapon (the id at the end of
// Compendium.dnd-forge-artificer.actors.Actor.efaTarkananMarau.Item.SNtQY1dNTtNEURuq), used on the placed actor.
const CREATURE = "Compendium.dnd-forge-artificer.actors.Actor.efaTarkananMarau";
const ITEM = "SNtQY1dNTtNEURuq";
const ATTACK = "Mqcrtv1HOOqV7ITN";
const FOE = "mmBanditCaptain0";

// covers: on a hit of the marauder's strike the engine's on-hit window offers the item's force activity; taken, its 6d6 join
// the hit's damage. Without the rule no window offers it and check 1 fails. The attack is repeated until it hits.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const cast = await h.cast({ marauder: CREATURE }, { near: "Lanceur", disposition: -1 });
  const marauder = cast?.marauder;
  const others = marauder ? await h.cast({ foe: FOE }, { near: "Cible", disposition: 1 }) : null;
  const foe = others?.foe;
  if (!marauder || !foe) { h.expect(false, "the creatures could not be placed"); return; }
  await h.pause(1000);

  // The foe moved to the first free square touching the marauder's space (the strike reaches 5 feet).
  const near = await h.script(`const scene = canvas.scene; const g = scene.grid.size;
    const q = scene.tokens.get(${JSON.stringify(marauder.id)}); const t = scene.tokens.get(${JSON.stringify(foe.id)});
    if (!q || !t) return null;
    const w = q.width ?? 1, hh = q.height ?? 1; const tw = t.width ?? 1, th = t.height ?? 1;
    const rect = scene.dimensions.sceneRect;
    const busy = (x, y) => scene.tokens.some((o) => (o.id !== t.id) && (x < o.x + (o.width ?? 1) * g) && (x + tw * g > o.x)
      && (y < o.y + (o.height ?? 1) * g) && (y + th * g > o.y));
    const cells = [];
    for (const dy of [0, -1, hh]) for (const dx of [w, -tw, 0]) cells.push([dx, dy]);
    for (let dx = -tw; dx <= w; dx++) for (const dy of [-th, hh]) cells.push([dx, dy]);
    for (const [dx, dy] of cells) {
      const x = q.x + dx * g, y = q.y + dy * g;
      if ((x < rect.x) || (y < rect.y) || (x + tw * g > rect.x + rect.width) || (y + th * g > rect.y + rect.height) || busy(x, y)) continue;
      await t.update({ x, y }, { animate: false });
      return { dx, dy };
    }
    return null;`);
  if (!near) { h.expect(false, "no free square next to the marauder"); return; }
  await h.pause(800);
  h.log(`foe at ${JSON.stringify(near)}; engine entry: ${JSON.stringify(await h.script(`const i = ${h.actorOf(marauder)}?.items.get(${JSON.stringify(ITEM)});
    const of = i ? game.modules.get("dnd5e-combat").api.content.of(i) : null;
    return of ? { identifier: of.identifier, keys: Object.keys(of.entry ?? {}) } : null;`))}`);

  // The engine's on-hit window, read on the page by its class: the foe's own reaction window is declined first; in the on-hit
  // window the button naming the strike is pressed. What the window offered is handed back.
  const take = async (ms = 30000) => {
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
          const b = buttons.find((x) => /^smite/.test(x.dataset.action) && /Aberrant Strike/i.test(x.textContent));
          if (b) { b.click(); return { labels }; }
          return { labels, declined: true };
        }
        return null;`).catch(() => null);
      if (r?.declined) { h.log(`an on-hit window without the strike: [${r.labels.join(", ")}]`); return null; }
      if (r) return r;
      await h.pause(400);
    }
    return null;
  };

  // The strike again until it hits (15 tries at most): the attack roll is random.
  let seen = null;
  for (let n = 0; n < 15 && !seen; n++) {
    await h.setHp(foe, 200);
    const since = await ctx.lastMessageId();
    const u = await ctx.use({ tokenId: marauder.id, itemId: ITEM, activityId: ATTACK, targetTokenIds: [foe.id],
      usageConfig: { "dnd5e-combat": { autoReact: false } } });
    const asked = await take();
    const r = await ctx.settle(u.usageMessageId, { timeoutMs: 45000 }).catch(() => null);
    const hit = (r?.targets ?? []).some((t) => t.hit === true);
    if (!hit) continue;
    await h.pause(4000);
    const msgs = await ctx.messagesSince(since);
    seen = { asked, damage: msgs.filter((m) => m.type === "damage") };
  }
  if (!seen) { h.expect(false, "the marauder never hit the foe (15 tries at most)"); return; }
  const rolls = seen.damage.flatMap((m) => (m.rolls ?? []).map((x) => String(x.formula)));
  h.log(`offered: ${(seen.asked?.labels ?? []).join(", ")} — damage rolls: ${rolls.join(" | ")}`);
  h.expect(!!seen.asked, "check 1: on the hit the engine's window offers the strike's force dice");
  h.expect(rolls.some((f) => /\b6d6\b/.test(f)), "check 2: the item's own 6d6 roll joins the hit's damage");
});
