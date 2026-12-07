// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./frhof-feature-ranger-winter-walker-3-frigid-explorer.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.dnd-heroes-faerun.options.Item.hofWiwFrigidExpl";
// A simple melee weapon of the SRD 2024 (dnd5e equipment24), lent to the caster for the run.
const CLUB = "Compendium.dnd5e.equipment24.Item.phbwepClub000000";
const FOE = "mmBanditCaptain0";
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

// covers: the feature gives its bearer cold resistance; in combat, a club hit adds a cold die that goes through the foe's
// cold resistance; a second hit that turn adds none; on the next turn a hit adds it again.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const caster = await h.caster();
  const foe = await h.target(FOE);
  if (!caster || !foe) { h.expect(false, "the creatures could not be placed"); return; }
  const resists = async (token) => (await h.script(`return [...(${h.actorOf(token)}?.system.traits.dr.value ?? [])];`)) ?? [];

  // Check 1: the bearer resists cold once the feature is held (its data carries no effect for it).
  const before = await resists(caster);
  await h.give(caster, ITEM);
  const granted = await h.until(async () => (await resists(caster)).includes("cold"), 16);
  h.log(`caster resistances before: ${JSON.stringify(before)}, after: ${JSON.stringify(await resists(caster))}`);
  h.expect(!before.includes("cold") && granted, "check 1: holding the feature gives its bearer Resistance to cold");

  // The foe is given cold resistance the same way (the feature lent to it too), then stands beside the caster.
  await h.give(foe, ITEM);
  const foeResists = await h.until(async () => (await resists(foe)).includes("cold"), 16);
  if (!foeResists) { h.expect(false, "the foe could not be made to resist cold"); return; }
  const spot = await h.script(BESIDE(caster.id, foe.id));
  if (!spot) { h.expect(false, "no free square beside the caster"); return; }
  await ctx.call("move-token", { tokenId: foe.id, x: spot.x, y: spot.y, elevation: 0 });
  await h.pause(1000);

  // A club, equipped, lent for the run; its attack activity read on the game master's page.
  const clubId = await ctx.ensureItem(caster, CLUB, { system: { equipped: true, proficient: 1 }, byUuid: true });
  const attackId = await h.script(`return ${h.actorOf(caster)}?.items.get(${JSON.stringify(clubId)})`
    + `?.system.activities.find((a) => a.type === "attack")?.id ?? null;`);
  if (!attackId) { h.expect(false, "the club has no attack activity"); return; }
  const swing = { caster, itemId: clubId, activityId: attackId, targets: [foe], consume: false };
  await h.combat(caster, foe);
  await h.pause(800);

  // Swings until one hits (not a critical), the foe at 60 hit points or its maximum: the rolls of that hit and the hit points it cost.
  const blow = async () => {
    for (let n = 0; n < 20; n++) {
      await h.setHp(foe, 60);
      await h.pause(400);
      const hp0 = await h.hp(foe);   // read back: the foe's maximum may be under 60
      const seen = ((await h.script(DAMAGE(caster.id))) ?? []).length;
      const done = await h.use(swing);
      if (done.outcome(foe) !== "hit") continue;
      await h.until(async () => (await h.hp(foe)) < hp0, 10);
      await h.until(async () => ((await h.script(DAMAGE(caster.id))) ?? []).length > seen, 6);
      const rolls = ((await h.script(DAMAGE(caster.id))) ?? []).slice(seen).flat();
      const typed = (done.resolution?.damageRoll?.damages ?? []).map((d) => d?.type);
      const cold = rolls.some((r) => r.type === "cold") || typed.includes("cold");
      return { rolls, typed, cold, rolled: rolls.reduce((t, r) => t + (Number(r.total) || 0), 0), lost: hp0 - (await h.hp(foe)) };
    }
    return null;
  };

  const first = await blow();
  h.log(`first hit: ${JSON.stringify(first)}`);
  if (!first) { h.expect(false, "the club never hit"); return; }
  h.expect(first.cold, "check 2: a weapon hit adds a cold damage die");
  h.expect(first.rolls.length > 0 && first.lost === first.rolled,
    "check 3: the foe that resists cold loses the whole rolled damage, cold included");

  const second = await blow();
  h.log(`second hit, same turn: ${JSON.stringify(second)}`);
  h.expect(!!second && !second.cold, "check 4: a second hit in the same turn adds no cold die");

  await h.nextTurn();
  const third = await blow();
  h.log(`hit on the next turn: ${JSON.stringify(third)}`);
  h.expect(!!third && third.cold, "check 5: on the next turn a weapon hit adds the cold die again");
});
