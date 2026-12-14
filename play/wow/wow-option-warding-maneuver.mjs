// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";
import { isTarget } from "../lib/steps.mjs";

const json = (await import("./wow-option-warding-maneuver.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.dnd-world-warcraft.classes.Item.wowmnvWardinMane";
const BEARER = "mmBerserker00000";
const FOE = "mmBanditCaptain0";
const SCIMITAR = { itemId: "w3cX0piuU875Hc2M", activityId: "YOx3cikY6oPu6Ojh" };
const TRIES = 20;

// Instrumented (wow-fix lot 1, unplayed): the stand-in die pool is made before the maneuver is lent, every reaction window is
// searched and logged. The checks are unchanged.
// covers: a foe beside the bearer lands a blow; the reaction window offers the maneuver and, taken, the bearer's AC rises by
// one d8 for that blow, one Superiority Die is spent, and a blow that still lands deals half its damage. Without the rule the
// official Ward activity is never offered in the hit window, so no check passes.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  // A temporary bearer (a melee weapon in hand) and a foe.
  const cast = await h.cast({ bearer: BEARER }, { near: "Cible lointaine", disposition: 1 });
  const bearer = cast?.bearer;
  const others = bearer ? await h.cast({ foe: FOE }, { near: "Lanceur", disposition: -1 }) : null;
  const foe = others?.foe;
  if (!bearer || !foe) { h.expect(false, "the creatures could not be placed"); return; }
  const actor = h.actorOf(bearer);
  // The maneuver spends a die of the Combat Superiority feature (consumption target feat:combat-superiority): a stand-in
  // feature with four dice is made on the bearer for the run. Made BEFORE the maneuver is lent, so that dnd5e can bring the
  // consumption target back to the stand-in's id when the maneuver is created (the engine reads `actor.items.get(target)`:
  // adapter/engine/reactions.mjs affordable, adapter/turn/uses.mjs usesHolderOf).
  const dice = await h.script(`const [it] = await ${actor}.createEmbeddedDocuments("Item", [{ name: "Combat Superiority (test)",
    type: "feat", system: { identifier: "combat-superiority", uses: { max: "4", spent: 0, recovery: [] } } }]); return it?.id ?? null;`);
  if (!dice) { h.expect(false, "the Combat Superiority stand-in could not be made"); return; }
  ctx.restore(() => h.script(`await ${actor}.items.get(${JSON.stringify(dice)})?.delete(); return true;`).catch(() => {}));
  const itemId = await h.give(bearer, ITEM);
  await h.pause(1000);
  // Instrumentation: the consumption target dnd5e kept on the lent maneuver (an id of the actor, or the raw identifier).
  const target = await h.script(`const it = ${actor}?.items.get(${JSON.stringify(itemId)});
    const a = it?.system.activities.get("aYHl0JEVE8QADein");
    return (a?.consumption?.targets ?? []).map((t) => ({ type: t.type, target: t.target, resolves: !!${actor}?.items.get(t.target) }));`);
  h.log(`maneuver consumption: ${JSON.stringify(target)} (stand-in ${dice})`);
  const spent = () => h.script(`return ${actor}.items.get(${JSON.stringify(dice)})?.system.uses.spent ?? null;`);
  const refill = () => h.script(`await ${actor}.items.get(${JSON.stringify(dice)})?.update({ "system.uses.spent": 0 }); return true;`);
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

  // The foe strikes until a blow the maneuver was taken against still lands (the d20 and the d8 are random: repeated).
  let first = null;   // the first try where the maneuver was taken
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
    let used = null;
    const running = ctx.use({ tokenId: foe.id, ...SCIMITAR, targetTokenIds: [bearer.id], consume: false,
      usageConfig: { "dnd5e-combat": { autoReact: false } } }).then((u) => { used = u; return u; })
      .catch((e) => ({ error: e.message }));
    // Every window that opens: the maneuver's for the bearer when offered, "no" to any other.
    let taken = false;
    // Instrumentation (wow-fix lot 1): the first play saw the engine open the window at every hit ("is hit: reaction window
    // (Warding Maneuver : Ward)") yet never took it. Every window seen is now logged (title, buttons, whether answered), and all
    // open windows are searched for the maneuver's offer, not only the first one: a window left open that cannot be answered
    // would otherwise hide the reaction window until it times out.
    const seenWindows = new Map();
    const answered = new Set();
    // The watch goes on until the blow is resolved or missed, not until the use call settles.
    for (const stop = Date.now() + 40000; Date.now() < stop;) {
      const r = await ctx.call("list-dialogs", { dialogsOnly: true, waitMs: 800 }).catch(() => null);
      const windows = (r?.windows ?? []).filter((w) => !answered.has(w.id));
      for (const w of windows) {
        if (!seenWindows.has(w.id)) seenWindows.set(w.id, { title: w.title ?? null, buttons: (w.buttons ?? []).map((b) => b.label ?? b.action) });
      }
      // The bearer's window with the maneuver first, any other one after.
      const offerOf = (w) => (w.buttons ?? []).find((b) => /Warding Maneuver|Ward/i.test(b.label ?? "")) ?? null;
      const open = windows.find((w) => offerOf(w) && String(w.title ?? "").includes(bearer.name ?? "\u0000"))
        ?? windows.find((w) => offerOf(w)) ?? windows[0] ?? null;
      if (open) {
        const offer = offerOf(open);
        if (offer) taken = true;
        const res = await ctx.call("answer-dialog", { id: open.id, button: offer ? offer.action ?? offer.label : "none" })
          .catch((e) => ({ error: e.message }));
        seenWindows.get(open.id).answer = offer ? (offer.action ?? offer.label) : "none";
        if (res?.error) seenWindows.get(open.id).error = res.error;
        else answered.add(open.id);
      } else if ((await ctx.engineLog()).slice(mark).some((l) => /: miss|action resolved/.test(l))) {
        await h.pause(2500);
        if (!((await ctx.call("list-dialogs", { dialogsOnly: true, waitMs: 800 }).catch(() => null))?.windows ?? []).length) break;
      }
    }
    await running;
    await h.pause(3500);
    if (n < 6 || taken) h.log(`try ${n + 1}: bearer "${bearer.name}", windows ${JSON.stringify([...seenWindows.values()])}`);
    if (!taken) continue;
    reactionSpent = true;
    const lines = (await ctx.engineLog()).slice(mark);
    const acLine = lines.map((l) => /reacts \(([^)]*Ward[^)]*)\): AC (\d+) -> (\d+)/i.exec(l)).find(Boolean) ?? null;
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
  h.expect(!!first, "check 1: hit by a foe within 5 feet, the bearer is offered the maneuver's reaction and takes it");
  const rise = first?.ac ? first.ac[1] - first.ac[0] : null;
  h.expect(Number.isInteger(rise) && rise >= 1 && rise <= 8, `check 2: the bearer's AC against that blow rises by one d8 (${rise})`);
  h.expect(first?.uses?.[0] === 0 && first?.uses?.[1] === 1, "check 3: one Superiority Die is spent");
  const half = landed ? [Math.floor(landed.damage / 2), Math.ceil(landed.damage / 2)] : null;
  h.expect(!!landed && landed.halved === true && landed.damage >= 2 && half.includes(landed.lost),
    "check 4: a blow that still lands after the die deals half its rolled damage");
});
