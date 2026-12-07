// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./xge-feature-ranger-horizon-walker-3-planar-warrior.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.world.ddb-base-world-ddb-classes.Item.A6GVSZRrg7Sw1R8l";
const MARK = "utilityPlWaclass";
const MARK_EFFECT = "Hx2y6j1XwpTLtWl7";
const BEARER = "mmBanditCaptain0";
const FOE = "mmBerserker00000";
const SCIMITAR = { itemId: "w3cX0piuU875Hc2M", activityId: "YOx3cikY6oPu6Ojh" };
// A free square beside a token, with no wall in between.
const BESIDE = (id, me) => `const g = canvas.scene.grid.size; const t = canvas.scene.tokens.get(${JSON.stringify(id)});
  const at = { x: t._source.x, y: t._source.y };
  const rest = canvas.scene.tokens.contents.filter((o) => o.id !== ${JSON.stringify(me)} && o.id !== t.id);
  const centre = (p) => ({ x: p.x + g / 2, y: p.y + g / 2 });
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const c = { x: at.x + dx * g, y: at.y + dy * g };
    if (rest.some((o) => o._source.x < c.x + g && c.x < o._source.x + (o.width ?? 1) * g
      && o._source.y < c.y + g && c.y < o._source.y + (o.height ?? 1) * g)) continue;
    if (["move", "sight"].some((type) => CONFIG.Canvas.polygonBackends[type]
      .testCollision(centre(at), centre(c), { type, mode: "any" }))) continue;
    return c;
  }
  return null;`;

// covers: the mark lands on a foe; the first weapon hit on it that turn adds a force die, a second hit that turn does not;
// the mark is gone once the turn ends.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const cast = await h.cast({ bearer: BEARER }, { near: "Cible lointaine", disposition: 1 });
  const bearer = cast?.bearer;
  const others = bearer ? await h.cast({ foe: FOE }, { near: "Lanceur", disposition: -1 }) : null;
  const foe = others?.foe;
  if (!bearer || !foe) { h.expect(false, "the creatures could not be placed"); return; }
  const itemId = await h.give(bearer, ITEM);
  await h.pause(1000);
  const foeAt = await h.script(BESIDE(bearer.id, foe.id));
  if (!foeAt) { h.expect(false, "no free square beside the bearer"); return; }
  await ctx.call("move-token", { tokenId: foe.id, x: foeAt.x, y: foeAt.y, elevation: 0 });
  await h.pause(1000);
  if (!(await h.combat(bearer, foe))) return;

  // The mark: the item's utility activity on the foe; its copy is read among the effects new on the foe.
  const name = await h.script(`return ${h.actorOf(bearer)}.items.get(${JSON.stringify(itemId)})?.effects
    .get(${JSON.stringify(MARK_EFFECT)})?.name ?? null;`);
  const placed = await h.fresh(foe);
  const marks = async () => (await placed()).filter((e) => (name && e.name === name)
    || (e?.statuses ?? []).includes("marked") || String(e?.origin ?? "").includes(`Item.${itemId}`));
  const used = await ctx.use({ tokenId: bearer.id, itemId, activityId: MARK, targetTokenIds: [foe.id], consume: false });
  if (used?.usageMessageId) await ctx.settle(used.usageMessageId).catch(() => null);
  const marked = await h.until(async () => (await marks()).length >= 1, 16);
  h.log(`mark: effect name ${name}, use ${used?.used !== false && !!used?.usageMessageId}, on the foe ${(await marks()).length}`);
  h.expect(marked, "check 1: the mark activity places the item's mark on the foe");
  if (!marked) return;

  // Scimitar strikes on the marked foe, in the bearer's turn, until one hits (a critical hit counts): the engine lines since.
  const strike = async () => {
    for (let n = 0; n < 20; n++) {
      await h.setHp(foe, 100);
      const mark = (await ctx.engineLog()).length;
      const done = await h.use({ caster: bearer, ...SCIMITAR, targets: [foe], consume: false });
      const outcome = done.outcome(foe);
      if (outcome === "hit" || outcome === "crit") {
        await h.pause(1500);
        const lines = (await ctx.engineLog()).slice(mark).map((l) => l.replace(/^dnd5e-combat \| /, "").slice(0, 160));
        const types = (done.resolution?.damageRoll?.damages ?? []).map((d) => d?.type);
        return { tries: n + 1, outcome, types, lines: lines.filter((l) => /bonus damage|Planar/i.test(l)) };
      }
    }
    return null;
  };

  const first = await strike();
  h.log(`first hit: ${JSON.stringify(first)?.slice(0, 700)}`);
  const added = (first?.lines ?? []).some((l) => /bonus damage: .*\+1d8 force/.test(l));
  h.expect(!!first && added && first.types.includes("force"),
    "check 2: the first weapon hit on the marked foe this turn adds one d8 of force damage");

  const second = await strike();
  h.log(`second hit, same turn: ${JSON.stringify(second)?.slice(0, 700)}`);
  h.expect(!!second && !(second.lines ?? []).some((l) => /bonus damage: .*\+\S+ force/.test(l)) && !second.types.includes("force"),
    "check 3: a second weapon hit on it in the same turn adds no force damage");

  // The turn ends: the mark lasted for that turn only.
  await h.nextTurn();
  const gone = await h.until(async () => (await marks()).length === 0, 16);
  h.expect(gone, "check 4: the mark is gone once the turn it was placed in has ended");
});
