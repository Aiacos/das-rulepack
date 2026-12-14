// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./rhw-item-soul-trinkets.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.dnd-ravenloft-horrors-within.options.Item.rhwPRSoulTrinkg0";
// A Finesse weapon of the SRD 2024 (dnd5e equipment24), lent for the run.
const DAGGER = "Compendium.dnd5e.equipment24.Item.phbwepDagger0000";
const FOE = "mmBanditCaptain0";
const SECOND = "rhw-trinket-second";
const ALLY = "rhw-trinket-ally";
// The rogue class of the system's classes compendium, found by its identifier (its levels feed the Sneak Attack dice).
const FIND_ROGUE = `const pack = game.packs.get("dnd5e.classes"); if (!pack) return null;
  const index = await pack.getIndex({ fields: ["system.identifier"] });
  return index.find((e) => e.type === "class" && e.system?.identifier === "rogue")?.uuid ?? null;`;

// A free square sharing a side with a token's footprint (any size), with no wall in between; `me` is the token to be moved.
const BESIDE = (id, me) => `const g = canvas.scene.grid.size; const t = canvas.scene.tokens.get(${JSON.stringify(id)});
  const at = { x: t._source.x, y: t._source.y }; const w = t.width ?? 1; const hh = t.height ?? 1;
  const rest = canvas.scene.tokens.contents.filter((o) => o.id !== ${JSON.stringify(me)} && o.id !== t.id);
  const centre = (p) => ({ x: p.x + g / 2, y: p.y + g / 2 });
  const ring = [];
  for (let i = 0; i < w; i++) { ring.push([i, -1]); ring.push([i, hh]); }
  for (let j = 0; j < hh; j++) { ring.push([-1, j]); ring.push([w, j]); }
  ring.push([-1, -1], [w, -1], [-1, hh], [w, hh]);   // the corners are within 5 feet too
  for (const [dx, dy] of ring) {
    const c = { x: at.x + dx * g, y: at.y + dy * g };
    if (c.x < 0 || c.y < 0 || c.x + g > canvas.dimensions.sceneWidth + canvas.dimensions.sceneX
      || c.y + g > canvas.dimensions.sceneHeight + canvas.dimensions.sceneY) continue;
    if (rest.some((o) => o._source.x < c.x + g && c.x < o._source.x + (o.width ?? 1) * g
      && o._source.y < c.y + g && c.y < o._source.y + (o.height ?? 1) * g)) continue;
    const from = { x: at.x + Math.min(Math.max(dx, 0), w - 1) * g, y: at.y + Math.min(Math.max(dy, 0), hh - 1) * g };
    if (["move", "sight"].some((type) => CONFIG.Canvas.polygonBackends[type]
      .testCollision(centre(from), centre(c), { type, mode: "any" }))) continue;
    return c;
  }
  return null;`;

