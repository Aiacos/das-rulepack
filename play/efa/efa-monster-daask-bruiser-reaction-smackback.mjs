// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./efa-monster-daask-bruiser-reaction-smackback.json", { with: { type: "json" } })).default;
// The monster is placed from its actor; its own item
// Compendium.dnd-forge-artificer.actors.Actor.efaDaaskBruiser0.Item.kejJnh4eA9NUFFVd is read on the placed actor by that id.
const CREATURE = "Compendium.dnd-forge-artificer.actors.Actor.efaDaaskBruiser0";
const ITEM = "kejJnh4eA9NUFFVd";
const ACTIVITY = "j3fUGsDS8HiP3s8O";
// The bruiser's own melee attack item (its only one), read on the placed actor.
const PUMMEL = "4CaS9YoLaM886ae8";
const FOE = "mmBanditCaptain0";
const SCIMITAR = { itemId: "w3cX0piuU875Hc2M", activityId: "YOx3cikY6oPu6Ojh" };
const OFFER = /Smackback/i;
// A free square beside a token, with no wall in between.
const BESIDE = (id, me) => `const g = canvas.scene.grid.size; const t = canvas.scene.tokens.get(${JSON.stringify(id)});
  const at = { x: t._source.x, y: t._source.y }; const tw = t.width ?? 1;
  const rest = canvas.scene.tokens.contents.filter((o) => o.id !== ${JSON.stringify(me)} && o.id !== t.id);
  const centre = (p) => ({ x: p.x + g / 2, y: p.y + g / 2 });
  for (const [dx, dy] of [[tw, 0], [-1, 0], [0, tw], [0, -1]]) {
    const c = { x: at.x + dx * g, y: at.y + dy * g };
    if (rest.some((o) => o._source.x < c.x + g && c.x < o._source.x + (o.width ?? 1) * g
      && o._source.y < c.y + g && c.y < o._source.y + (o.height ?? 1) * g)) continue;
    if (["move", "sight"].some((type) => CONFIG.Canvas.polygonBackends[type]
      .testCollision(centre(at), centre(c), { type, mode: "any" }))) continue;
    return c;
  }
  return null;`;

// covers: a foe beside the bruiser wounds it with its scimitar (the swing is repeated until it hits: the d20 is random); the
// bruiser is offered its reaction, takes the first Smackback option, and makes an attack roll with its Pummel item against
// that foe. Without the rule the item's only option is its empty utility, and no Pummel roll follows.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const cast = await h.cast({ bruiser: CREATURE }, { near: "Cible lointaine", disposition: 1 });
  const bruiser = cast?.bruiser;
  const others = bruiser ? await h.cast({ foe: FOE }, { near: "Lanceur", disposition: -1 }) : null;
  const foe = others?.foe;
  if (!bruiser || !foe) { h.expect(false, "the creatures could not be placed"); return; }
  await h.pause(1000);
  const carries = await h.script(`const a = ${h.actorOf(bruiser)};
    return !!a?.items.get(${JSON.stringify(ITEM)})?.system.activities.get(${JSON.stringify(ACTIVITY)})
      && !!a?.items.get(${JSON.stringify(PUMMEL)});`);
  if (!carries) { h.expect(false, "the placed bruiser does not carry its own items"); return; }
  // The foe beside the bruiser.
  const foeAt = await h.script(BESIDE(bruiser.id, foe.id));
  if (!foeAt) { h.expect(false, "no free square beside the bruiser"); return; }
  await ctx.call("move-token", { tokenId: foe.id, x: foeAt.x, y: foeAt.y, elevation: 0 });
  await h.pause(1000);
  // Everyone is asked for their reaction during the run, then the setting is put back.
  const asked = await ctx.engine("setting", { key: "reactionPrompts", value: "ask" });
  ctx.restore(() => ctx.engine("setting", { key: "reactionPrompts", value: asked?.before ?? "level" }).catch(() => {}));
  await h.setHp(foe, 80);

  // The bruiser's attack rolls so far: how many, and whether the last one is a Pummel roll aimed at the foe.
  const rolls = () => h.script(`const ms = game.messages.contents
      .filter((m) => m.type === "attack" && m.speaker?.token === ${JSON.stringify(bruiser.id)});
    const m = ms.at(-1); const text = m ? JSON.stringify(m.toObject()) : "";
    return { n: ms.length, pummel: text.includes(${JSON.stringify(PUMMEL)}), atFoe: text.includes(${JSON.stringify(foe.id)}) };`);

  // The foe strikes the bruiser until the bruiser is offered Smackback: the first such option is taken, every other window
  // (the foe's own reactions) declined, until the exchange has settled.
  let taken = null;
  let before = null;
  for (let n = 0; n < 25 && !taken; n++) {
    await h.setHp(bruiser, 60);
    before = await rolls();
    const mark = (await ctx.engineLog()).length;
    // The scenario tool silences every reaction by default: this use lets them open.
    const running = ctx.use({ tokenId: foe.id, ...SCIMITAR, targetTokenIds: [bruiser.id], consume: false,
      usageConfig: { "dnd5e-combat": { autoReact: false } } }).catch((e) => ({ error: e.message }));
    for (const stop = Date.now() + 30000; Date.now() < stop;) {
      const r = await ctx.call("list-dialogs", { dialogsOnly: true, waitMs: 800 }).catch(() => null);
      const open = (r?.windows ?? [])[0] ?? null;
      if (open) {
        const offers = (open.buttons ?? []).filter((b) => OFFER.test(b.label ?? ""));
        const pick = (!taken && offers.length) ? offers[0].action ?? offers[0].label : "none";
        if (!taken && offers.length) taken = { tries: n + 1, buttons: (open.buttons ?? []).map((b) => `${b.action}:${b.label}`) };
        await ctx.call("answer-dialog", { id: open.id, button: pick }).catch(() => {});
      } else if ((await ctx.engineLog()).slice(mark).some((l) => /: miss|action resolved/.test(l))) {
        await h.pause(2500);
        const last = await ctx.call("list-dialogs", { dialogsOnly: true, waitMs: 800 }).catch(() => null);
        if (!(last?.windows ?? []).length && (!taken || ((await rolls()).n > before.n))) break;
      }
    }
    await running;
    await h.pause(2500);
  }
  h.log(`offer: ${JSON.stringify(taken)}`);
  h.expect(!!taken, "check 1: wounded by a creature beside it, the bruiser is offered Smackback and takes it");

  await h.until(async () => (await rolls()).n > (before?.n ?? 0), 12);
  const after = await rolls();
  h.log(`bruiser's attack rolls: ${JSON.stringify(before)} before, ${JSON.stringify(after)} after`);
  h.expect(!!taken && after.n === (before?.n ?? 0) + 1 && after.pummel && after.atFoe,
    "check 2: taking it, the bruiser makes one Pummel attack roll against the creature that wounded it");
});
