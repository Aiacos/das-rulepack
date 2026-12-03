// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./xge-spell-sickening-radiance.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.world.ddb-base-world-ddb-spells.Item.ddbSickenRadia14";
const CAST = "utilitySickeRadi";
const ONGOING = "addOngoinSave1II";
const FOE = "mmBanditCaptain0";
const FULL = 100;   // the hit points useUntil gives the target before each try (play/lib/steps.mjs HP)

// covers: a success on the ongoing save costs no hit points; a failure leaves a glowing effect that keeps the foe from being
// invisible; the cast (laid out of combat, over the foe's own square) lays a lasting zone that reruns the ongoing save when the
// foe starts a turn in it and when it walks back in on a later turn, not when it walks out.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const caster = await h.caster();
  const foe = await h.target(FOE);
  if (!caster || !foe) { h.expect(false, "the creatures could not be placed"); return; }
  const itemId = await h.give(caster, ITEM, { spell: true });
  await h.pause(1000);
  const ongoing = { caster, itemId, activityId: ONGOING, targets: [foe] };

  // 1. A success on the ongoing save: the item's data would halve the damage, the rule takes all of it away.
  const saved = await h.useUntil("savedSave", ongoing, foe);
  if (!saved) return;
  const applied = saved.of(foe)?.damage?.applied;
  const hpAfterSave = await h.hp(foe);
  h.log(`saved: applied ${applied ?? "none"}, hp ${hpAfterSave}`);
  h.expect((Number(applied) || 0) === 0 && Number(hpAfterSave) === FULL,
    "check 1: a successful save against the ongoing activity costs no hit points");

  // 2. A failure: the item's effect lands on the foe and carries a light of its own.
  const failed = await h.useUntil("failedSave", ongoing, foe);
  if (!failed) return;
  const LIT = `const a = ${h.actorOf(foe)};
    const own = (a?.effects?.contents ?? []).filter((e) => String(e.origin ?? "").includes(${JSON.stringify(`Item.${itemId}`)}));
    const dims = own.flatMap((e) => (e.system?.changes ?? e.changes ?? []))
      .filter((c) => c.key === "token.light.dim").map((c) => Number(c.value));
    return { effects: own.length, dims, token: canvas.scene.tokens.get(${JSON.stringify(foe.id)})?.light?.dim ?? null };`;
  let lit = null;
  await h.until(async () => ((lit = await h.script(LIT))?.dims ?? []).some((d) => d > 0), 10);
  h.log(`failed: ${JSON.stringify(lit)}`);
  h.expect((lit?.effects ?? 0) >= 1 && (lit?.dims ?? []).some((d) => d > 0),
    "check 2: a failed save leaves the item's effect on the foe, and that effect makes the foe shed light");

  // 3. The glowing foe turns invisible: the invisibility is held suspended while the glow lasts.
  await h.status(foe, "invisible");
  const VEIL = `const a = ${h.actorOf(foe)};
    const inv = (a?.effects?.contents ?? []).filter((e) => e.statuses?.has?.("invisible"));
    return { count: inv.length, active: inv.filter((e) => !e.disabled).length };`;
  let veil = null;
  await h.until(async () => { veil = await h.script(VEIL); return veil?.count > 0 && veil.active === 0; }, 10);
  h.log(`invisible while glowing: ${JSON.stringify(veil)}`);
  h.expect((veil?.count ?? 0) > 0 && veil.active === 0, "check 3: the glowing foe gets no benefit from being invisible");
  await ctx.call("set-status", { tokenId: foe.id, statusId: "invisible", active: false }).catch(() => {});

  // 4. The zone, laid BEFORE any combat (as create-bonfire and the core's zone-soeur / hadar-piegeuse do) and over the foe's own
  // square only (half a square around its centre: the caster and anyone beside it stay out). Laid inside a running combat, the
  // pose's own "enter" replay and the foe's next turn start could share one turn key, and the zone acts once per turn.
  // The cast activity is a utility that rolls nothing: its use is not settled (it has no resolution to wait for).
  await h.setHp(foe, FULL);
  const home = await ctx.position(foe);
  const grid = await ctx.gridSize();
  const box = await ctx.box(foe);
  const used = await ctx.use({ tokenId: caster.id, itemId, activityId: CAST, targetTokenIds: [],
    usageConfig: { create: { measuredTemplate: false } },
    area: { shape: "circle", x: box.x + box.width / 2, y: box.y + box.height / 2, radius: box.width / 2 } });
  if (used?.used === false || !used?.usageMessageId) {
    throw new Error(`the use of activity ${CAST} was refused (${used?.reason ?? used?.error ?? "no usage message"})`);
  }
  const regionId = used.regionId ?? null;
  ctx.restore(async () => {
    if (regionId) await ctx.call("delete-scene-object", { type: "Region", objectId: regionId }).catch(() => {});
    await h.pause(1000);
    await ctx.call("move-token", { tokenId: foe.id, x: home.x, y: home.y, elevation: home.elevation ?? 0 }).catch(() => {});
  });
  const since = used.usageMessageId;
  const zoneState = async () => (regionId
    ? (await ctx.call("get-scene-object", { type: "Region", objectId: regionId }).catch(() => null))?.data?.flags?.["dnd5e-combat"]?.area ?? null
    : null);
  let state = null;
  if (regionId) await h.until(async () => !!(state = await zoneState())?.usage, 10);
  h.log(`cast: region ${regionId ?? "none"}, lasting ${JSON.stringify(state && { on: state.on, activity: state.activity, turnKey: state.turnKey })}`);
  h.expect(!!regionId && !!state?.usage && (state.on ?? []).includes("turnStart") && state.activity === ONGOING,
    "check 4: the cast lays the lasting zone");
  if (!regionId || !state?.usage) return;

  const seen = new Set();
  const tickOf = (m) => m.flags?.["dnd5e-combat"]?.areaTick ?? m.flags?.areaTick ?? null;
  const replaysAgainstFoe = async () => (await ctx.messagesSince(since)).filter((m) => m.type === "usage"
    && String(tickOf(m)?.token ?? "").endsWith(`.Token.${foe.id}`));
  const replayFor = async (event, polls = 16) => {
    for (let k = 0; k < polls; k++) {
      await h.pause(500);
      const found = (await replaysAgainstFoe()).find((m) => !seen.has(m.id) && tickOf(m)?.event === event);
      if (found) { seen.add(found.id); return found; }
    }
    return null;
  };
  // Every replay already made against the foe is set aside (and settled), so a later look sees only new ones.
  const drain = async () => {
    for (const m of await replaysAgainstFoe()) {
      if (seen.has(m.id)) continue;
      seen.add(m.id);
      await ctx.settle(m.id, { timeoutMs: 10000 }).catch(() => null);
    }
  };
  const activityOf = (id) => h.script(`return game.messages.get(${JSON.stringify(id)})?.getAssociatedActivity?.()?.id ?? null;`);

  // The pose may itself make the foe "enter" (out of combat): that replay is settled and set aside.
  await h.pause(2500);
  await drain();

  // 5. A combat starts; turns go on (at most four) until the foe has started a turn inside the zone. Which of the two
  // combatants holds the first turn does not matter.
  await h.setHp(foe, FULL);
  if (!(await h.combat(caster, foe))) return;
  let atStart = await replayFor("turnStart", 6);
  for (let i = 0; i < 4 && !atStart; i++) {
    if (!(await h.nextTurn())) break;
    atStart = await replayFor("turnStart", 8);
  }
  const startActivity = atStart ? await activityOf(atStart.id) : null;
  if (atStart) await ctx.settle(atStart.id).catch(() => null);
  h.log(`turn start: ${atStart ? `replay ${atStart.id}, activity ${startActivity}` : "no replay"}`);
  h.expect(!!atStart && startActivity === ONGOING,
    "check 5: the foe starting its turn in the zone is made to roll the ongoing save again");
  if (!atStart) return;

  // 6. The next turn (the caster's, a new turn for the zone's once-per-turn memory): the foe walks three squares out, then back in.
  await h.setHp(foe, FULL);
  await h.nextTurn();
  await h.pause(1500);
  await drain();
  await ctx.call("move-token", { tokenId: foe.id, x: home.x + 3 * grid, y: home.y, elevation: home.elevation ?? 0 });
  await h.pause(1200);
  const stray = await replayFor("enter", 8);
  await ctx.call("move-token", { tokenId: foe.id, x: home.x, y: home.y, elevation: home.elevation ?? 0 });
  const back = await replayFor("enter");
  const backActivity = back ? await activityOf(back.id) : null;
  if (back) await ctx.settle(back.id).catch(() => null);
  h.log(`leaving: ${stray ? "replay" : "nothing"}; coming back: ${back ? `replay ${back.id}, activity ${backActivity}` : "nothing"}`);
  h.expect(!stray && !!back && backActivity === ONGOING,
    "check 6: walking back into the zone on a new turn reruns the ongoing save, walking out does not");
});
