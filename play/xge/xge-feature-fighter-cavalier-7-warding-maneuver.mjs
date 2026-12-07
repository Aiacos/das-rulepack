// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";
import { isTarget } from "../lib/steps.mjs";

const json = (await import("./xge-feature-fighter-cavalier-7-warding-maneuver.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.world.ddb-base-world-ddb-classes.Item.fbMC3QQ9tyW9WxOk";
const BEARER = "mmBerserker00000";
const FOE = "mmBanditCaptain0";
const SCIMITAR = { itemId: "w3cX0piuU875Hc2M", activityId: "YOx3cikY6oPu6Ojh" };
const TRIES = 20;

// covers: a foe beside the bearer lands a blow; the reaction window offers the feature and, taken, the bearer's AC rises by
// one d8 for that blow, one use is spent, and a blow that still lands deals half its damage.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  // A temporary bearer (a melee weapon in hand) and a foe.
  const cast = await h.cast({ bearer: BEARER }, { near: "Cible lointaine", disposition: 1 });
  const bearer = cast?.bearer;
  const others = bearer ? await h.cast({ foe: FOE }, { near: "Lanceur", disposition: -1 }) : null;
  const foe = others?.foe;
  if (!bearer || !foe) { h.expect(false, "the creatures could not be placed"); return; }
  const itemId = await h.give(bearer, ITEM);
  await h.pause(1000);
  const actor = h.actorOf(bearer);
  const spent = () => h.script(`return ${actor}.items.get(${JSON.stringify(itemId)})?.system.uses.spent ?? null;`);
  const refill = () => h.script(`await ${actor}.items.get(${JSON.stringify(itemId)})?.update({ "system.uses.spent": 0 }); return true;`);
  // The foe stands on a free square beside the bearer (within 5 feet), with no wall in between.
  const beside = await h.script(`const g = canvas.scene.grid.size; const t = canvas.scene.tokens.get(${JSON.stringify(bearer.id)});
    const at = { x: t._source.x, y: t._source.y }; const me = ${JSON.stringify(foe.id)};
    const rest = canvas.scene.tokens.contents.filter((o) => o.id !== me && o.id !== t.id);
    const centre = (p) => ({ x: p.x + g / 2, y: p.y + g / 2 });
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const c = { x: at.x + dx * g, y: at.y + dy * g };
      if (rest.some((o) => o._source.x < c.x + g && c.x < o._source.x + (o.width ?? 1) * g
        && o._source.y < c.y + g && c.y < o._source.y + (o.height ?? 1) * g)) continue;
      if (["move", "sight"].some((type) => CONFIG.Canvas.polygonBackends[type]
        .testCollision(centre(at), centre(c), { type, mode: "any" }))) continue;
      return c;
    }
    return null;`);
  if (!beside) { h.expect(false, "no free square beside the bearer"); return; }
  await ctx.call("move-token", { tokenId: foe.id, x: beside.x, y: beside.y, elevation: 0 });
  await h.pause(1000);
  // Everyone is asked for their reaction during the run, then the setting is put back.
  const asked = await ctx.engine("setting", { key: "reactionPrompts", value: "ask" });
  ctx.restore(() => ctx.engine("setting", { key: "reactionPrompts", value: asked?.before ?? "level" }).catch(() => {}));
  // A combat with the foe first: it strikes on its own turn, the bearer answers outside its own.
  if (!(await h.combat(foe, bearer))) return;
  await h.pause(800);

  // The foe strikes until a blow the feature was taken against still lands (the d20 and the d8 are random: repeated).
  let first = null;   // the first try where the feature was taken
  let landed = null;  // the first try where it was taken and the blow still landed
  let reactionSpent = false;
  for (let n = 0; n < TRIES && !landed; n++) {
    // A spent Reaction comes back at the bearer's own turn: two turns on, the foe's turn again.
    if (reactionSpent) {
      if (!(await h.nextTurn()) || !(await h.nextTurn())) break;
      reactionSpent = false;
    }
    await h.setHp(bearer, 60);
    await h.setHp(foe, 60);
    await refill();
    const usesBefore = await spent();
    const mark = (await ctx.engineLog()).length;
    // The scenario tool silences every reaction by default: this use lets them open.
    let settled = false;
    let used = null;
    const running = ctx.use({ tokenId: foe.id, ...SCIMITAR, targetTokenIds: [bearer.id], consume: false,
      usageConfig: { "dnd5e-combat": { autoReact: false } } }).then((u) => { used = u; return u; })
      .catch((e) => ({ error: e.message })).finally(() => { settled = true; });
    // Every window that opens: the feature's for the bearer when offered, "no" to any other.
    let taken = false;
    // The use call returns before the blow is judged: the watch goes on until the blow is resolved or missed, not until
    // the call settles (stopping there left the window open and the next try struck a second time).
    for (const stop = Date.now() + 40000; Date.now() < stop;) {
      const r = await ctx.call("list-dialogs", { dialogsOnly: true, waitMs: 800 }).catch(() => null);
      const open = (r?.windows ?? [])[0] ?? null;
      if (open) {
        const mine = (open.title ?? "").endsWith(` — ${bearer.name}`);
        const offer = mine ? (open.buttons ?? []).find((b) => /Warding Maneuver/i.test(b.label ?? "")) ?? null : null;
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
    reactionSpent = true;
    const lines = (await ctx.engineLog()).slice(mark);
    const acLine = lines.map((l) => /reacts \(([^)]*Warding Maneuver[^)]*)\): AC (\d+) -> (\d+)/i.exec(l)).find(Boolean) ?? null;
    const resolution = used?.usageMessageId ? await ctx.settle(used.usageMessageId).catch(() => null) : null;
    const t = (resolution?.targets ?? []).find((x) => isTarget(x, bearer)) ?? null;
    const damage = used?.usageMessageId ? (await ctx.messagesSince(used.usageMessageId)).filter((m) => m.type === "damage")
      .flatMap((m) => m.rolls ?? []).reduce((sum, roll) => sum + (Number(roll.total) || 0), 0) : 0;
    const seen = { try: n + 1, ac: acLine ? [Number(acLine[2]), Number(acLine[3])] : null, uses: [usesBefore, await spent()],
      hit: t?.hit ?? null, halved: t?.halved ?? null, damage, lost: 60 - (await h.hp(bearer)) };
    h.log(`taken: ${JSON.stringify(seen)}`);
    if (!first) first = seen;
    if (seen.hit === true) landed = seen;
  }
  await h.script(`const open = [...foundry.applications.instances.values()]
      .filter((x) => x.rendered && /Dialog/.test(x.constructor.name));
    for (const d of open) await d.close(); return true;`);
  h.log(`first taken ${JSON.stringify(first)}, still landing ${JSON.stringify(landed)}`);
  h.expect(!!first, "check 1: hit by a foe within 5 feet, the bearer is offered the feature's reaction and takes it");
  const rise = first?.ac ? first.ac[1] - first.ac[0] : null;
  h.expect(Number.isInteger(rise) && rise >= 1 && rise <= 8, `check 2: the bearer's AC against that blow rises by one d8 (${rise})`);
  h.expect(first?.uses?.[0] === 0 && first?.uses?.[1] === 1, "check 3: one use of the feature is spent");
  const half = landed ? [Math.floor(landed.damage / 2), Math.ceil(landed.damage / 2)] : null;
  h.expect(!!landed && landed.halved === true && landed.damage >= 2 && half.includes(landed.lost),
    "check 4: a blow that still lands after the die deals half its rolled damage");
});
