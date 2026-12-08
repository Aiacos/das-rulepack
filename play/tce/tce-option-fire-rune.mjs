// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./tce-option-fire-rune.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.dnd-tashas-cauldron.tcoe-character-options.Item.tcoeFireRune0000";
// The subclass whose scale value gives the rune its uses (@scale.rune-knight.uses), lent with three fighter levels.
const RUNE_KNIGHT = "Compendium.dnd-tashas-cauldron.tcoe-character-options.Item.tcoeRuneKnight00";
// The rune's enchant activity and its enchantment profile (ids of the official item).
const INSCRIBE = "SdKyrewGM1oCfxiF";
const PROFILE = "uhLsFT7ijFA9FtlH";
const WEAPON = "Longsword";
const FOE = "mmBanditCaptain0";
const TRIES = 15;
// The fighter class of the system's classes compendium, found by its identifier (its levels feed the subclass scale).
const FIND_FIGHTER = `const pack = game.packs.get("dnd5e.classes"); if (!pack) return null;
  const index = await pack.getIndex({ fields: ["system.identifier"] });
  return index.find((e) => e.type === "class" && e.system?.identifier === "fighter")?.uuid ?? null;`;
// The rune inscribed on a held weapon through dnd5e's own method, the weapon equipped; returns the id of the copy of the
// rune's save activity on that weapon (dnd5e marks a rider copy `dependentOn`), null when there is none.
const INSCRIBED = (actor, featId, itemId) => `const a = ${actor}; const feat = a.items.get(${JSON.stringify(featId)});
  const item = a.items.get(${JSON.stringify(itemId)});
  const act = feat?.system.activities.get(${JSON.stringify(INSCRIBE)});
  if (!act || !item) return null;
  await act.applyEnchantment(${JSON.stringify(PROFILE)}, item, {});
  await new Promise((r) => setTimeout(r, 2000));
  await item.update({ "system.equipped": true });
  return item.system.activities.find((x) => x.flags?.dnd5e?.dependentOn && x.type === "save")?.id ?? null;`;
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

