// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./xge-feature-warlock-hexblade-1-hexblades-curse.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.world.ddb-base-world-ddb-classes.Item.yXhk1I3RVDSMzswd";
const CURSE = "utilityHeCuclass";
const EFFECT = "v74UxTWVmfln2cqx";
// A simple melee weapon of the SRD 2024 (dnd5e equipment24), lent to the caster for the run.
const CLUB = "Compendium.dnd5e.equipment24.Item.phbwepClub000000";
const FOE = "mmBanditCaptain0";
// The warlock class of the DDB Importer's class compendium, found by its identifier (the heal's formula reads its levels).
const WARLOCK_CLASS = `const pack = game.packs.get("world.ddb-base-world-ddb-classes");
  const index = await pack?.getIndex({ fields: ["system.identifier"] });
  return index?.find((e) => e.type === "class" && e.system?.identifier === "warlock")?.uuid ?? null;`;
// A page script: a free square beside a token, clear of other tokens, walls and sight blockers, or null.
const BESIDE = (id, me) => `const g = canvas.scene.grid.size; const t = canvas.scene.tokens.get(${JSON.stringify(id)});
  const at = { x: t._source.x, y: t._source.y };
  const rest = canvas.scene.tokens.contents.filter((o) => o.id !== ${JSON.stringify(me)} && o.id !== t.id);
  const centre = (p) => ({ x: p.x + g / 2, y: p.y + g / 2 });
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) {
    const c = { x: at.x + dx * g, y: at.y + dy * g };
    if (rest.some((o) => o._source.x < c.x + g && c.x < o._source.x + (o.width ?? 1) * g
      && o._source.y < c.y + g && c.y < o._source.y + (o.height ?? 1) * g)) continue;
    if (["move", "sight"].some((type) => CONFIG.Canvas.polygonBackends[type]
      .testCollision(centre(at), centre(c), { type, mode: "any" }))) continue;
    return c;
  }
  return null;`;
// A page script: the damage messages a token has spoken so far, each with its rolls (type, total, formula).
const DAMAGE = (tokenId) => `return game.messages.contents
  .filter((x) => x.type === "damage" && x.speaker?.token === ${JSON.stringify(tokenId)})
  .map((m) => (m.rolls ?? []).map((r) => ({ type: r.options?.type ?? [...(r.options?.types ?? [])][0] ?? null,
    total: r.total, formula: r.formula })));`;

