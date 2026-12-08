// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./tce-feature-fighter-psi-warrior-3-protective-field.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.dnd-tashas-cauldron.tcoe-character-options.Item.tcoeProtectiveFi";
// The Psionic Energy pool the item's reaction consumes, and the subclass whose scale value its roll reads (@scale.psi-warrior.die).
const POOL = "Compendium.dnd-tashas-cauldron.tcoe-character-options.Item.tcoepsiPsionicPo";
const PSI_WARRIOR = "Compendium.dnd-tashas-cauldron.tcoe-character-options.Item.tcoePsiWarrior00";
const FOE = "mmBanditCaptain0";
const ALLY = "mmBerserker00000";
// The foe's own scimitar (its melee attack), as the Cavalier's played scenario strikes with it.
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

// covers: struck by a foe, the psi warrior is offered the feature before the damage lands and takes it; the damage drops by the
// rolled amount and one Psionic Energy use is spent. An ally hit within 30 feet: the same, offered to the psi warrior for it.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const caster = await h.caster();
  const cast = caster ? await h.cast({ ally: ALLY }, { near: "Cible", disposition: 1 }) : null;
  const ally = cast?.ally;
  const foe = ally ? await h.target(FOE, "Lanceur") : null;
  if (!caster || !ally || !foe) { h.expect(false, "the creatures could not be placed"); return; }
  const actor = h.actorOf(caster);

  // Three fighter levels, the Psi Warrior subclass, the Psionic Energy pool and the feature.
  const fighter = await h.script(FIND_FIGHTER);
  if (!fighter) { h.expect(false, "no fighter class in the system's classes compendium"); return; }
  await ctx.ensureItem(caster, fighter, { system: { levels: 3 } });
  await h.give(caster, PSI_WARRIOR);
  const poolId = await h.give(caster, POOL);
  const itemId = await h.give(caster, ITEM);
  await h.pause(1500);
  const name = await h.script(`return ${actor}.items.get(${JSON.stringify(itemId)})?.name ?? null;`);
  if (!name) { h.expect(false, "the lent feature could not be read"); return; }
  h.log(`scale: ${JSON.stringify(await h.script(`return ${actor}.getRollData().scale?.["psi-warrior"] ?? null;`))}`);
  const spent = () => h.script(`return ${actor}.items.get(${JSON.stringify(poolId)})?.system.uses.spent ?? null;`);
  const refill = () => h.script(`await ${actor}.items.get(${JSON.stringify(poolId)})?.update({ "system.uses.spent": 0 }); return true;`);
  const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

  // Everyone is asked for their reaction during the run, then the setting is put back. No combat: the Reaction stays available.
  const asked = await ctx.engine("setting", { key: "reactionPrompts", value: "ask" });
  ctx.restore(() => ctx.engine("setting", { key: "reactionPrompts", value: asked?.before ?? "level" }).catch(() => {}));

  // The foe strikes `victim` until a blow lands and the feature was taken against it; each window that opens gets the
  // feature's button when it offers one, "none" otherwise.
  const strikeUntilTaken = async (victim, pattern) => {
    for (let n = 0; n < TRIES; n++) {
      await h.setHp(victim, 60);
      await h.setHp(foe, 60);
      await refill();
      await h.pause(400);
      const usesBefore = await spent();
      const hp0 = await h.hp(victim);
      const mark = (await ctx.engineLog()).length;
      let used = null;
      const running = ctx.use({ tokenId: foe.id, ...SCIMITAR, targetTokenIds: [victim.id], consume: false,
        usageConfig: { "dnd5e-combat": { autoReact: false } } }).then((u) => { used = u; return u; })
        .catch((e) => ({ error: e.message }));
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
      const line = lines.map((l) => pattern.exec(l)).find(Boolean) ?? null;
      const damage = used?.usageMessageId ? (await ctx.messagesSince(used.usageMessageId)).filter((m) => m.type === "damage")
        .flatMap((m) => m.rolls ?? []).reduce((sum, roll) => sum + (Number(roll.total) || 0), 0) : 0;
      const seen = { try: n + 1, reduced: line ? Number(line[1]) : null, damage, lost: hp0 - (await h.hp(victim)),
        uses: [usesBefore, await spent()] };
      h.log(`taken: ${JSON.stringify(seen)}`);
      return seen;
    }
    return null;
  };

  // The psi warrior itself: the foe beside it.
  const besideCaster = await h.script(BESIDE(caster.id, foe.id));
  if (besideCaster) await ctx.call("move-token", { tokenId: foe.id, x: besideCaster.x, y: besideCaster.y, elevation: 0 });
  await h.pause(1000);
  const self = besideCaster ? await strikeUntilTaken(caster, new RegExp(`reacts \\(${escaped}[^)]*\\): damage reduced by (\\d+)`)) : null;
  h.expect(!!self, "check 1: struck by a foe, the psi warrior is offered the feature before the damage lands, and takes it");
  h.expect(!!self && self.reduced >= 1 && self.damage >= 1 && self.lost === Math.max(0, self.damage - self.reduced),
    "check 2: the damage the psi warrior takes is the rolled damage less the reduction");
  h.expect(!!self && self.uses[1] === self.uses[0] + 1, "check 3: one Psionic Energy use is spent");

  // An ally within 30 feet of the psi warrior: the foe beside the ally.
  const besideAlly = await h.script(BESIDE(ally.id, foe.id));
  if (besideAlly) await ctx.call("move-token", { tokenId: foe.id, x: besideAlly.x, y: besideAlly.y, elevation: 0 });
  await h.pause(1000);
  const other = besideAlly ? await strikeUntilTaken(ally, new RegExp(`: ${escaped}[^,]*, the attack's damage is reduced by (\\d+)`)) : null;
  h.expect(!!other, "check 4: an ally within 30 feet is hit; the psi warrior is offered the feature for it, and takes it");
  h.expect(!!other && other.reduced >= 1 && other.damage >= 1 && other.lost < other.damage,
    "check 5: the ally loses less than the rolled damage, by the reduction");
  h.expect(!!other && other.uses[1] === other.uses[0] + 1, "check 6: one Psionic Energy use is spent for the ally");
  await h.script(`const open = [...foundry.applications.instances.values()]
      .filter((x) => x.rendered && /Dialog/.test(x.constructor.name));
    for (const d of open) await d.close(); return true;`);
});