// covers: a weapon hit by the rune knight offers the inscribed rune; taken, one use is spent and the foe is restrained; it
// burns at the start of its turn, and a passed repeated save at the end of that turn frees it. The foe's Strength saves are
// forced (a large malus, then a large bonus), so nothing rests on the dice.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const knight = await h.caster();
  const foe = knight ? await h.target(FOE, "Lanceur") : null;
  if (!knight || !foe) { h.expect(false, "the creatures could not be placed"); return; }
  const actor = h.actorOf(knight);
  const foeActor = h.actorOf(foe);

  // Three fighter levels, the Rune Knight subclass, the rune, and a longsword the rune is inscribed on.
  const fighter = await h.script(FIND_FIGHTER);
  if (!fighter) { h.expect(false, "no fighter class in the system's classes compendium"); return; }
  await ctx.ensureItem(knight, fighter, { system: { levels: 3 } });
  await h.give(knight, RUNE_KNIGHT);
  const itemId = await h.give(knight, ITEM);
  await h.pause(1500);
  const weaponUuid = await h.script(`const p = game.packs.get("dnd5e.items");
    return (await p.getIndex()).find((e) => e.name === ${JSON.stringify(WEAPON)})?.uuid ?? null;`);
  const weaponId = weaponUuid ? await h.give(knight, weaponUuid) : null;
  const invoke = weaponId ? await h.script(INSCRIBED(actor, itemId, weaponId)) : null;
  const name = invoke ? await h.script(`return ${actor}.items.get(${JSON.stringify(weaponId)})?.name ?? null;`) : null;
  const attackId = weaponId ? await h.script(`return ${actor}.items.get(${JSON.stringify(weaponId)})?.system.activities
    .find((x) => x.type === "attack")?.id ?? null;`) : null;
  h.log(`rune inscribed on "${name}", its save's copy: ${invoke}, the weapon's attack: ${attackId}`);
  if (!invoke || !name || !attackId) { h.expect(false, "the rune could not be inscribed on the longsword"); return; }
  const activity = `${actor}.items.get(${JSON.stringify(weaponId)})?.system.activities.get(${JSON.stringify(invoke)})`;
  const spent = () => h.script(`return ${activity}?.uses?.spent ?? null;`);
  await h.script(`await ${activity}?.update({ "uses.spent": 0 }); return true;`);

  // The foe beside the knight, at its full hit points; its Strength saves forced to fail first.
  const at = await h.script(BESIDE(knight.id, foe.id));
  if (!at) { h.expect(false, "no free square beside the knight"); return; }
  await ctx.call("move-token", { tokenId: foe.id, x: at.x, y: at.y, elevation: 0 });
  await h.pause(1000);
  const max = await h.script(`return ${foeActor}?.system?.attributes?.hp?.max ?? null;`);
  if (!Number.isInteger(max)) { h.expect(false, "the foe's hit points could not be read"); return; }
  const was = await h.script(`return ${foeActor}?.system?.abilities?.str?.bonuses?.save ?? "";`);
  ctx.restore(() => h.script(`await ${foeActor}.update({ "system.abilities.str.bonuses.save": ${JSON.stringify(String(was ?? ""))} });
    return true;`).catch(() => null));
  const forceSave = (bonus) => h.script(`await ${foeActor}.update({ "system.abilities.str.bonuses.save": ${JSON.stringify(bonus)} });
    return true;`);
  await forceSave("-40");
  const RESTRAINED = `return (${foeActor}?.effects?.contents ?? []).filter((e) => !e.disabled && e.statuses?.has("restrained"))
    .map((e) => e.id);`;
  const restrained = async () => (await h.script(RESTRAINED)) ?? [];

  // Everyone is asked for their reaction during the run, then the setting is put back.
  const asked = await ctx.engine("setting", { key: "reactionPrompts", value: "ask" });
  ctx.restore(() => ctx.engine("setting", { key: "reactionPrompts", value: asked?.before ?? "level" }).catch(() => {}));
  if (!(await h.combat(knight, foe))) return;
  await h.pause(800);

  // The knight strikes with the longsword until a blow lands (the d20 is random: repeated). Every window that opens gets the
  // rune's button when it offers one, "none" otherwise (the foe's own reaction, if any).
  let seen = null;
  let hitWithout = false;
  for (let n = 0; n < TRIES && !seen && !hitWithout; n++) {
    await h.setHp(foe, max);
    const before = await spent();
    const mark = (await ctx.engineLog()).length;
    let used = null;
    const running = ctx.use({ tokenId: knight.id, itemId: weaponId, activityId: attackId, targetTokenIds: [foe.id], consume: false,
      usageConfig: { "dnd5e-combat": { autoReact: false } } }).then((u) => { used = u; return u; })
      .catch((e) => ({ error: e.message }));
    let taken = false;
    let offered = null;
    for (const stop = Date.now() + 30000; Date.now() < stop;) {
      const r = await ctx.call("list-dialogs", { dialogsOnly: true, waitMs: 800 }).catch(() => null);
      const open = (r?.windows ?? [])[0] ?? null;
      if (open) {
        const offer = (open.buttons ?? []).find((b) => String(b.label ?? "").includes(name)) ?? null;
        if (offer) { taken = true; offered = (open.buttons ?? []).map((b) => b.label); }
        await ctx.call("answer-dialog", { id: open.id, button: offer ? offer.action ?? offer.label : "none" }).catch(() => {});
      } else if (taken || (await ctx.engineLog()).slice(mark).some((l) => /: miss|action resolved/.test(l))) {
        await h.pause(2500);
        if (!((await ctx.call("list-dialogs", { dialogsOnly: true, waitMs: 800 }).catch(() => null))?.windows ?? []).length) break;
      }
    }
    await running;
    const r = used?.usageMessageId ? await ctx.settle(used.usageMessageId, { timeoutMs: 45000 }).catch(() => null) : null;
    const hit = (r?.targets ?? []).some((t) => t.hit === true);
    await h.pause(4000);
    if (!taken) { hitWithout = hit; continue; }
    seen = { try: n + 1, offered, uses: [before, await spent()], restrained: await restrained() };
  }
  h.log(`seen: ${JSON.stringify(seen)}, a hit with no rune offered: ${hitWithout}`);
  h.expect(!!seen && seen.uses[1] === (Number(seen.uses[0]) || 0) + 1 && seen.restrained.length === 1,
    "check 1: a weapon hit offers the rune; taken, one use is spent and the foe fails its save and is restrained");
  if (!seen?.restrained?.length) return;

  // The foe's turn starts: it burns while restrained.
  const hpOf = async () => { const v = await h.hp(foe); return typeof v === "number" ? v : Number(v?.value); };
  const hpBefore = await hpOf();
  await h.nextTurn();
  let hpAfter = hpBefore;
  await h.until(async () => (hpAfter = await hpOf()) < hpBefore, 16);
  const lost = hpBefore - hpAfter;
  h.log(`start of the foe's turn: hit points ${hpBefore} -> ${hpAfter}, restrained ${JSON.stringify(await restrained())}`);
  h.expect(lost >= 2 && lost <= 12 && (await restrained()).length === 1,
    "check 2: at the start of its turn the restrained foe takes the rune's fire dice and stays restrained");

  // Its turn ends with the save forced to pass: the repeated save frees it.
  await forceSave("+40");
  await h.pause(1000);
  await h.nextTurn();
  const freed = await h.until(async () => (await restrained()).length === 0, 20);
  h.log(`end of the foe's turn: restrained ${JSON.stringify(await restrained())}`);
  h.expect(freed, "check 3: at the end of its turn the foe repeats the save, passes it, and the restraint ends");
  await h.script(`const open = [...foundry.applications.instances.values()]
      .filter((x) => x.rendered && /Dialog/.test(x.constructor.name));
    for (const d of open) await d.close(); return true;`);
});
