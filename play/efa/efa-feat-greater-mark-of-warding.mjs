// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./efa-feat-greater-mark-of-warding.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.dnd-forge-artificer.options.Item.efaGreaterWardin";
const BEARER = "mmBerserker00000";
const FOE = "mmBanditCaptain0";
const SCIMITAR = { itemId: "w3cX0piuU875Hc2M", activityId: "YOx3cikY6oPu6Ojh" };
// A free square beside a token, with no wall in between, other than the squares already taken.
const BESIDE = (id, me, taken) => `const g = canvas.scene.grid.size; const t = canvas.scene.tokens.get(${JSON.stringify(id)});
  const at = { x: t._source.x, y: t._source.y }; const taken = ${JSON.stringify(taken)};
  const rest = canvas.scene.tokens.contents.filter((o) => o.id !== ${JSON.stringify(me)} && o.id !== t.id);
  const centre = (p) => ({ x: p.x + g / 2, y: p.y + g / 2 });
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const c = { x: at.x + dx * g, y: at.y + dy * g };
    if (taken.some((o) => o.x === c.x && o.y === c.y)) continue;
    if (rest.some((o) => o._source.x < c.x + g && c.x < o._source.x + (o.width ?? 1) * g
      && o._source.y < c.y + g && c.y < o._source.y + (o.height ?? 1) * g)) continue;
    if (["move", "sight"].some((type) => CONFIG.Canvas.polygonBackends[type]
      .testCollision(centre(at), centre(c), { type, mode: "any" }))) continue;
    return c;
  }
  return null;`;
// A free square at least 9 squares (45 feet) from a token, on either side, inside the scene, with a free square beside it.
const FAR = (id, me, foe) => `const g = canvas.scene.grid.size; const t = canvas.scene.tokens.get(${JSON.stringify(id)});
  const at = { x: t._source.x, y: t._source.y }; const d = canvas.scene.dimensions;
  const rest = canvas.scene.tokens.contents.filter((o) => ![${JSON.stringify(me)}, ${JSON.stringify(foe)}].includes(o.id));
  const free = (c) => c.x >= d.sceneX && c.y >= d.sceneY && c.x + g <= d.sceneX + d.sceneWidth && c.y + g <= d.sceneY + d.sceneHeight
    && !rest.some((o) => o._source.x < c.x + g && c.x < o._source.x + (o.width ?? 1) * g
      && o._source.y < c.y + g && c.y < o._source.y + (o.height ?? 1) * g);
  for (let n = 9; n <= 30; n++) for (const side of [1, -1]) for (const dy of [0, 1, -1, 2, -2]) {
    const c = { x: at.x + side * n * g, y: at.y + dy * g };
    if (!free(c)) continue;
    if ([[1, 0], [-1, 0]].some(([ex, ey]) => free({ x: c.x + ex * g, y: c.y + ey * g }))) return c;
  }
  return null;`;

