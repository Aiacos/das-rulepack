// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import(
  "./wow-monster-lich-king-arthas-reaction-defile.json", { with: { type: "json" } })).default;
// The monster is placed from its compendium actor (a full uuid); the reaction is its own embedded item
// (...Actor.wowLichKingArtFi.Item.tFsOeDUaEfn2Inzv), whose activities are used on the placed actor.
const CREATURE = "Compendium.dnd-world-warcraft.actors.Actor.wowLichKingArtFi";
const ITEM = "tFsOeDUaEfn2Inzv";
const CURSE = "7nVTKGc1SHpZjYLe";
const EFFECT = "4Me0ktecGhhqzE0c";
const FOE = "mmBanditCaptain0";
// Under a bandit captain's maximum, and above 20 (the most 2d10 can deal).
const HP = 40;

// covers: the curse placed on a foe during Arthas's turn is still there when the foe's turn starts; when that turn ends the
// rule removes it and the burst hits a second foe standing beside it (2 to 20 necrotic). Without the rule the curse is only
// marked expired in combat and nobody takes damage.

// A page script: a free square touching a token's footprint (any size), clear of every other token, walls and sight blockers.
const BESIDE = (id, me) => `const g = canvas.scene.grid.size; const t = canvas.scene.tokens.get(${JSON.stringify(id)});
  const at = { x: t._source.x, y: t._source.y }; const n = Math.max(1, Math.round(t.width ?? 1));
  const rest = canvas.scene.tokens.contents.filter((o) => o.id !== ${JSON.stringify(me)});
  const centre = (p) => ({ x: p.x + g / 2, y: p.y + g / 2 });
  const ring = [];
  for (let i = -1; i <= n; i++) for (let j = -1; j <= n; j++) if (i === -1 || j === -1 || i === n || j === n) ring.push([i, j]);
  for (const [dx, dy] of ring) {
    const c = { x: at.x + dx * g, y: at.y + dy * g };
    if (c.x < canvas.scene.dimensions.sceneRect.x || c.y < canvas.scene.dimensions.sceneRect.y) continue;
    if (rest.some((o) => o._source.x < c.x + g && c.x < o._source.x + (o.width ?? 1) * g
      && o._source.y < c.y + g && c.y < o._source.y + (o.height ?? 1) * g)) continue;
    const near = { x: at.x + Math.min(Math.max(dx, 0), n - 1) * g, y: at.y + Math.min(Math.max(dy, 0), n - 1) * g };
    if (["move", "sight"].some((type) => CONFIG.Canvas.polygonBackends[type]
      .testCollision(centre(near), centre(c), { type, mode: "any" }))) continue;
    return c;
  }
  return null;`;

export default handWritten(json, async (h) => {
  const { ctx } = h;
  const cast = await h.cast({ arthas: CREATURE }, { near: "Lanceur", disposition: 1 });
  const arthas = cast?.arthas ?? null;
  const foes = arthas ? await h.cast({ victim: FOE, bystander: FOE }, { near: "Cible", disposition: -1 }) : null;
  const { victim, bystander } = foes ?? {};
  if (!arthas || !victim || !bystander) { h.expect(false, "the creatures could not be placed"); return; }
  await h.pause(1000);
  // The bystander moved onto a free square touching the victim: well inside the burst's 10 feet.
  const spot = await h.script(BESIDE(victim.id, bystander.id));
  if (!spot) { h.expect(false, "no free square beside the victim"); return; }
  await ctx.call("move-token", { tokenId: bystander.id, x: spot.x, y: spot.y, elevation: 0 });
  await h.pause(800);
  await h.setHp(victim, HP);
  await h.setHp(bystander, HP);

  // The curse effect's name, read from Arthas's own item: the copy the activity places carries it.
  const name = await h.script(`return ${h.actorOf(arthas)}?.items.get(${JSON.stringify(ITEM)})?.effects
    .get(${JSON.stringify(EFFECT)})?.name ?? null;`);
  const placed = await h.fresh(victim);
  const curses = async () => (await placed()).filter((e) => e.name === name).length;

  // A combat with Arthas first, then the victim.
  if (!(await h.combat(arthas, victim))) return;
  await h.pause(800);

  // On Arthas's turn, the utility activity places the curse on the victim (nothing to resolve: ctx.use, read on the actor).
  const used = await ctx.use({ tokenId: arthas.id, itemId: ITEM, activityId: CURSE, targetTokenIds: [victim.id], consume: false });
  if (used?.usageMessageId) await ctx.settle(used.usageMessageId).catch(() => null);
  const on = await h.until(async () => (await curses()) === 1, 16);
  h.log(`curse name: ${name}; used: ${used?.used !== false}; curses on the victim: ${await curses()}`);
  h.expect(!!name && on && (await h.hp(bystander)) === HP, "check 1: the curse is on the victim and the bystander is untouched");
  if (!on) return;

  // The victim's turn starts: the curse lasts to the end of that turn.
  if (!(await h.nextTurn())) return;
  await h.pause(1500);
  const still = await curses();
  const early = await h.hp(bystander);
  h.log(`victim's turn starts: curses ${still}, bystander ${early}`);
  h.expect(still === 1 && early === HP, "check 2: at the start of the victim's turn the curse holds and no burst has gone off");

  // The victim's turn ends: the curse is removed and the burst hits the bystander.
  if (!(await h.nextTurn())) return;
  await h.until(async () => (await curses()) === 0 && (await h.hp(bystander)) < HP, 20);
  const left = await curses();
  const hp = await h.hp(bystander);
  h.log(`victim's turn ends: curses ${left}, bystander ${HP} -> ${hp}`);
  h.expect(left === 0 && HP - hp >= 2 && HP - hp <= 20,
    `check 3: the curse ends with the victim's turn and the burst deals 2d10 to the creature beside it (${HP} -> ${hp})`);
});
