// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./tce-feature-barbarian-beast-14-call-the-hunt.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.dnd-tashas-cauldron.tcoe-character-options.Item.tcoebeaCallTheHu";
const HUNT = "Dz19KRzWnKWKW9xn";
const MARK = "2H2oZFQ1fjbnuQ4U";
const RAGE = "Compendium.dnd-players-handbook.classes.Item.phbbrbRage000000";
const RAGE_ACTIVATE = "dnd5eactivity000";
const CAPTAIN = "mmBanditCaptain0";
// The captain's scimitar (its item and attack activity on the cast creature), as other played scenarios use it.
const SCIMITAR = { itemId: "w3cX0piuU875Hc2M", activityId: "YOx3cikY6oPu6Ojh" };
// A free square beside a token, with no wall in between, other than the squares already taken.
const BESIDE = (id, me, taken) => `const g = canvas.scene.grid.size; const t = canvas.scene.tokens.get(${JSON.stringify(id)});
  const at = { x: t._source.x, y: t._source.y }; const taken = ${JSON.stringify(taken)};
  const rest = canvas.scene.tokens.contents.filter((o) => o.id !== ${JSON.stringify(me)} && o.id !== t.id);
  const centre = (p) => ({ x: p.x + g / 2, y: p.y + g / 2 });
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) {
    const c = { x: at.x + dx * g, y: at.y + dy * g };
    if (taken.some((o) => o.x === c.x && o.y === c.y)) continue;
    if (rest.some((o) => o._source.x < c.x + g && c.x < o._source.x + (o.width ?? 1) * g
      && o._source.y < c.y + g && c.y < o._source.y + (o.height ?? 1) * g)) continue;
    if (["move", "sight"].some((type) => CONFIG.Canvas.polygonBackends[type]
      .testCollision(centre(at), centre(c), { type, mode: "any" }))) continue;
    return c;
  }
  return null;`;

// covers: outside Rage the marking use meets the needs-effect warning; in Rage an ally is marked, its first scimitar hit on
// its own turn carries an extra 1d6 roll, and its second hit that turn does not.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const barbarian = await h.caster();
  const own = await h.cast({ ally: CAPTAIN }, { near: "Cible lointaine", disposition: 1 });
  const ally = own?.ally;
  const others = ally ? await h.cast({ foe: CAPTAIN }, { near: "Lanceur", disposition: -1 }) : null;
  const foe = others?.foe;
  if (!barbarian || !ally || !foe) { h.expect(false, "the creatures could not be placed"); return; }
  const actor = h.actorOf(barbarian);
  const rageId = await h.give(barbarian, RAGE);
  const itemId = await h.give(barbarian, ITEM);
  await h.pause(1000);

  // The ally beside the barbarian (well within 30 feet), the foe beside the ally.
  const allyAt = await h.script(BESIDE(barbarian.id, ally.id, []));
  if (!allyAt) { h.expect(false, "no free square beside the barbarian"); return; }
  await ctx.call("move-token", { tokenId: ally.id, x: allyAt.x, y: allyAt.y, elevation: 0 });
  await h.pause(800);
  const foeAt = await h.script(BESIDE(ally.id, foe.id, [allyAt]));
  if (!foeAt) { h.expect(false, "no free square beside the ally"); return; }
  await ctx.call("move-token", { tokenId: foe.id, x: foeAt.x, y: foeAt.y, elevation: 0 });
  await h.pause(1000);

  // The name of the item's own mark: the copy the activity places carries it.
  const name = await h.script(`return ${actor}.items.get(${JSON.stringify(itemId)})?.effects.get(${JSON.stringify(MARK)})?.name ?? null;`);
  const placed = await h.fresh(ally);
  const marked = async () => (await placed()).filter((e) => e.name === name);
  const closeLegality = () => h.script(`for (const app of [...foundry.applications.instances.values()]) {
      if (app.rendered && app.options?.classes?.includes("dnd5e-combat-legality")) await app.close(); }
    return true;`);

  // Check 1: not raging, the marking activity used as a player would meets the engine's needs-effect warning.
  // A creature is targeted first, as a player would: with no target the engine stops the use before it looks at the limits.
  await h.script(`canvas.tokens.setTargets([${JSON.stringify(ally.id)}]); return true;`);
  await h.playerUse({ caster: barbarian, itemId, activityId: HUNT });
  const warned = await h.warned("needsEffect");
  await h.pause(1500);
  await closeLegality();
  h.expect(!!name && warned && (await marked()).length === 0,
    "check 1: outside Rage the hunting party use is stopped by the needs-effect warning and nobody is marked");

  // The Rage entered as the player would; then the ally marked (a utility use: read on the ally, not settled).
  const mine = await h.fresh(barbarian);
  await h.script(`${actor}.items.get(${JSON.stringify(rageId)}).system.activities`
    + `.get(${JSON.stringify(RAGE_ACTIVATE)}).use({ consume: false }, { configure: false }); return true;`);
  const raging = await h.until(async () => (await mine()).length > 0, 16);
  await ctx.use({ tokenId: barbarian.id, itemId, activityId: HUNT, targetTokenIds: [ally.id], consume: false });
  const on = await h.until(async () => (await marked()).length > 0, 16);
  h.log(`raging: ${raging}, ally marked: ${on}`);
  if (!raging || !on) { h.expect(false, "the Rage or the ally's mark never came"); return; }

  // A combat with the ally first: its own turn.
  if (!(await h.combat(ally, foe))) return;

  // One scimitar hit of the ally on the foe (attacks again until one hits): the damage roll formulas of that hit.
  const hitRolls = async () => {
    for (let n = 0; n < 15; n++) {
      await h.setHp(foe, 200);
      const since = await ctx.lastMessageId();
      const u = await ctx.use({ tokenId: ally.id, ...SCIMITAR, targetTokenIds: [foe.id], consume: false });
      const r = u?.usageMessageId ? await ctx.settle(u.usageMessageId, { timeoutMs: 45000 }).catch(() => null) : null;
      if (!(r?.targets ?? []).some((t) => t.hit === true)) continue;
      await h.pause(4000);
      const msgs = await ctx.messagesSince(since);
      return msgs.filter((m) => m.type === "damage").flatMap((m) => (m.rolls ?? []).map((x) => String(x.formula).trim()));
    }
    return null;
  };
  const first = await hitRolls();
  const second = first ? await hitRolls() : null;
  h.log(`first hit rolls: ${JSON.stringify(first)}; second hit, same turn: ${JSON.stringify(second)}`);
  h.expect(!!first && first.slice(1).includes("1d6"),
    "check 2: the marked ally's first hit on its own turn carries an extra 1d6 damage roll");
  h.expect(!!second && second.length > 0 && !second.slice(1).includes("1d6"),
    "check 3: its second hit in the same turn carries no extra die");
});
