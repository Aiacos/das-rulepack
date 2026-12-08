// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./tce-feature-rogue-soulknife-9-homing-strikes.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.dnd-tashas-cauldron.tcoe-character-options.Item.tcoeHomingStrike";
const ACTIVITY = "HPqYEBnKF1Bbld9O";
// The Psionic Energy pool the item's activity consumes, and the subclass whose scale values the pool and the die may read.
const POOL = "Compendium.dnd-tashas-cauldron.tcoe-character-options.Item.tcoesouPsionicPo";
const SOULKNIFE = "Compendium.dnd-tashas-cauldron.tcoe-character-options.Item.tcoeSoulknife000";
// A simple melee weapon of the SRD 2024 (dnd5e equipment24), lent for the run: the official Psychic Blades item has no activity.
const CLUB = "Compendium.dnd5e.equipment24.Item.phbwepClub000000";
const FOE = "mmBanditCaptain0";
const MODULE_ID = "dnd5e-combat";
// The rogue class of the system's classes compendium, found by its identifier (its levels feed the subclass scale).
const FIND_ROGUE = `const pack = game.packs.get("dnd5e.classes"); if (!pack) return null;
  const index = await pack.getIndex({ fields: ["system.identifier"] });
  return index.find((e) => e.type === "class" && e.system?.identifier === "rogue")?.uuid ?? null;`;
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
// A page script: the engine's open question whose window names `name` gets option `option` pressed (true when it was there).
const PICK = (name, option) => `const el = [...document.querySelectorAll("dialog, .application")].find((e) =>
    e.innerText.includes(${JSON.stringify(String(name ?? ""))}) && !!e.querySelector('[data-action="pick1"]'));
  const b = el?.querySelector('[data-action="pick${Number.parseInt(option, 10) || 0}"]');
  if (!b) return false; b.click(); return true;`;
// The engine's attack-die cards posted since `t0` (the page's clock), and the attack rolls the caster's token spoke since then.
const CARDS = (t0) => `return game.messages.contents.filter((m) => (m.timestamp >= ${Number(t0) || 0})
  && m.flags?.["${MODULE_ID}"]?.rollBonus?.kind === "attack").map((m) => m.flags["${MODULE_ID}"].rollBonus);`;
const ATTACK_TOTALS = (t0, tokenId) => `return game.messages.contents.filter((m) => (m.timestamp >= ${Number(t0) || 0})
  && m.speaker?.token === ${JSON.stringify(tokenId)} && m.flags?.dnd5e?.roll?.type === "attack")
  .map((m) => Number(m.rolls?.[0]?.total)).filter(Number.isFinite);`;

