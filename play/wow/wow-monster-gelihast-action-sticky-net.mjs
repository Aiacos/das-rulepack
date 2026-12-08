// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import(
  "./wow-monster-gelihast-action-sticky-net.json", { with: { type: "json" } })).default;
// The monster is placed from its compendium actor (a full uuid); the action is its own embedded item
// (...Actor.wowGelihastq9HfM.Item.ThcZcjkmVR6cDKaX), used on the placed actor.
const CREATURE = "Compendium.dnd-world-warcraft.actors.Actor.wowGelihastq9HfM";
const ITEM = "ThcZcjkmVR6cDKaX";
const SAVE = "3YdY9NwzeZAD2cQP";
const FOE = "mmBanditCaptain0";

// covers: a Medium foe forced to fail the net's save is Restrained; the same kind of foe made Huge succeeds without a roll and
// stays free (the rule's size gate: without it the forced 1 would fail and restrain it).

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
const UNRIG = "CONFIG.Dice.randomUniform = foundry.dice.MersenneTwister.random; return true;";

export default handWritten(json, async (h) => {
  const { ctx } = h;
  const cast = await h.cast({ gelihast: CREATURE }, { near: "Lanceur", disposition: 1 });
  const gelihast = cast?.gelihast ?? null;
  const foes = gelihast ? await h.cast({ small: FOE, big: FOE }, { near: "Cible", disposition: -1 }) : null;
  const { small, big } = foes ?? {};
  if (!gelihast || !small || !big) { h.expect(false, "the creatures could not be placed"); return; }
  await h.pause(1000);
  // Both foes beside Gelihast: the net reaches 15 feet.
  for (const foe of [small, big]) {
    const spot = await h.script(BESIDE(gelihast.id, foe.id));
    if (!spot) { h.expect(false, "no free square beside Gelihast"); return; }
    await ctx.call("move-token", { tokenId: foe.id, x: spot.x, y: spot.y, elevation: 0 });
    await h.pause(800);
  }
  ctx.restore(() => h.script(UNRIG).catch(() => {}));

  // One net thrown at `foe`, its d20 forced to 1, nothing consumed.
  const net = async (foe) => {
    await ctx.engine("rigD20", { face: 1, count: 1 });
    const done = await h.use({ caster: gelihast, itemId: ITEM, activityId: SAVE, targets: [foe], consume: false });
    await h.script(UNRIG);
    await h.pause(2500);
    return done;
  };

  // A Medium foe: the forced 1 fails, and the text layer's restraint holds it.
  const first = await net(small);
  const held = await h.until(() => h.hasStatus(small, "restrained"), 12);
  h.log(`Medium foe, forced 1: ${first.outcome(small)}, restrained ${held}`);
  h.expect(first.outcome(small) === "failedSave" && held, "check 1: a Medium foe that fails the net's save is Restrained");

  // The second foe made Huge for the run.
  ctx.restore(() => h.script(`await ${h.actorOf(big)}?.update({ "system.traits.size": "med" }); return true;`).catch(() => {}));
  await h.script(`await ${h.actorOf(big)}?.update({ "system.traits.size": "huge" }); return true;`);
  await h.pause(1000);
  const size = await h.script(`return ${h.actorOf(big)}?.system.traits.size ?? null;`);
  h.expect(size === "huge", `check 2: the second foe is Huge for the run (${size})`);
  if (size !== "huge") return;

  // A Huge foe: the same forced 1 is never rolled, the save succeeds by its size, and no restraint lands.
  const second = await net(big);
  const auto = second.of(big)?.save?.auto ?? null;
  const restrained = await h.hasStatus(big, "restrained");
  h.log(`Huge foe, forced 1: ${second.outcome(big)}, auto ${auto}, restrained ${restrained}`);
  h.expect(second.outcome(big) === "savedSave" && String(auto).startsWith("size:") && !restrained,
    "check 3: a Huge foe succeeds on the net's save by its size and is not Restrained");
});
