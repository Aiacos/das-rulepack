// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./xge-feature-barbarian-ancestral-guardian-3-ancestral-protectors.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.world.ddb-base-world-ddb-classes.Item.AmoZFP4rsqz3hTaj";
const EFFECT = "TWiCCMvM4ubegaI1";
const PHB = "Compendium.dnd-players-handbook.classes.Item";
const RAGE = `${PHB}.phbbrbRage000000`;
const RAGE_ACTIVATE = "dnd5eactivity000";
const STRIKE = `${PHB}.phbmnkUnarmedStr`;
const FOE = "mmBanditCaptain0";
const ALLY = "mmBandit00000000";
// A page script: a free square beside a token, clear of other tokens, walls and sight blockers, or null.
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
// A page script: the first weapon of a token's actor that carries an attack activity, or null.
const WEAPON = (tokenId) => `const actor = canvas.scene.tokens.get(${JSON.stringify(tokenId)})?.actor;
  const w = (actor?.items ?? []).find((i) => (i.type === "weapon") && i.system.activities.some((a) => a.type === "attack"));
  return w ? w.id : null;`;

// covers: the item's marker is off outside Rage and on in Rage; a hit in Rage offers the mark and places it on the foe; the
// marked foe has Disadvantage against an ally, none against the barbarian; the mark ends at the barbarian's next turn.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const barbarian = await h.caster();
  const foe = await h.target(FOE, "Lanceur");
  if (!foe) return;
  const others = await h.cast({ ally: ALLY }, { near: "Cible lointaine", disposition: 1 });
  const ally = others?.ally;
  if (!ally) { h.expect(false, "the ally could not be placed"); return; }
  const rageId = await h.give(barbarian, RAGE);
  const strikeId = await h.give(barbarian, STRIKE);
  const itemId = await h.give(barbarian, ITEM);
  await h.pause(1500);
  const actor = h.actorOf(barbarian);
  const itemName = await h.script(`return ${actor}.items.get(${JSON.stringify(itemId)})?.name ?? null;`);
  const marker = () => h.script(`const e = ${actor}.items.get(${JSON.stringify(itemId)})?.effects.get(${JSON.stringify(EFFECT)});
    return e ? { disabled: e.disabled === true, name: e.name } : null;`);

  // Outside Rage the item's own marker is switched off by the rule; the Rage entered as a player would, it is switched on.
  const offOutside = await h.until(async () => (await marker())?.disabled === true, 16);
  if (!(await h.combat(barbarian, foe))) return;
  await h.script(`${actor}.items.get(${JSON.stringify(rageId)}).system.activities`
    + `.get(${JSON.stringify(RAGE_ACTIVATE)}).use({ consume: false }, { configure: false }); return true;`);
  const onInRage = await h.until(async () => (await marker())?.disabled === false, 16);
  const effectName = (await marker())?.name ?? null;
  h.log(`item "${itemName}", marker "${effectName}": off outside Rage ${offOutside}, on in Rage ${onInRage}`);
  h.expect(!!itemName && offOutside && onInRage, "check 1: the item's marker is off outside Rage and on once the barbarian rages");

  // Unarmed strikes until one hits; the engine's on-hit window is answered with the button naming the feature.
  const placed = await h.fresh(foe);
  const mark = async () => (await placed()).filter((e) => e.name === effectName || String(e?.origin ?? "").includes(`Item.${itemId}`));
  const known = async () => (await ctx.call("list-dialogs", {})).windows.map((w) => w.id);
  const take = async (ids, ms = 15000) => {
    for (const stop = Date.now() + ms; Date.now() < stop;) {
      const r = await ctx.call("list-dialogs", { dialogsOnly: true, excludeIds: ids, waitMs: 1500, details: true })
        .catch(() => null);
      for (const d of r?.windows ?? []) {
        const labels = (d.buttons ?? []).map((x) => x.label);
        const b = (d.buttons ?? []).find((x) => !!itemName && String(x.label ?? "").includes(itemName));
        if (b) { await ctx.call("answer-dialog", { id: d.id, button: b.action ?? b.label }); return { labels }; }
        h.log(`a window without the feature: ${d.title ?? ""} [${labels.join(", ")}]`);
        const no = (d.buttons ?? []).find((x) => /Cancel|Annuler|No\b/i.test(x.label ?? ""));
        if (no) await ctx.call("answer-dialog", { id: d.id, button: no.action ?? no.label }).catch(() => {});
        ids.push(d.id);
        if (no) return { declined: true, labels };
      }
    }
    return null;
  };
  let asked = null;
  for (let n = 0; n < 15 && !asked; n++) {
    await h.setHp(foe, 200);
    const ids = await known();
    const u = await ctx.use({ tokenId: barbarian.id, itemId: strikeId, activityType: "attack", targetTokenIds: [foe.id] });
    const offered = await take(ids);
    if (offered?.declined) break;
    const r = await ctx.settle(u.usageMessageId, { timeoutMs: 45000 }).catch(() => null);
    if (!(r?.targets ?? []).some((t) => t.hit === true)) continue;
    asked = offered;
  }
  if (!asked) { h.expect(false, "the barbarian never hit the foe with the feature offered (15 tries at most)"); return; }
  const marked = await h.until(async () => (await mark()).length === 1, 16);
  h.log(`offered: ${(asked.labels ?? []).join(", ")} — marks on the foe: ${(await mark()).length}`);
  h.expect(marked, "check 2: on a hit in Rage the feature is offered and its mark is placed on the foe");

  // The marked foe beside an ally: its attack on the ally has the feature's Disadvantage; on the barbarian it has none,
  // and neither has the barbarian's own attack on the foe.
  const allyAt = await h.script(BESIDE(foe.id, ally.id));
  if (!allyAt) { h.expect(false, "no free square beside the foe"); return; }
  await ctx.call("move-token", { tokenId: ally.id, x: allyAt.x, y: allyAt.y, elevation: 0 });
  await h.pause(1000);
  const foeWeapon = await h.script(WEAPON(foe.id));
  if (!foeWeapon) { h.expect(false, `the ${FOE} carries no weapon: nothing could be checked`); return; }
  const fromFeature = (r) => (r?.disadvantage ?? []).some((x) => x === `content.${itemName}`);
  const reasons = (attackerId, targetId, weapon) => ctx.engine("attackReasons", { attackerId, targetId, itemId: weapon });
  const onAlly = await reasons(foe.id, ally.id, foeWeapon);
  const onBarbarian = await reasons(foe.id, barbarian.id, foeWeapon);
  const byBarbarian = await reasons(barbarian.id, foe.id, strikeId);
  h.log(`foe on ally: ${JSON.stringify(onAlly?.disadvantage ?? null)} — foe on barbarian: `
    + `${JSON.stringify(onBarbarian?.disadvantage ?? null)} — barbarian on foe: ${JSON.stringify(byBarbarian?.disadvantage ?? null)}`);
  h.expect(fromFeature(onAlly) && !!onBarbarian && !fromFeature(onBarbarian) && !!byBarbarian && !fromFeature(byBarbarian),
    "check 3: the marked foe has the feature's Disadvantage against the ally only, not against the barbarian nor from him");

  // The foe's turn: the mark holds; the barbarian's next turn: it is gone.
  const foeTurn = await h.nextTurn();
  const held = (await mark()).length === 1;
  const backTurn = await h.nextTurn();
  const gone = await h.until(async () => (await mark()).length === 0, 16);
  h.log(`foe's turn ${foeTurn}: mark held ${held}; barbarian's turn ${backTurn}: mark gone ${gone}`);
  h.expect(foeTurn && held && backTurn && gone, "check 4: the mark lasts through the foe's turn and ends at the barbarian's next turn");
});