// covers: with no Wails item on the rogue, a dagger hit with Sneak Attack (an ally beside the foe) offers the trinket; a second
// foe nearby is chosen, takes necrotic damage from the trinket's activity, and one trinket is spent.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const caster = await h.caster();
  const foe = caster ? await h.target(FOE, "Lanceur") : null;
  if (!caster || !foe) { h.expect(false, "the creatures could not be placed"); return; }
  const allies = await h.cast({ [ALLY]: FOE }, { near: "rulepack-target", disposition: 1 });
  const others = await h.cast({ [SECOND]: FOE }, { near: "rulepack-target", disposition: -1 });
  const second = others?.[SECOND] ?? null;
  if (!allies?.[ALLY] || !second) { h.expect(false, "the ally or the second foe could not be placed"); return; }
  // The ally moved onto a free square touching the foe: Sneak Attack needs it within 5 feet of the target.
  const spot = await h.script(BESIDE(foe.id, allies[ALLY].id));
  if (!spot) { h.expect(false, "no free square beside the foe for the ally"); return; }
  await ctx.call("move-token", { tokenId: allies[ALLY].id, x: spot.x, y: spot.y, elevation: 0 });
  await h.pause(800);
  const actor = h.actorOf(caster);

  // Five rogue levels, a Sneak Attack feature made for the run (the engine knows it by its identifier), the trinkets, a dagger.
  const rogue = await h.script(FIND_ROGUE);
  if (!rogue) { h.expect(false, "no rogue class in the system's classes compendium"); return; }
  await ctx.ensureItem(caster, rogue, { system: { levels: 5 } });
  const sneak = await h.script(`const [it] = await ${actor}.createEmbeddedDocuments("Item", [{ name: "Sneak Attack (trinket test)",
    type: "feat", system: { identifier: "sneak-attack" } }]); return it?.id ?? null;`);
  if (sneak) ctx.restore(() => h.script(`await ${actor}.items.get(${JSON.stringify(sneak)})?.delete(); return true;`).catch(() => {}));
  const itemId = await h.give(caster, ITEM);
  const daggerId = await ctx.ensureItem(caster, DAGGER, { system: { equipped: true, proficient: 1 }, byUuid: true });
  await h.pause(1500);
  // The trinket count reads a subclass scale the run does not lend: three trinkets, none spent, set on the lent copy.
  await h.script(`await ${actor}.items.get(${JSON.stringify(itemId)})?.update({ "system.uses.max": "3", "system.uses.spent": 0 });
    return true;`);
  const attackId = await h.script(`return ${actor}?.items.get(${JSON.stringify(daggerId)})`
    + `?.system.activities.find((a) => a.type === "attack")?.id ?? null;`);
  if (!sneak || !attackId) { h.expect(false, "the Sneak Attack feature or the dagger could not be set up"); return; }
  const spent = () => h.script(`return ${actor}.items.get(${JSON.stringify(itemId)})?.system.uses.spent ?? null;`);

  await h.setHp(foe, 50);
  await h.setHp(second, 40);
  await h.pause(800);
  const before = { spent: await spent(), hp: await h.hp(second) };

  // One dagger attack, its d20 forced to 20 (it hits); the engine's question after the Sneak Attack damage answered by name.
  await ctx.engine("rigD20", { face: 20, count: 1 });
  const u = await ctx.use({ tokenId: caster.id, itemId: daggerId, activityId: attackId, targetTokenIds: [foe.id], consume: false });
  if (!u?.usageMessageId) { h.expect(false, "the dagger attack was refused"); return; }
  const settled = ctx.settle(u.usageMessageId, { timeoutMs: 60000 }).catch(() => null);
  // The token's name on the scene (the world prefixes an adjective and numbers the copies): the question lists that name.
  const secondName = await h.script(`return canvas.scene.tokens.get(${JSON.stringify(second.id)})?.name ?? null;`);
  const asked = await h.answerLabel(secondName ?? SECOND, 40);
  await settled;
  let hpAfter = await h.hp(second);
  for (let k = 0; k < 20 && asked && !(hpAfter < before.hp); k++) { await h.pause(500); hpAfter = await h.hp(second); }
  await h.pause(1500);
  const necrotic = (await ctx.messagesSince(u.usageMessageId)).filter((m) => m.type === "damage")
    .flatMap((m) => m.rolls ?? []).some((r) => r?.options?.type === "necrotic" || (r?.options?.types ?? []).includes("necrotic"));
  const after = await spent();
  h.log(`asked ${asked}; second ${before.hp} -> ${hpAfter}; necrotic roll ${necrotic}; trinkets spent ${before.spent} -> ${after}`);

  h.expect(asked, "check 1: after the Sneak Attack damage, the trinket is offered against a second creature, which is chosen");
  h.expect(asked && hpAfter < before.hp && necrotic, "check 2: the second creature takes necrotic damage from the trinket");
  h.expect(Number.isFinite(before.spent) && after === before.spent + 1, "check 3: one soul trinket is spent");
});
