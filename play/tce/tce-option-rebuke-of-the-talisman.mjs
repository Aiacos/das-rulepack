// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./tce-option-rebuke-of-the-talisman.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.dnd-tashas-cauldron.tcoe-character-options.Item.tcoeRebukeOfTheT";
// The invocation's damage activity (its damage part is the rule's data fix: the proficiency bonus, psychic).
const REBUKE = "ovWSSSwhcriNpTcF";
const ALLY = "mmBerserker00000";
const FOE = "mmBanditCaptain0";
const SCIMITAR = { itemId: "w3cX0piuU875Hc2M", activityId: "YOx3cikY6oPu6Ojh" };
const FOE_HP = 60;
// A free square beside a token, with no wall in between, other than the squares already taken.
const BESIDE = (id, me, taken) => `const g = canvas.scene.grid.size; const t = canvas.scene.tokens.get(${JSON.stringify(id)});
  const at = { x: t._source.x, y: t._source.y }; const taken = ${JSON.stringify(taken)}; const tw = t.width ?? 1;
  const rest = canvas.scene.tokens.contents.filter((o) => o.id !== ${JSON.stringify(me)} && o.id !== t.id);
  const centre = (p) => ({ x: p.x + g / 2, y: p.y + g / 2 });
  for (const [dx, dy] of [[tw, 0], [-1, 0], [0, tw], [0, -1]]) {
    const c = { x: at.x + dx * g, y: at.y + dy * g };
    if (c.x < 0 || c.y < 0) continue;
    if (taken.some((o) => o.x === c.x && o.y === c.y)) continue;
    if (rest.some((o) => o._source.x < c.x + g && c.x < o._source.x + (o.width ?? 1) * g
      && o._source.y < c.y + g && c.y < o._source.y + (o.height ?? 1) * g)) continue;
    if (["move", "sight"].some((type) => CONFIG.Canvas.polygonBackends[type]
      .testCollision(centre(at), centre(c), { type, mode: "any" }))) continue;
    return c;
  }
  return null;`;

