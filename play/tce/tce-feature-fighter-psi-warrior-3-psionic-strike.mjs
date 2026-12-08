// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./tce-feature-fighter-psi-warrior-3-psionic-strike.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.dnd-tashas-cauldron.tcoe-character-options.Item.tcoePsionicStrik";
// The Psionic Energy pool the rule's payment names (by the identifier the engine reads on it), and the subclass whose scale value
// the item's damage reads (@scale.psi-warrior.die).
const POOL = "Compendium.dnd-tashas-cauldron.tcoe-character-options.Item.tcoepsiPsionicPo";
const PSI_WARRIOR = "Compendium.dnd-tashas-cauldron.tcoe-character-options.Item.tcoePsiWarrior00";
// A simple melee weapon of the SRD 2024 (dnd5e equipment24), lent to the psi warrior for the run.
const CLUB = "Compendium.dnd5e.equipment24.Item.phbwepClub000000";
const FOE = "mmBanditCaptain0";
const TRIES = 20;
// The fighter class of the system's classes compendium, found by its identifier (its levels feed the subclass scale).
const FIND_FIGHTER = `const pack = game.packs.get("dnd5e.classes"); if (!pack) return null;
  const index = await pack.getIndex({ fields: ["system.identifier"] });
  return index.find((e) => e.type === "class" && e.system?.identifier === "fighter")?.uuid ?? null;`;
// A page script: a free square beside a token, clear of other tokens, walls and sight blockers, or null.
const BESIDE = (id, me) => `const g = canvas.scene.grid.size; const t = canvas.scene.tokens.get(${JSON.stringify(id)});
  const at = { x: t._source.x, y: t._source.y };
  const rest = canvas.scene.tokens.contents.filter((o) => o.id !== ${JSON.stringify(me)} && o.id !== t.id);
  const centre = (p) => ({ x: p.x + g / 2, y: p.y + g / 2 });
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) {
    const c = { x: at.x + dx * g, y: at.y + dy * g };
    if (rest.some((o) => o._source.x < c.x + g && c.x < o._source.x + (o.width ?? 1) * g
      && o._source.y < c.y + g && c.y < o._source.y + (o.height ?? 1) * g)) continue;
    if (["move", "sight"].some((type) => CONFIG.Canvas.polygonBackends[type]
      .testCollision(centre(at), centre(c), { type, mode: "any" }))) continue;
    return c;
  }
  return null;`;
// A page script: the engine's on-hit window (class dnd5e-combat-smite), read on the page; a target's reaction window is declined
// first. `take`: the button naming the feature is pressed, else the window is declined. What it offered is handed back.
const ON_HIT = (name, take) => `for (const app of foundry.applications.instances.values()) {
    const cls = app.options?.classes ?? [];
    if (!app.rendered || !app.element) continue;
    const buttons = [...app.element.querySelectorAll("button[data-action]")];
    if (cls.includes("dnd5e-combat-reaction")) { buttons.find((b) => /Do not react/i.test(b.textContent))?.click(); continue; }
    if (!cls.includes("dnd5e-combat-smite")) continue;
    const labels = buttons.map((b) => b.textContent.trim()).filter(Boolean);
    const offered = buttons.find((x) => /^smite/.test(x.dataset.action) && x.textContent.includes(${JSON.stringify(name)}));
    const pressed = ${take ? "offered" : "null"} ?? buttons.find((x) => x.dataset.action === "none")
      ?? buttons.find((x) => !/^smite/.test(x.dataset.action));
    pressed?.click();
    return { labels, offered: !!offered };
  }
  return null;`;
// A page script: the damage messages a token has spoken so far, each with its rolls (type, total, formula).
const DAMAGE = (tokenId) => `return game.messages.contents
  .filter((x) => x.type === "damage" && x.speaker?.token === ${JSON.stringify(tokenId)})
  .map((m) => (m.rolls ?? []).map((r) => ({ type: r.options?.type ?? [...(r.options?.types ?? [])][0] ?? null,
    total: r.total, formula: r.formula })));`;