// covers: a club attack forced to miss is offered the feature; the die is added and, the attack still missing, the Psionic
// Energy die comes back; forced to miss by one, the die makes it hit and the Psionic Energy die stays spent.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const caster = await h.caster();
  const foe = caster ? await h.target(FOE, "Lanceur") : null;
  if (!caster || !foe) { h.expect(false, "the creatures could not be placed"); return; }
  const actor = h.actorOf(caster);
  const target = h.actorOf(foe);

  // Nine rogue levels, the Soulknife subclass, the pool, the feature and a club.
  const rogue = await h.script(FIND_ROGUE);
  if (!rogue) { h.expect(false, "no rogue class in the system's classes compendium"); return; }
  await ctx.ensureItem(caster, rogue, { system: { levels: 9 } });
  await h.give(caster, SOULKNIFE);
  const poolId = await h.give(caster, POOL);
  const itemId = await h.give(caster, ITEM);
  const clubId = await ctx.ensureItem(caster, CLUB, { system: { equipped: true, proficient: 1 }, byUuid: true });
  await h.pause(1500);
  const name = await h.script(`return ${actor}.items.get(${JSON.stringify(itemId)})?.name ?? null;`);
  const attackId = await h.script(`return ${actor}?.items.get(${JSON.stringify(clubId)})`
    + `?.system.activities.find((a) => a.type === "attack")?.id ?? null;`);
  if (!name || !attackId) { h.expect(false, "the lent feature or the club could not be read"); return; }
  const seen = await h.script(`const i = ${actor}.items.get(${JSON.stringify(itemId)});
    const a = i?.system.activities.get(${JSON.stringify(ACTIVITY)});
    const p = ${actor}.items.get(${JSON.stringify(poolId)});
    await p?.update({ "system.uses.spent": 0 });
    return { formula: a?.roll?.formula ?? null, targets: (a?.consumption?.targets ?? []).map((t) => t.target),
      pool: p ? { max: p.system.uses.max, spent: p.system.uses.spent } : null };`);
  h.log(`feature ${itemId} (${name}); activity ${JSON.stringify(seen)}`);
  const spent = () => h.script(`return ${actor}.items.get(${JSON.stringify(poolId)})?.system.uses.spent ?? null;`);

  // The foe's Armor Class, set flat for the run and put back.
  const was = await h.script(`const ac = ${target}?.system.attributes.ac; return ac ? { calc: ac.calc, flat: ac.flat ?? null } : null;`);
  if (!was) { h.expect(false, "the foe's Armor Class could not be read"); return; }
  ctx.restore(() => h.script(`await ${target}?.update({ "system.attributes.ac.calc": ${JSON.stringify(was.calc)},
    "system.attributes.ac.flat": ${JSON.stringify(was.flat)} }); return true;`).catch(() => {}));
  const setAc = (n) => h.script(`await ${target}?.update({ "system.attributes.ac.calc": "flat", "system.attributes.ac.flat": ${Number(n)} });
    return ${target}?.system.attributes.ac.value ?? null;`);

  const spot = await h.script(BESIDE(caster.id, foe.id));
  if (spot) await ctx.call("move-token", { tokenId: foe.id, x: spot.x, y: spot.y, elevation: 0 });
  await h.pause(1000);

  // One club attack, its d20 forced to `face`, against Armor Class `ac`; the feature's question taken when it opens.
  const swing = async (face, ac) => {
    const shown = await setAc(ac);
    await h.setHp(foe, 100);
    await h.pause(600);
    const t0 = await h.script("return Date.now();");
    const mark = (await ctx.engineLog()).length;
    const before = await spent();
    await ctx.engine("rigD20", { face, count: 1 });
    const u = await ctx.use({ tokenId: caster.id, itemId: clubId, activityId: attackId, targetTokenIds: [foe.id], consume: false });
    if (!u?.usageMessageId) return null;
    let done;
    ctx.settle(u.usageMessageId, { timeoutMs: 60000 }).then((r) => { done = r; }).catch(() => { done = null; });
    let asked = false;
    for (const stop = Date.now() + 50000; done === undefined && Date.now() < stop;) {
      if (!asked && (await h.script(PICK(name, 1))) === true) asked = true;
      await h.pause(400);
    }
    await h.pause(2500);
    const card = ((await h.script(CARDS(t0))) ?? [])[0] ?? null;
    const line = (await ctx.engineLog()).slice(mark).map((l) => /die added to their attack, (\d+) \+ (\d+)/.exec(String(l)))
      .find(Boolean) ?? null;
    const total = line ? Number(line[1]) : (((await h.script(ATTACK_TOTALS(t0, caster.id))) ?? [])[0] ?? null);
    const out = { ac: shown, asked, hit: (done?.targets ?? []).some((t) => t.hit === true), card, total, uses: [before, await spent()] };
    h.log(`swing (d20 ${face}): ${JSON.stringify(out)}`);
    return out;
  };

  // A miss the die cannot mend: Armor Class 30.
  const far = await swing(2, 30);
  h.expect(!!far?.asked, "check 1: a missed attack opens the question for this feature");
  h.expect(!!far?.card && Number(far.card.added) >= 1 && far.hit === false,
    "check 2: taken, the rolled die is added to the attack, which still misses");
  h.expect(!!far && Number.isFinite(far.uses[0]) && far.uses[1] === far.uses[0],
    "check 3: the attack still missing, the Psionic Energy die is given back");

  // A miss by one: the same forced d20 against the total it made, plus one.
  const near = Number.isFinite(far?.total) ? await swing(2, far.total + 1) : null;
  h.expect(!!near?.asked && near.hit === true, "check 4: missing by one, the feature is taken and the die turns the miss into a hit");
  h.expect(!!near && Number.isFinite(near.uses[0]) && near.uses[1] === near.uses[0] + 1,
    "check 5: the attack now hitting, one Psionic Energy die stays spent");
});
