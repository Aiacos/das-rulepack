// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./frhof-feat-boon-of-the-soul-drinker.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.dnd-heroes-faerun.options.Item.hofBoonoftheSoul";
const BEARER = "mmBerserker00000";
const FOE = "mmBanditCaptain0";
const OFFER = /Siphon Life|Soul Drinker/i;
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

// covers: the boon lent to a temporary bearer gives cold and necrotic resistance; an ally beside it dropping to 0 offers
// nothing; a foe beside it dropping to 0 offers the heal, which, taken, brings the bearer from 10 to 60 hit points (or its maximum) and spends
// the item's single use.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const mine = await h.cast({ bearer: BEARER, ally: BEARER }, { near: "Cible lointaine", disposition: 1 });
  const { bearer, ally } = mine ?? {};
  const foe = bearer && ally ? (await h.cast({ foe: FOE }, { near: "Lanceur", disposition: -1 }))?.foe ?? null : null;
  if (!bearer || !ally || !foe) { h.expect(false, "the creatures could not be placed"); return; }
  const itemId = await h.give(bearer, ITEM);
  await h.pause(1000);
  const foeAt = await h.script(BESIDE(bearer.id, foe.id, []));
  if (!foeAt) { h.expect(false, "no free square beside the bearer"); return; }
  await ctx.call("move-token", { tokenId: foe.id, x: foeAt.x, y: foeAt.y, elevation: 0 });
  await h.pause(800);
  const allyAt = await h.script(BESIDE(bearer.id, ally.id, [foeAt]));
  if (!allyAt) { h.expect(false, "no second free square beside the bearer"); return; }
  await ctx.call("move-token", { tokenId: ally.id, x: allyAt.x, y: allyAt.y, elevation: 0 });
  await h.pause(1000);

  const actor = h.actorOf(bearer);
  const resists = async () => (await h.script(`return [...(${actor}?.system.traits.dr.value ?? [])];`)) ?? [];
  const granted = await h.until(async () => {
    const list = await resists();
    return list.includes("cold") && list.includes("necrotic");
  }, 16);
  h.log(`resistances: ${JSON.stringify(await resists())}`);
  h.expect(granted, "check 1: the bearer resists cold and necrotic damage");

  // Everyone is asked for their reaction during the run, then the setting is put back.
  const asked = await ctx.engine("setting", { key: "reactionPrompts", value: "ask" });
  ctx.restore(() => ctx.engine("setting", { key: "reactionPrompts", value: asked?.before ?? "level" }).catch(() => {}));
  const hpOf = async () => { const v = await h.hp(bearer); return typeof v === "number" ? v : Number(v?.value); };
  const uses = () => h.script(`return ${actor}?.items.get(${JSON.stringify(itemId)})?.system.uses?.spent ?? null;`);

  // Windows opened within `ms`: the boon's offer is taken when `take`, any other answered with nothing.
  const watch = async (ms, take) => {
    let offered = false;
    for (const stop = Date.now() + ms; Date.now() < stop;) {
      const r = await ctx.call("list-dialogs", { dialogsOnly: true, waitMs: 800 }).catch(() => null);
      const open = (r?.windows ?? [])[0] ?? null;
      if (!open) continue;
      const offer = (open.buttons ?? []).find((b) => OFFER.test(b.label ?? "")) ?? null;
      if (offer) offered = true;
      await ctx.call("answer-dialog", { id: open.id, button: offer && take ? offer.action ?? offer.label : "none" }).catch(() => {});
      if (offer && take) break;
    }
    return offered;
  };

  await h.setHp(bearer, 10);
  await h.pause(1500);
  await watch(3000, false);

  // An ally beside the bearer drops to 0: no offer.
  await h.hpThroughActor(ally, 0);
  const forAlly = await watch(8000, false);
  h.log(`offered when the ally dropped: ${forAlly}`);
  h.expect(!forAlly, "check 2: an ally dropping to 0 hit points offers nothing");

  // A foe beside the bearer drops to 0: the offer, taken.
  const spentBefore = await uses();
  await h.hpThroughActor(foe, 0);
  const forFoe = await watch(20000, true);
  const max = Number(await h.script(`return ${actor}?.system.attributes.hp.max ?? null;`));
  const healed = forFoe && await h.until(async () => (await hpOf()) === Math.min(max, 60), 20);
  h.log(`offered when the foe dropped: ${forFoe}, bearer hit points: ${await hpOf()}`);
  h.expect(forFoe && healed, "check 3: a foe dropping to 0 hit points offers the heal, which restores 50 hit points (up to the maximum)");
  const spentAfter = await uses();
  h.log(`item uses spent: ${spentBefore} -> ${spentAfter}`);
  h.expect(Number(spentAfter) === Number(spentBefore) + 1, "check 4: taking it spends the item's use");
});