// covers: in combat, on the psi warrior's turn, a club hit offers the feature; taken, one Psionic Energy use is spent and a Force
// roll joins the hit's damage; a second hit in the same turn offers it no more.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const caster = await h.caster();
  const foe = caster ? await h.target(FOE, "Lanceur") : null;
  if (!caster || !foe) { h.expect(false, "the creatures could not be placed"); return; }
  const actor = h.actorOf(caster);

  // Three fighter levels, the Psi Warrior subclass, the pool, a club and the feature.
  const fighter = await h.script(FIND_FIGHTER);
  if (!fighter) { h.expect(false, "no fighter class in the system's classes compendium"); return; }
  await ctx.ensureItem(caster, fighter, { system: { levels: 3 } });
  await h.give(caster, PSI_WARRIOR);
  const poolId = await h.give(caster, POOL);
  const itemId = await h.give(caster, ITEM);
  const clubId = await ctx.ensureItem(caster, CLUB, { system: { equipped: true, proficient: 1 }, byUuid: true });
  await h.pause(1500);
  const name = await h.script(`return ${actor}.items.get(${JSON.stringify(itemId)})?.name ?? null;`);
  const attackId = await h.script(`return ${actor}?.items.get(${JSON.stringify(clubId)})`
    + `?.system.activities.find((a) => a.type === "attack")?.id ?? null;`);
  if (!name || !attackId) { h.expect(false, "the lent feature or the club could not be read"); return; }
  const pool = await h.script(`const i = ${actor}.items.get(${JSON.stringify(poolId)});
    await i?.update({ "system.uses.spent": 0 });
    return { engine: game.modules.get("dnd5e-combat").api.content.of(i)?.identifier ?? null, own: i?.system.identifier ?? null };`);
  h.log(`pool identifiers ${JSON.stringify(pool)}; scale ${JSON.stringify(await h.script(`return ${actor}.getRollData().scale?.["psi-warrior"] ?? null;`))}`);
  h.expect(pool?.engine === "psionic-power", "check 1: the engine reads the pool under the identifier the rule's payment names");
  const spent = () => h.script(`return ${actor}.items.get(${JSON.stringify(poolId)})?.system.uses.spent ?? null;`);

  const spot = await h.script(BESIDE(caster.id, foe.id));
  if (spot) await ctx.call("move-token", { tokenId: foe.id, x: spot.x, y: spot.y, elevation: 0 });
  await h.pause(1000);
  if (!(await h.combat(caster, foe))) return;
  await h.pause(800);

  // Club swings until one hits; the on-hit window, while the hit is being settled, is answered (`take`: the feature's button).
  const swing = async (take) => {
    for (let n = 0; n < TRIES; n++) {
      await h.setHp(foe, 100);
      const seen = ((await h.script(DAMAGE(caster.id))) ?? []).length;
      const u = await ctx.use({ tokenId: caster.id, itemId: clubId, activityId: attackId, targetTokenIds: [foe.id], consume: false,
        usageConfig: { "dnd5e-combat": { autoReact: false } } });
      let done;
      ctx.settle(u.usageMessageId, { timeoutMs: 45000 }).then((r) => { done = r; }).catch(() => { done = null; });
      let window = null;
      for (const stop = Date.now() + 45000; done === undefined && Date.now() < stop;) {
        const r = await h.script(ON_HIT(name, take)).catch(() => null);
        if (r && !window) window = r;
        await h.pause(400);
      }
      const hit = (done?.targets ?? []).some((t) => t.hit === true);
      h.log(`swing ${n + 1}: ${hit ? "hit" : "miss"}, on-hit window ${window ? `[${window.labels.join(", ")}]` : "none"}`);
      if (!hit) continue;
      await h.pause(3000);
      const rolls = ((await h.script(DAMAGE(caster.id))) ?? []).slice(seen).flat();
      return { window, rolls };
    }
    return null;
  };

  const before = await spent();
  const first = await swing(true);
  const after = await spent();
  h.log(`pool spent ${before} -> ${after}; rolls ${JSON.stringify(first?.rolls ?? [])}`);
  h.expect(!!first?.window?.offered, "check 2: a club hit on the psi warrior's turn offers the feature");
  h.expect(Number.isFinite(before) && after === before + 1, "check 3: taking it spends one Psionic Energy use");
  h.expect((first?.rolls ?? []).some((r) => r.type === "force" && Number(r.total) > 0),
    "check 4: a Force roll (the item's own damage) joins the hit's damage");

  const second = await swing(false);
  h.expect(!!second && !second.window?.offered, "check 5: a second hit in the same turn does not offer the feature again");
});
