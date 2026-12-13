// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./rhw-monster-carrion-stalker-action-stinger.json", { with: { type: "json" } })).default;
// The monster is placed from its compendium actor; its Stinger and Tentacle are its own embedded items (ids from the item uuids).
const CREATURE = "Compendium.dnd-ravenloft-horrors-within.actors.Actor.rhwCarrionStalke";
const STINGER = { itemId: "Un9uL9CKCtllMZMX", activityId: "eqlTEhsT2bqaze89" };
// The attachment comes from the Tentacle rule of the same creature (its mark, read by this rule).
const TENTACLE = { itemId: "4tM280Qr1ZwMvON4", activityId: "x9PcL67HoLAIXKjt" };
const FOE = "mmBanditCaptain0";
const MARK = "rhw-carrion-stalker-attached";

// covers: the stinger rolls normally against a foe the stalker is not attached to; after a tentacle hit attaches it, the
// stinger's roll against that foe has Advantage. Without the rule the second roll is normal too.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const cast = await h.cast({ creature: CREATURE }, { near: "Lanceur", disposition: -1 });
  const creature = cast?.creature;
  const others = creature ? await h.cast({ foe: FOE }, { near: "Cible", disposition: 1 }) : null;
  const foe = others?.foe;
  if (!creature || !foe) { h.expect(false, "the creatures could not be placed"); return; }
  await h.pause(1000);
  // The foe on a free square touching the stalker, with no wall in between (as the played cloaker scenario does).
  const at = await ctx.position(creature);
  const spot = await h.script(`const g = canvas.scene.grid.size;
    const me = canvas.scene.tokens.get(${JSON.stringify(creature.id)});
    const from = { x: ${Number(at.x)}, y: ${Number(at.y)} }; const mw = me.width ?? 1;
    const t = canvas.scene.tokens.get(${JSON.stringify(foe.id)}); const w = t.width ?? 1;
    const rest = canvas.scene.tokens.contents.filter((o) => o.id !== t.id);
    const mid = (p, n) => ({ x: p.x + n * g / 2, y: p.y + n * g / 2 });
    const spots = [];
    for (let dx = -w; dx <= mw; dx++) for (let dy = -w; dy <= mw; dy++) {
      if (dx > -w && dx < mw && dy > -w && dy < mw) continue;
      spots.push({ x: from.x + dx * g, y: from.y + dy * g });
    }
    for (const c of spots) {
      if (rest.some((o) => o._source.x < c.x + w * g && c.x < o._source.x + (o.width ?? 1) * g
        && o._source.y < c.y + w * g && c.y < o._source.y + (o.height ?? 1) * g)) continue;
      if (["move", "sight"].some((type) => CONFIG.Canvas.polygonBackends[type]
        .testCollision(mid(from, mw), mid(c, w), { type, mode: "any" }))) continue;
      return c;
    }
    return null;`);
  if (!spot) { h.expect(false, "no free square beside the stalker"); return; }
  await ctx.call("move-token", { tokenId: foe.id, x: spot.x, y: spot.y, elevation: at.elevation ?? 0 });
  await h.pause(800);

  const marks = async () => Number(await h.script(`return (${h.actorOf(foe)}?.effects ?? [])
    .filter((e) => !e.disabled && e.getFlag("dnd5e-combat", "mark") === ${JSON.stringify(MARK)}).length;`)) || 0;
  // The advantage mode of the stalker's last attack roll (as the played worg scenario reads it).
  const lastMode = () => h.script(`const m = game.messages.contents
    .filter((x) => x.type === "attack" && x.speaker?.token === ${JSON.stringify(creature.id)}).at(-1);
    return m?.rolls?.[0]?.options?.advantageMode ?? null;`);
  // A stinger attack whose d20s are forced to a natural 1 (two draws: one more if rolled with Advantage): it misses, so no
  // saving throw follows, and the roll's mode is read.
  const missedSting = async () => {
    await h.setHp(foe, 100);
    await ctx.engine("rigD20", { face: 1, count: 2 });
    const done = await h.use({ caster: creature, ...STINGER, targets: [foe], consume: false });
    await h.pause(1500);
    return { outcome: done.outcome(foe), mode: await lastMode() };
  };

  // 1. Not attached: the stinger's roll is normal.
  const before = await missedSting();
  h.log(`stinger before the attachment: ${before.outcome}, mode ${before.mode}, marks ${await marks()}`);
  h.expect(before.outcome === "miss" && before.mode === 0, "check 1: unattached, the stinger's attack roll is normal");

  // 2. A tentacle hit attaches the stalker (the Tentacle rule's mark).
  if (!await h.useUntil("hit", { caster: creature, ...TENTACLE, targets: [foe], consume: false }, foe)) return;
  const attached = await h.until(async () => (await marks()) === 1, 12);
  h.expect(attached, "check 2: the tentacle hit leaves the attachment mark on the foe");
  if (!attached) return;

  // 3. Attached: the stinger's roll against the foe has Advantage.
  const after = await missedSting();
  h.log(`stinger while attached: ${after.outcome}, mode ${after.mode}, marks ${await marks()}`);
  h.expect(after.outcome === "miss" && after.mode === 1, "check 3: attached, the stinger's attack roll has Advantage");
});
