// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./wow-spell-emerald-blossom.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.dnd-world-warcraft.spells.Item.wowsplEmeralBlos";
const CONJURE = "4dEvWEKyxOB2L6ED";
const PULSE = "XwmhknjrVSQqqHFs";
const FOE = "mmBanditCaptain0";
const ALLY = "mmKnight00000000";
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

// covers: the bulb's area is laid around a wounded ally and lasts; at the end of the caster's turn it heals that ally by 5,
// and a foe standing in it too is left unhealed.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const caster = await h.caster();
  const foe = await h.target(FOE);
  const cast = foe ? await h.cast({ ally: ALLY }, { near: "Cible lointaine", disposition: 1 }) : null;
  const ally = cast?.ally;
  if (!caster || !foe || !ally) { h.expect(false, "the creatures could not be placed"); return; }
  const itemId = await h.give(caster, ITEM, { spell: true });
  await h.pause(1000);
  if (!(await h.combat(caster, foe))) return;
  await h.setHp(ally, 20);
  await h.setHp(foe, 20);
  await h.pause(800);

  // On the caster's turn: the bulb's area laid around the ally only (a circle of one and a half squares).
  const grid = await ctx.gridSize();
  const box = await ctx.box(ally);
  const used = await ctx.use({ tokenId: caster.id, itemId, activityId: CONJURE, targetTokenIds: [], consume: false,
    usageConfig: { create: { measuredTemplate: false } },
    area: { shape: "circle", x: box.x + box.width / 2, y: box.y + box.height / 2, radius: 1.5 * grid } });
  if (used?.used === false || !used?.usageMessageId) {
    throw new Error(`the use of activity ${CONJURE} was refused (${used?.reason ?? used?.error ?? "no usage message"})`);
  }
  const regionId = used.regionId ?? null;
  if (regionId) ctx.restore(() => ctx.call("delete-scene-object", { type: "Region", objectId: regionId }).catch(() => {}));
  // Past the delay after which the engine removes an instantaneous area.
  await h.pause(5500);
  const state = regionId ? await h.script(`const r = canvas.scene.regions.get(${JSON.stringify(regionId)});
    const a = r?.getFlag("dnd5e-combat", "area") ?? null;
    return r ? { lasting: !!a?.usage, affects: a?.affects ?? null } : null;`) : null;
  h.log(`bulb area: region ${regionId ?? "none"}, state ${JSON.stringify(state)}`);
  h.expect(!!state?.lasting && state.affects === "ally", "check 1: the bulb's area stays on the scene and holds to allies");
  if (!state?.lasting) return;

  // A foe steps into the area beside the ally (nothing is replayed when entering).
  const spot = await h.script(BESIDE(ally.id, foe.id));
  if (!spot) { h.expect(false, "no free square beside the ally"); return; }
  await ctx.call("move-token", { tokenId: foe.id, x: spot.x, y: spot.y, elevation: 0 });
  await h.pause(1200);
  const allyBefore = await h.hp(ally);
  const foeBefore = await h.hp(foe);
  const mark = await ctx.lastMessageId();

  // The caster's turn ends: the area pulses.
  await h.nextTurn();
  const tickOf = (m) => m?.flags?.["dnd5e-combat"]?.areaTick ?? m?.flags?.areaTick ?? null;
  let pulse = null;
  for (let k = 0; k < 20 && !pulse; k++) {
    await h.pause(500);
    pulse = (await ctx.messagesSince(mark)).find((m) => m.type === "usage" && tickOf(m)?.event === "casterPulse") ?? null;
  }
  const pulseActivity = pulse ? await h.script(`return game.messages.get(${JSON.stringify(pulse.id)})?.getAssociatedActivity?.()?.id ?? null;`) : null;
  h.log(`turn end: ${pulse ? `pulse ${pulse.id}, activity ${pulseActivity}` : "no pulse"}`);
  h.expect(!!pulse && pulseActivity === PULSE, "check 2: at the end of the caster's turn the area replays the healing pulse");
  if (!pulse) return;

  const res = await ctx.settle(pulse.id).catch(() => null);
  await h.until(async () => (await h.hp(ally)) !== allyBefore, 12);
  const allyAfter = await h.hp(ally);
  const foeAfter = await h.hp(foe);
  const foeTargeted = (res?.targets ?? []).some((t) => String(t?.token ?? "").endsWith(`.Token.${foe.id}`));
  h.log(`ally ${allyBefore} -> ${allyAfter}; foe ${foeBefore} -> ${foeAfter}; foe among the pulse's targets: ${foeTargeted}`);
  h.expect(allyAfter === allyBefore + 5, "check 3: the ally in the area regains 5 hit points");
  h.expect(foeAfter === foeBefore && !foeTargeted, "check 4: the foe in the area is not healed");
});
