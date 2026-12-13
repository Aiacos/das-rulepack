// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./efa-feat-mark-of-sentinel.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.dnd-forge-artificer.options.Item.efaMarkSentinel0";
const GUARDIAN = "w3tGc2nw2JehIbXc";
const ALLY = "mmBerserker00000";
const FOE = "mmBanditCaptain0";
// The foe's own scimitar (its melee attack), as the played Psi Warrior and Cavalier scenarios strike with it.
const SCIMITAR = { itemId: "w3cX0piuU875Hc2M", activityId: "YOx3cikY6oPu6Ojh" };
const TRIES = 20;
// A page script: a free square beside a token (orthogonal first), clear of other tokens, walls and sight blockers, or null.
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
const AT = (id) => `const t = canvas.scene.tokens.get(${JSON.stringify(id)}); return t ? { x: t._source.x, y: t._source.y } : null;`;

// covers: a foe strikes an ally standing next to the bearer; the guardian reaction is offered and taken; the bearer loses the
// blow's hit points and the ally none; the two trade squares; one use of the feat is spent.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const caster = await h.caster();
  const cast = caster ? await h.cast({ ally: ALLY }, { near: "Cible", disposition: 1 }) : null;
  const ally = cast?.ally;
  const foe = ally ? await h.target(FOE, "Lanceur") : null;
  if (!caster || !ally || !foe) { h.expect(false, "the creatures could not be placed"); return; }
  const actor = h.actorOf(caster);
  const itemId = await h.give(caster, ITEM);
  await h.pause(1500);
  const label = await h.script(`return ${actor}.items.get(${JSON.stringify(itemId)})?.system.activities
    .get(${JSON.stringify(GUARDIAN)})?.name ?? null;`);
  if (!label) { h.expect(false, "the lent feat or its reaction could not be read"); return; }
  const spent = () => h.script(`return ${actor}.items.get(${JSON.stringify(itemId)})?.system.uses.spent ?? null;`);
  const refill = () => h.script(`await ${actor}.items.get(${JSON.stringify(itemId)})?.update({ "system.uses.spent": 0 }); return true;`);

  // The damage is measured on the bearer: its temporary hit points are 0 for the run, then put back.
  const temp0 = await h.script(`return Number(${actor}.system.attributes.hp.temp) || 0;`);
  ctx.restore(() => h.script(`await ${actor}.update({ "system.attributes.hp.temp": ${Number(temp0) || 0} }); return true;`).catch(() => {}));
  await h.script(`await ${actor}.update({ "system.attributes.hp.temp": 0 }); return true;`);

  // The squares: the ally beside the bearer, the foe beside the ally (each try starts from them again, a swap having moved two).
  const home = await h.script(AT(caster.id));
  ctx.restore(() => ctx.call("move-token", { tokenId: caster.id, x: home.x, y: home.y, elevation: 0 }).catch(() => {}));
  const allySquare = await h.script(BESIDE(caster.id, ally.id));
  if (!allySquare) { h.expect(false, "no free square beside the bearer"); return; }
  await ctx.call("move-token", { tokenId: ally.id, x: allySquare.x, y: allySquare.y, elevation: 0 });
  await h.pause(800);
  const foeSquare = await h.script(BESIDE(ally.id, foe.id));
  if (!foeSquare) { h.expect(false, "no free square beside the ally"); return; }
  await ctx.call("move-token", { tokenId: foe.id, x: foeSquare.x, y: foeSquare.y, elevation: 0 });
  await h.pause(800);
  const place = async () => {
    await ctx.call("move-token", { tokenId: caster.id, x: home.x, y: home.y, elevation: 0 });
    await ctx.call("move-token", { tokenId: ally.id, x: allySquare.x, y: allySquare.y, elevation: 0 });
    await ctx.call("move-token", { tokenId: foe.id, x: foeSquare.x, y: foeSquare.y, elevation: 0 });
    await h.pause(800);
  };

  // Everyone is asked for their reaction during the run, then the setting is put back. No combat: the Reaction stays available.
  const asked = await ctx.engine("setting", { key: "reactionPrompts", value: "ask" });
  ctx.restore(() => ctx.engine("setting", { key: "reactionPrompts", value: asked?.before ?? "level" }).catch(() => {}));

  // The foe strikes the ally until a blow lands and the reaction was taken (the d20 is random: repeated). Each window that
  // opens gets the guardian button when it offers one, "none" otherwise.
  let seen = null;
  for (let n = 0; n < TRIES && !seen; n++) {
    await place();
    await h.setHp(caster, 60);
    await h.setHp(ally, 60);
    await h.setHp(foe, 60);
    await refill();
    await h.pause(400);
    const usesBefore = await spent();
    const mark = (await ctx.engineLog()).length;
    let used = null;
    const running = ctx.use({ tokenId: foe.id, ...SCIMITAR, targetTokenIds: [ally.id], consume: false,
      usageConfig: { "dnd5e-combat": { autoReact: false } } }).then((u) => { used = u; return u; })
      .catch((e) => ({ error: e.message }));
    let taken = false;
    for (const stop = Date.now() + 40000; Date.now() < stop;) {
      const r = await ctx.call("list-dialogs", { dialogsOnly: true, waitMs: 800 }).catch(() => null);
      const open = (r?.windows ?? [])[0] ?? null;
      if (open) {
        const offer = (open.buttons ?? []).find((b) => String(b.label ?? "").includes(label)) ?? null;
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
    const damage = used?.usageMessageId ? (await ctx.messagesSince(used.usageMessageId)).filter((m) => m.type === "damage")
      .flatMap((m) => m.rolls ?? []).reduce((sum, roll) => sum + (Number(roll.total) || 0), 0) : 0;
    seen = { try: n + 1, damage, bearerLost: 60 - (await h.hp(caster)), allyLost: 60 - (await h.hp(ally)),
      bearerAt: await h.script(AT(caster.id)), allyAt: await h.script(AT(ally.id)), uses: [usesBefore, await spent()] };
    h.log(`taken: ${JSON.stringify(seen)}`);
  }
  await h.script(`const open = [...foundry.applications.instances.values()]
      .filter((x) => x.rendered && /Dialog/.test(x.constructor.name));
    for (const d of open) await d.close(); return true;`);
  const same = (a, b) => !!a && !!b && a.x === b.x && a.y === b.y;
  h.expect(!!seen, "check 1: a foe's blow on an adjacent ally offers the bearer the guardian reaction, and it is taken");
  h.expect(!!seen && seen.damage >= 1 && seen.bearerLost >= 1 && seen.allyLost === 0,
    "check 2: the bearer loses hit points from the blow and the ally loses none");
  h.expect(!!seen && same(seen.bearerAt, allySquare) && same(seen.allyAt, home), "check 3: the bearer and the ally trade squares");
  h.expect(!!seen && seen.uses[1] === seen.uses[0] + 1, "check 4: one use of the feat is spent");
});