// covers: a club hit on the cursed foe adds the warlock's proficiency bonus; the foe dropping to 0 offers the heal, taken it
// restores the warlock's hit points; the warlock made Incapacitated ends the curse on the foe.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const caster = await h.caster();
  const foe = await h.target(FOE);
  if (!caster || !foe) { h.expect(false, "the creatures could not be placed"); return; }
  const actor = h.actorOf(caster);

  // A warlock level when the compendium has the class, the feature, and an equipped club.
  const warlockClass = await h.script(WARLOCK_CLASS);
  if (warlockClass) await h.give(caster, warlockClass);
  const itemId = await h.give(caster, ITEM);
  const clubId = await ctx.ensureItem(caster, CLUB, { system: { equipped: true, proficient: 1 }, byUuid: true });
  await h.pause(1000);
  const attackId = await h.script(`return ${actor}?.items.get(${JSON.stringify(clubId)})`
    + `?.system.activities.find((a) => a.type === "attack")?.id ?? null;`);
  if (!attackId) { h.expect(false, "the club has no attack activity"); return; }
  const prof = Number(await h.script(`return ${actor}?.system.attributes.prof ?? null;`));
  const effectName = await h.script(`return ${actor}.items.get(${JSON.stringify(itemId)})?.effects.get(${JSON.stringify(EFFECT)})?.name ?? null;`);
  h.log(`warlock class ${warlockClass}, proficiency bonus ${prof}, curse effect ${effectName}`);

  // The foe stands beside the caster.
  const spot = await h.script(BESIDE(caster.id, foe.id));
  if (!spot) { h.expect(false, "no free square beside the caster"); return; }
  await ctx.call("move-token", { tokenId: foe.id, x: spot.x, y: spot.y, elevation: 0 });
  await h.pause(1000);

  // The curse placed on the foe (a utility use: read on the foe, not settled), without spending the feature's use.
  const cursedOn = async () => (await h.effects(foe)).filter((e) => !e.disabled && (e.name === effectName
    || String(e?.origin ?? "").includes(`Item.${itemId}`)));
  const curse = async () => {
    await ctx.use({ tokenId: caster.id, itemId, activityId: CURSE, targetTokenIds: [foe.id], consume: false });
    return h.until(async () => (await cursedOn()).length > 0, 16);
  };
  if (!(await curse())) { h.expect(false, "the curse's effect never reached the foe"); return; }

  // Check 1: club swings until one hits (not a critical); its damage rolls carry a part equal to the proficiency bonus.
  const swing = { caster, itemId: clubId, activityId: attackId, targets: [foe], consume: false };
  let hit = null;
  for (let n = 0; n < 20 && !hit; n++) {
    await h.setHp(foe, 60);
    await h.pause(400);
    const seen = ((await h.script(DAMAGE(caster.id))) ?? []).length;
    const done = await h.use(swing);
    if (done.outcome(foe) !== "hit") continue;
    await h.until(async () => ((await h.script(DAMAGE(caster.id))) ?? []).length > seen, 10);
    hit = ((await h.script(DAMAGE(caster.id))) ?? []).slice(seen).flat();
  }
  h.log(`damage rolls of the hit: ${JSON.stringify(hit)}`);
  h.expect(Number.isFinite(prof) && prof > 0 && !!hit && hit.some((r) => String(r.formula).trim() === String(prof)),
    "check 1: a hit on the cursed foe adds the warlock's proficiency bonus to the damage");

  // Everyone is asked for their reaction during the run, then the setting is put back.
  const asked = await ctx.engine("setting", { key: "reactionPrompts", value: "ask" });
  ctx.restore(() => ctx.engine("setting", { key: "reactionPrompts", value: asked?.before ?? "level" }).catch(() => {}));

  // Checks 2 and 3: the warlock at 1 hit point, the cursed foe dropped to 0; the window that opens is answered with the heal.
  if (!(await cursedOn()).length && !(await curse())) { h.expect(false, "the foe is no longer cursed"); return; }
  await h.setHp(caster, 1);
  await h.setHp(foe, 30);
  await h.pause(800);
  await h.hpThroughActor(foe, 0);
  let offered = null;
  for (const stop = Date.now() + 25000; !offered && Date.now() < stop;) {
    const r = await ctx.call("list-dialogs", { dialogsOnly: true, waitMs: 800 }).catch(() => null);
    const open = (r?.windows ?? [])[0] ?? null;
    if (!open) continue;
    const offer = (open.buttons ?? []).find((b) => /Cursed Target Dies/i.test(b.label ?? "")) ?? null;
    await ctx.call("answer-dialog", { id: open.id, button: offer ? offer.action ?? offer.label : "none" }).catch(() => {});
    if (offer) offered = (open.buttons ?? []).map((b) => b.label);
  }
  h.log(`window at the foe's drop: ${JSON.stringify(offered)}`);
  h.expect(!!offered, "check 2: the cursed foe dropping to 0 hit points offers the warlock the curse's heal");
  const healed = await h.until(async () => (await h.hp(caster)) > 1, 16);
  h.log(`warlock hit points after the heal: ${await h.hp(caster)}`);
  h.expect(healed, "check 3: taken, the heal restores hit points to the warlock");

  // Check 4: the foe back on its feet and still cursed (cursed again if the drop took the curse away), then the warlock is
  // made Incapacitated: the curse ends on the foe.
  await h.setHp(foe, 60);
  await h.pause(800);
  if (!(await cursedOn()).length && !(await curse())) { h.expect(false, "the foe could not be cursed again"); return; }
  await h.status(caster, "incapacitated");
  const ended = await h.until(async () => (await cursedOn()).length === 0, 16);
  h.expect(ended, "check 4: the warlock made Incapacitated ends the curse on the foe");
});