// covers: a foe attacks the bearer, then an ally the bearer sees within 30 feet: the reaction is offered and taken before the
// roll (Disadvantage, one use each); against an ally 45 feet or more away it is not offered.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const cast = await h.cast({ bearer: BEARER, ally: BEARER }, { near: "Cible lointaine", disposition: 1 });
  const { bearer, ally } = cast ?? {};
  const others = bearer && ally ? await h.cast({ foe: FOE }, { near: "Lanceur", disposition: -1 }) : null;
  const foe = others?.foe;
  if (!bearer || !ally || !foe) { h.expect(false, "the creatures could not be placed"); return; }
  const itemId = await h.give(bearer, ITEM);
  await h.pause(1000);
  const item = `${h.actorOf(bearer)}.items.get(${JSON.stringify(itemId)})`;
  const refill = () => h.script(`await ${item}?.update({ "system.uses.spent": 0 }); return true;`);
  const spent = () => h.script(`return ${item}?.system.uses?.spent ?? null;`);
  const move = async (token, at) => { await ctx.call("move-token", { tokenId: token.id, x: at.x, y: at.y, elevation: 0 }); await h.pause(800); };

  // The foe beside the bearer, the ally beside the foe on the bearer's other side: all within 10 feet.
  const foeAt = await h.script(BESIDE(bearer.id, foe.id, []));
  if (!foeAt) { h.expect(false, "no free square beside the bearer"); return; }
  await move(foe, foeAt);
  const allyAt = await h.script(BESIDE(foe.id, ally.id, [foeAt]));
  if (!allyAt) { h.expect(false, "no free square beside the foe"); return; }
  await move(ally, allyAt);
  // Everyone is asked for their reaction during the run, then the setting is put back.
  const asked = await ctx.engine("setting", { key: "reactionPrompts", value: "ask" });
  ctx.restore(() => ctx.engine("setting", { key: "reactionPrompts", value: asked?.before ?? "level" }).catch(() => {}));

  // One attack of the foe on `victim`. Every window is read; the Warding offer is taken when `take`, otherwise declined.
  const attack = async (victim, take) => {
    await h.setHp(victim, 60);
    const mark = (await ctx.engineLog()).length;
    // The scenario tool silences every reaction by default: this use lets them open.
    const running = ctx.use({ tokenId: foe.id, ...SCIMITAR, targetTokenIds: [victim.id], consume: false,
      usageConfig: { "dnd5e-combat": { autoReact: false } } }).catch((e) => ({ error: e.message }));
    let offered = false;
    let taken = false;
    for (const stop = Date.now() + 25000; !taken && Date.now() < stop;) {
      const r = await ctx.call("list-dialogs", { dialogsOnly: true, waitMs: 800 }).catch(() => null);
      const open = (r?.windows ?? [])[0] ?? null;
      if (open) {
        const offer = (open.buttons ?? []).find((b) => /Warding/i.test(b.label ?? "")) ?? null;
        if (offer) offered = true;
        const button = offer && take ? offer.action ?? offer.label : "none";
        await ctx.call("answer-dialog", { id: open.id, button }).catch(() => {});
        taken = !!offer && take;
      } else if ((await ctx.engineLog()).slice(mark).some((l) => /: miss|: hit|action resolved/.test(l))) {
        await h.pause(2500);
        const last = await ctx.call("list-dialogs", { dialogsOnly: true, waitMs: 800 }).catch(() => null);
        if (!(last?.windows ?? []).length) break;
      }
    }
    await running;
    await h.pause(2500);
    const lines = (await ctx.engineLog()).slice(mark).map((l) => l.replace(/^dnd5e-combat \| /, "").slice(0, 160));
    return { offered, taken, lowered: lines.some((l) => /reacts before .*attack: .*Warding.*\(Disadvantage\)/i.test(l)),
      attacked: lines.some((l) => /: miss|: hit|action resolved/i.test(l)), lines: lines.filter((l) => /attack|reacts|Warding/i.test(l)) };
  };

  await refill();
  const own = await attack(bearer, true);
  const ownSpent = await spent();
  h.log(`the bearer is attacked: ${JSON.stringify(own)?.slice(0, 700)}, uses spent ${ownSpent}`);
  await refill();
  const near = await attack(ally, true);
  const nearSpent = await spent();
  h.log(`an ally within 10 feet is attacked: ${JSON.stringify(near)?.slice(0, 700)}, uses spent ${nearSpent}`);

  // The ally 45 feet or more from the bearer, the foe beside it: the bearer is not offered the reaction.
  const farAt = await h.script(FAR(bearer.id, ally.id, foe.id));
  if (!farAt) { h.expect(false, "no free square 45 feet from the bearer"); return; }
  await move(ally, farAt);
  const foeFar = await h.script(BESIDE(ally.id, foe.id, []));
  if (!foeFar) { h.expect(false, "no free square beside the far ally"); return; }
  await move(foe, foeFar);
  await refill();
  const far = await attack(ally, true);
  h.log(`an ally far away is attacked: ${JSON.stringify(far)?.slice(0, 700)}`);

  h.expect(own.taken && own.lowered, "check 1: attacked, the bearer is offered the reaction and the attack roll has Disadvantage");
  h.expect(near.taken && near.lowered, "check 2: an ally within 30 feet attacked, the same is offered and the roll has Disadvantage");
  h.expect(ownSpent === 1 && nearSpent === 1, "check 3: each reaction spends one use of the feat");
  h.expect(far.attacked && !far.offered, "check 4: an ally 45 feet or more away attacked, the reaction is not offered");
});
