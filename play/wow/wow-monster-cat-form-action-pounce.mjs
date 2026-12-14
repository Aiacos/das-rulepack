// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./wow-monster-cat-form-action-pounce.json", { with: { type: "json" } })).default;
// The Cat Form is placed from its compendium actor; Pounce is its own embedded weapon (the id at the end of
// Compendium.dnd-world-warcraft.actors.Actor.wowCatFormP40sJ8.Item.tS2jrYz3iwuNfgcj), used on the placed actor.
const CREATURE = "Compendium.dnd-world-warcraft.actors.Actor.wowCatFormP40sJ8";
const ITEM = "tS2jrYz3iwuNfgcj";
const ATTACK = "rhGGuAJUZjdhbkCu";
// A Medium foe: the knock-down holds against Large or smaller.
const FOE = "mmBanditCaptain0";

// covers: on a hit of Pounce the engine's on-hit window offers the feature; taken, a Medium foe is knocked Prone. Without the
// rule no window offers it and both checks fail. The attack is repeated until it hits.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const cast = await h.cast({ cat: CREATURE }, { near: "Lanceur", disposition: -1 });
  const cat = cast?.cat;
  const others = cat ? await h.cast({ foe: FOE }, { near: "Cible", disposition: 1 }) : null;
  const foe = others?.foe;
  if (!cat || !foe) { h.expect(false, "the creatures could not be placed"); return; }
  await h.pause(1000);

  // The foe moved to the first free square touching the cat's space (the attack reaches 5 feet).
  const near = await h.script(`const scene = canvas.scene; const g = scene.grid.size;
    const q = scene.tokens.get(${JSON.stringify(cat.id)}); const t = scene.tokens.get(${JSON.stringify(foe.id)});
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
  if (!near) { h.expect(false, "no free square next to the cat"); return; }
  await h.pause(800);
  // A form statblock may carry a hit point maximum of 0: the cat's maximum is raised for the run so it can act.
  await h.script(`const a = ${h.actorOf(cat)}; if ((a?.system?.attributes?.hp?.max ?? 0) < 80)`
    + ` await a.update({ "system.attributes.hp.max": 80 }); await a.update({ "system.attributes.hp.value": 80 }); return true;`);
  h.log(`foe at ${JSON.stringify(near)}; engine entry: ${JSON.stringify(await h.script(`const i = ${h.actorOf(cat)}?.items.get(${JSON.stringify(ITEM)});
    const of = i ? game.modules.get("dnd5e-combat").api.content.of(i) : null;
    return of ? { identifier: of.identifier, keys: Object.keys(of.entry ?? {}) } : null;`))}`);
  const prone = { tokenId: foe.id, statusId: "prone" };
  await ctx.call("set-status", { ...prone, active: false }).catch(() => {});
  ctx.restore(() => ctx.call("set-status", { ...prone, active: false }).catch(() => {}));

  // The engine's on-hit window, read on the page by its class: the foe's own reaction window is declined first; in the on-hit
  // window the button naming Pounce is pressed. What the window offered is handed back.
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
          const b = buttons.find((x) => /^smite/.test(x.dataset.action) && /Pounce/i.test(x.textContent));
          if (b) { b.click(); return { labels }; }
          return { labels, declined: true };
        }
        return null;`).catch(() => null);
      if (r?.declined) { h.log(`an on-hit window without Pounce: [${r.labels.join(", ")}]`); return null; }
      if (r) return r;
      await h.pause(400);
    }
    return null;
  };

  // The attack again until it hits (15 tries at most): the attack roll is random.
  let seen = null;
  for (let n = 0; n < 15 && !seen; n++) {
    await h.setHp(foe, 200);
    const since = await ctx.lastMessageId();
    const u = await ctx.use({ tokenId: cat.id, itemId: ITEM, activityId: ATTACK, targetTokenIds: [foe.id],
      usageConfig: { "dnd5e-combat": { autoReact: false } } });
    const asked = await take();
    const r = await ctx.settle(u.usageMessageId, { timeoutMs: 45000 }).catch(() => null);
    const hit = (r?.targets ?? []).some((t) => t.hit === true);
    if (!hit) continue;
    await h.pause(3000);
    const msgs = await ctx.messagesSince(since);
    seen = { asked, damage: msgs.filter((m) => m.type === "damage") };
  }
  if (!seen) { h.expect(false, "the cat never hit the foe (15 tries at most)"); return; }
  const rolls = seen.damage.flatMap((m) => (m.rolls ?? []).map((x) => String(x.formula)));
  h.log(`offered: ${(seen.asked?.labels ?? []).join(", ")} — damage rolls: ${rolls.join(" | ")}`);
  h.expect(!!seen.asked, "check 1: on the hit the engine's window offers Pounce");
  const down = await h.until(() => h.hasStatus(foe, "prone"), 12);
  h.expect(down, "check 2: taken, the Medium foe is Prone");
});
