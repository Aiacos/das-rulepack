// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./tce-option-cloud-rune.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.dnd-tashas-cauldron.tcoe-character-options.Item.tcoeCloudRune000";
// The subclass whose scale value gives the reaction its uses (@scale.rune-knight.uses), lent with three fighter levels.
const RUNE_KNIGHT = "Compendium.dnd-tashas-cauldron.tcoe-character-options.Item.tcoeRuneKnight00";
// The infusion laid on a carried item through dnd5e's own method, the item worn and attuned; returns the id of the copy of
// the infusion's rider activity on that item (dnd5e marks it `dependentOn`), null when there is none.
const INFUSED = (actor, featId, itemId) => `const a = ${actor}; const feat = a.items.get(${JSON.stringify(featId)});
  const item = a.items.get(${JSON.stringify(itemId)});
  const act = feat?.system.activities.find((x) => x.type === "enchant");
  const profile = act?.toObject().effects?.[0]?._id;
  if (!act || !item || !profile) return null;
  await act.applyEnchantment(profile, item, {});
  await new Promise((r) => setTimeout(r, 2000));
  await item.update({ "system.equipped": true, "system.attuned": true });
  return item.system.activities.find((x) => x.flags?.dnd5e?.dependentOn)?.id ?? null;`;
const ARMOR = "Studded Leather Armor";
const FOE = "mmBanditCaptain0";
// The foe's own scimitar (its melee attack), as the played Rune Knight and Psi Warrior scenarios strike with it.
const SCIMITAR = { itemId: "w3cX0piuU875Hc2M", activityId: "YOx3cikY6oPu6Ojh" };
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

// covers: a foe's blow hits the rune knight; the knight's window offers the rune and, taken, the hit turns into a miss before
// any damage (the knight loses no hit points) and the reaction activity spends one use.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const knight = await h.caster();
  const foe = knight ? await h.target(FOE, "Lanceur") : null;
  if (!knight || !foe) { h.expect(false, "the creatures could not be placed"); return; }
  const actor = h.actorOf(knight);

  // Three fighter levels, the Rune Knight subclass, and the rune.
  const fighter = await h.script(FIND_FIGHTER);
  if (!fighter) { h.expect(false, "no fighter class in the system's classes compendium"); return; }
  await ctx.ensureItem(knight, fighter, { system: { levels: 3 } });
  await h.give(knight, RUNE_KNIGHT);
  const itemId = await h.give(knight, ITEM);
  await h.pause(1500);
  // The rune is inscribed on a worn armor: its Invoke Rune reaction is a rider, copied onto that armor under a new id.
  const armorUuid = await h.script(`const p = game.packs.get("dnd5e.items");
    return (await p.getIndex()).find((e) => e.name === ${JSON.stringify(ARMOR)})?.uuid ?? null;`);
  const armorId = armorUuid ? await h.give(knight, armorUuid) : null;
  const invoke = armorId ? await h.script(INFUSED(actor, itemId, armorId)) : null;
  const name = invoke ? await h.script(`return ${actor}.items.get(${JSON.stringify(armorId)})?.name ?? null;`) : null;
  h.log(`rune inscribed on "${name}", its reaction's copy: ${invoke}`);
  if (!invoke || !name) { h.expect(false, "the rune could not be inscribed on the armor"); return; }
  h.log(`scale: ${JSON.stringify(await h.script(`return ${actor}.getRollData().scale?.["rune-knight"] ?? null;`))}`);
  const activity = `${actor}.items.get(${JSON.stringify(armorId)})?.system.activities.get(${JSON.stringify(invoke)})`;
  const spent = () => h.script(`return ${activity}?.uses?.spent ?? null;`);
  const refill = () => h.script(`await ${activity}?.update({ "uses.spent": 0 }); return true;`);
  const noTemp = () => h.script(`await ${actor}.update({ "system.attributes.hp.temp": 0 }); return true;`);
  const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const missed = new RegExp(`: ${escaped}[^,]*, the attack automatically misses`);

  // Everyone is asked for their reaction during the run, then the setting is put back. No combat: the Reaction stays available.
  const asked = await ctx.engine("setting", { key: "reactionPrompts", value: "ask" });
  ctx.restore(() => ctx.engine("setting", { key: "reactionPrompts", value: asked?.before ?? "level" }).catch(() => {}));

  // The foe beside the knight.
  const at = await h.script(BESIDE(knight.id, foe.id));
  if (!at) { h.expect(false, "no free square beside the knight"); return; }
  await ctx.call("move-token", { tokenId: foe.id, x: at.x, y: at.y, elevation: 0 });
  await h.pause(1000);

  // The foe strikes the knight until a blow lands and the rune is taken against it (the d20 is random: repeated); each window
  // that opens gets the rune's button when it offers one, "none" otherwise.
  let seen = null;
  for (let n = 0; n < TRIES && !seen; n++) {
    await h.setHp(knight, 60);
    await noTemp();
    await h.setHp(foe, 60);
    await refill();
    await h.pause(400);
    const usesBefore = await spent();
    const hp0 = await h.hp(knight);
    const mark = (await ctx.engineLog()).length;
    // The scenario tool silences every reaction by default: this use lets them open.
    const running = ctx.use({ tokenId: foe.id, ...SCIMITAR, targetTokenIds: [knight.id], consume: false,
      usageConfig: { "dnd5e-combat": { autoReact: false } } }).catch((e) => ({ error: e.message }));
    let taken = false;
    for (const stop = Date.now() + 40000; Date.now() < stop;) {
      const r = await ctx.call("list-dialogs", { dialogsOnly: true, waitMs: 800 }).catch(() => null);
      const open = (r?.windows ?? [])[0] ?? null;
      if (open) {
        const offer = (open.buttons ?? []).find((b) => String(b.label ?? "").includes(name)) ?? null;
        if (offer) taken = true;
        await ctx.call("answer-dialog", { id: open.id, button: offer ? offer.action ?? offer.label : "none" }).catch(() => {});
      } else if ((await ctx.engineLog()).slice(mark).some((l) => /: miss|action resolved/.test(l))) {
        await h.pause(2500);
        if (!((await ctx.call("list-dialogs", { dialogsOnly: true, waitMs: 800 }).catch(() => null))?.windows ?? []).length) break;
      }
    }
    await running;
    await h.pause(3500);
    if (!taken) continue;
    const lines = (await ctx.engineLog()).slice(mark);
    seen = { try: n + 1, miss: lines.some((l) => missed.test(l)), lost: hp0 - (await h.hp(knight)), uses: [usesBefore, await spent()] };
  }
  await h.script(`const open = [...foundry.applications.instances.values()]
      .filter((x) => x.rendered && /Dialog/.test(x.constructor.name));
    for (const d of open) await d.close(); return true;`);
  h.log(`seen: ${JSON.stringify(seen)}`);
  h.expect(!!seen, "check 1: hit by a foe, the knight is offered the rune before the damage lands, and takes it");
  h.expect(!!seen && seen.miss && seen.lost === 0, "check 2: the hit becomes a miss, and the knight loses no hit points");
  h.expect(!!seen && seen.uses[1] === (Number(seen.uses[0]) || 0) + 1, "check 3: taking the rune spends one use of its reaction");
});