// covers: a foe's scimitar hits the warlock, then the warlock's ally; each time the warlock is offered the invocation's
// reaction, takes it, and the foe loses exactly the warlock's proficiency bonus in hit points. The d20 is random: the swing is
// repeated until a hit opens the window. Without the rule no window opens, and without its data fix the reaction deals nothing.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const warlock = await h.caster();
  if (!warlock) { h.expect(false, "the caster could not be found"); return; }
  const actor = h.actorOf(warlock);
  const itemId = await h.give(warlock, ITEM);
  const placed = await h.cast({ foe: FOE }, { near: "Lanceur", disposition: -1 });
  const foe = placed?.foe;
  const friends = foe ? await h.cast({ ally: ALLY }, { near: "Cible", disposition: 1 }) : null;
  const ally = friends?.ally;
  if (!foe || !ally) { h.expect(false, "the creatures could not be placed"); return; }
  await h.pause(1000);
  // The foe beside the warlock, the ally beside the foe: all within 30 feet and in sight of one another.
  const foeAt = await h.script(BESIDE(warlock.id, foe.id, []));
  if (!foeAt) { h.expect(false, "no free square beside the warlock"); return; }
  await ctx.call("move-token", { tokenId: foe.id, x: foeAt.x, y: foeAt.y, elevation: 0 });
  await h.pause(800);
  const allyAt = await h.script(BESIDE(foe.id, ally.id, [foeAt]));
  if (!allyAt) { h.expect(false, "no free square beside the foe"); return; }
  await ctx.call("move-token", { tokenId: ally.id, x: allyAt.x, y: allyAt.y, elevation: 0 });
  await h.pause(1000);
  // Everyone is asked for their reaction during the run, then the setting is put back.
  const asked = await ctx.engine("setting", { key: "reactionPrompts", value: "ask" });
  ctx.restore(() => ctx.engine("setting", { key: "reactionPrompts", value: asked?.before ?? "level" }).catch(() => {}));
  const prof = Number(await h.script(`return ${actor}?.system.attributes.prof ?? null;`));
  // The damage roll the reaction's card asks for, made by its author when the engine has not rolled it by itself.
  const rollRebuke = (since) => h.script(`const a = ${actor}; const activity = a.items.get(${JSON.stringify(itemId)})
      ?.system.activities.get(${JSON.stringify(REBUKE)});
    if (!activity) return { error: "no activity" };
    const card = game.messages.contents.filter((m) => (m.timestamp >= ${Number(since)})
      && String(m.flags?.dnd5e?.activity?.uuid ?? "").endsWith(".Activity.${REBUKE}")).at(-1);
    if (!card) return { error: "no usage card" };
    const rolls = await activity.rollDamage({}, { configure: false }, { data: { "flags.dnd5e.originatingMessage": card.id } });
    return { rolled: Array.isArray(rolls) ? rolls.map((r) => r.total) : null };`, 20000);

  // The foe strikes `victim` until the warlock is offered the invocation: the offer is taken, any other window declined; the
  // foe's hit points lost to the reaction are measured.
  const struck = async (victim) => {
    for (let n = 0; n < 25; n++) {
      await h.setHp(victim, 60);
      // The foe starts at FOE_HP, or at its own maximum when that is lower (a placed token rolls its hit points, and a value
      // above the maximum is brought back to it by the first damage applied): the loss is measured from there.
      const top = Number(await h.script(`return ${h.actorOf(foe)}?.system.attributes.hp.max ?? null;`));
      await h.setHp(foe, Number.isFinite(top) && top > 0 ? Math.min(FOE_HP, top) : FOE_HP);
      const start = Number(await h.hp(foe));
      const since = await h.script("return Date.now();");
      const mark = (await ctx.engineLog()).length;
      // The scenario tool silences every reaction by default: this use lets them open.
      const running = ctx.use({ tokenId: foe.id, ...SCIMITAR, targetTokenIds: [victim.id], consume: false,
        usageConfig: { "dnd5e-combat": { autoReact: false } } }).catch((e) => ({ error: e.message }));
      let taken = null;
      for (const stop = Date.now() + 25000; !taken && Date.now() < stop;) {
        const r = await ctx.call("list-dialogs", { dialogsOnly: true, waitMs: 800 }).catch(() => null);
        const open = (r?.windows ?? [])[0] ?? null;
        if (open) {
          const offer = (open.buttons ?? []).find((b) => /Rebuke/i.test(b.label ?? "")) ?? null;
          await ctx.call("answer-dialog", { id: open.id, button: offer ? offer.action ?? offer.label : "none" }).catch(() => {});
          if (offer) taken = { title: open.title, buttons: (open.buttons ?? []).map((b) => b.label) };
        } else if ((await ctx.engineLog()).slice(mark).some((l) => /: miss|action resolved/.test(l))) {
          await h.pause(2500);
          const last = await ctx.call("list-dialogs", { dialogsOnly: true, waitMs: 800 }).catch(() => null);
          if (!(last?.windows ?? []).length) break;
        }
      }
      let rolled = null;
      if (taken) {
        const hurt = await h.until(async () => (await h.hp(foe)) < start, 8);
        if (!hurt) rolled = await rollRebuke(since);
        await h.until(async () => (await h.hp(foe)) < start, 12);
      }
      await running;
      await h.pause(2000);
      if (taken) {
        const raw = await h.script(`const a = ${h.actorOf(foe)}; const hp = a?.system.attributes.hp;
          return { value: hp?.value, temp: hp?.temp, max: hp?.max };`);
        return { taken, rolled, tries: n + 1, start, raw, lost: start - Number(await h.hp(foe)) };
      }
    }
    return null;
  };

  const own = await struck(warlock);
  h.log(`the warlock is hit: ${JSON.stringify(own)?.slice(0, 700)}; proficiency bonus ${prof}`);
  const other = await struck(ally);
  h.log(`its ally is hit: ${JSON.stringify(other)?.slice(0, 700)}`);
  h.expect(!!own, "check 1: hit by a foe in sight within 30 feet, the warlock is offered the invocation's reaction");
  h.expect(!!own && Number.isFinite(prof) && prof > 0 && own.lost === prof,
    "check 2: taken, the foe loses exactly the warlock's proficiency bonus");
  h.expect(!!other, "check 3: when an ally is hit by that foe, the warlock is offered the same reaction");
  h.expect(!!other && other.lost === prof, "check 4: taken, the foe again loses exactly the proficiency bonus");
});
