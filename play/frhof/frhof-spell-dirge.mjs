// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./frhof-spell-dirge.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.dnd-heroes-faerun.options.Item.hofDirge00000000";
const CAST = "6AEnf6WomTBwbtPX";
const SLOW = "VS69LzoYn6mQrNVz";
const FOE = "mmBanditCaptain0";
const J = (x) => JSON.stringify(x);

// covers: the 60-foot ring laid at the cast spares the foe already inside; the foe ending its turn there saves again; on a
// later entry a forced success leaves it slowed and standing, and on another turn a forced failure leaves it prone, not slowed.
//
// The save is forced through the foe's own Constitution save bonus (+50, then -50), put back at the end: the replay is rolled
// by the engine, and an entry counts once per turn, so it cannot be repeated until the wanted outcome comes.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const caster = await h.caster();
  const foe = await h.target(FOE);
  if (!caster || !foe) { h.expect(false, "the creatures could not be placed"); return; }
  const itemId = await h.give(caster, ITEM, { spell: true });
  await h.setHp(foe, 100);
  await h.pause(1000);
  const grid = await ctx.gridSize();
  const cPos = await ctx.position(caster);
  const home = await ctx.position(foe);
  const foeActor = h.actorOf(foe);
  ctx.restore(async () => {
    await ctx.call("move-token", { tokenId: foe.id, x: home.x, y: home.y, elevation: home.elevation ?? 0 }).catch(() => {});
  });
  const bonus0 = await h.script(`return ${foeActor}?.system?.abilities?.con?.bonuses?.save ?? "";`);
  const setBonus = (v) => h.script(`await ${foeActor}?.update({ "system.abilities.con.bonuses.save": ${J(v)} }); return true;`);
  ctx.restore(() => setBonus(bonus0 ?? "").catch(() => null));

  const REGIONS = `return canvas.scene.regions.filter((r) => String(r.getFlag("dnd5e", "item") ?? "")
    .endsWith(".Item." + ${J(itemId)})).map((r) => ({ id: r.id, lasting: !!r.getFlag("dnd5e-combat", "area")?.usage }));`;
  // The item's effects on the foe (origin the lent item), removed between the phases and at the end.
  const CLEAR = `const a = ${foeActor};
    const ids = (a?.effects?.contents ?? []).filter((e) => String(e.origin ?? "").includes(${J(`Item.${itemId}`)})
      || String(e._stats?.duplicateSource ?? "").includes(${J(`Item.${itemId}.ActiveEffect.`)})).map((e) => e.id);
    if (ids.length) await a.deleteEmbeddedDocuments("ActiveEffect", ids); return ids.length;`;
  ctx.restore(async () => {
    await h.script(CLEAR).catch(() => null);
    const regions = ((await h.script(REGIONS).catch(() => null)) ?? []).map((r) => r.id);
    if (regions.length) await h.script(`await canvas.scene.deleteEmbeddedDocuments("Region", ${J(regions)}); return true;`).catch(() => null);
  });
  // The slowing effect on the foe: a copy of the item's effect (its source recorded, or its name and the item as origin).
  const SLOWED = `const a = ${foeActor};
    const name = ${h.actorOf(caster)}?.items.get(${J(itemId)})?.effects.get(${J(SLOW)})?.name ?? null;
    return (a?.effects?.contents ?? []).some((e) => !e.disabled && (e.id === ${J(SLOW)}
      || [e._stats?.duplicateSource, e._stats?.compendiumSource].some((u) => typeof u === "string" && u.endsWith(".ActiveEffect." + ${J(SLOW)}))
      || (!!name && e.name === name && String(e.origin ?? "").includes(${J(`Item.${itemId}`)}))));`;
  // The engine's "creatures of your choice" window, if it opens at the cast: confirmed as checked (the foes).
  const PICK_OK = `const b = document.querySelector('.dnd5e-combat-pick button[data-action="ok"]'); if (!b) return false; b.click(); return true;`;

  // Moves the foe to the first of these points it really reaches.
  const moveTo = async (points) => {
    for (const to of points) {
      await ctx.call("move-token", { tokenId: foe.id, x: to.x, y: to.y, elevation: home.elevation ?? 0 }).catch(() => null);
      await h.pause(1200);
      const at = await ctx.position(foe);
      if (at.x === to.x && at.y === to.y) return to;
    }
    return null;
  };
  // Fifteen squares or more from the caster (75 feet): out of the 60-foot ring, on either side, a row up or down if held.
  const outside = [15, 16, -15].flatMap((dx) => [0, 1, -1].map((dy) => ({ x: cPos.x + dx * grid, y: cPos.y + dy * grid })));

  if (!(await h.combat(caster, foe))) return;

  // 1. The cast: the ring is laid on the caster, lasting, and the foe already inside it is left alone.
  const used = await ctx.use({ tokenId: caster.id, itemId, activityId: CAST, targetTokenIds: [], consume: false,
    usageConfig: { create: { measuredTemplate: false } } });
  if (used?.used === false || !used?.usageMessageId) {
    throw new Error(`the use of activity ${CAST} was refused (${used?.reason ?? used?.error ?? "no usage message"})`);
  }
  const since = used.usageMessageId;
  let zone = null;
  await h.until(async () => {
    await h.script(PICK_OK).catch(() => false);
    return (zone = ((await h.script(REGIONS)) ?? []).find((r) => r.lasting) ?? null) !== null;
  }, 40);
  const tickOf = (m) => m?.flags?.["dnd5e-combat"]?.areaTick ?? m?.flags?.areaTick ?? null;
  const seen = new Set();
  const ticksFor = async (event) => (await ctx.messagesSince(since)).filter((m) => m.type === "usage" && !seen.has(m.id)
    && tickOf(m)?.event === event && String(tickOf(m)?.token ?? "").endsWith(`.Token.${foe.id}`));
  const replayFor = async (event, tries = 16) => {
    for (let k = 0; k < tries; k++) {
      await h.pause(500);
      const [found] = await ticksFor(event);
      if (found) { seen.add(found.id); return found; }
    }
    return null;
  };
  const activityOf = (id) => h.script(`return game.messages.get(${J(id)})?.getAssociatedActivity?.()?.id ?? null;`);
  const foeIn = (res) => (res?.targets ?? []).find((t) => String(t.token ?? "").endsWith(`.Token.${foe.id}`)) ?? null;
  await h.pause(3000);
  const atCast = [...(await ticksFor("enter")), ...(await ticksFor("turnEnd"))];
  const hpAtCast = await h.hp(foe);
  const onFoe = await h.effectsFrom(foe, itemId);
  h.log(`cast: zone ${J(zone)}, ${atCast.length} replay(s), hp ${hpAtCast}, ${onFoe.length} effect(s) of the item`);
  h.expect(!!zone && atCast.length === 0 && hpAtCast === 100 && onFoe.length === 0,
    "check 1: the cast lays a lasting 60-foot ring on the caster and does nothing to the foe already inside it");
  if (!zone) return;

  // 2. Turns go on until the foe has ended a turn inside the ring.
  let atEnd = null;
  for (let i = 0; i < 4 && !atEnd; i++) {
    if (!(await h.nextTurn())) break;
    await h.pause(1500);
    atEnd = await replayFor("turnEnd");
  }
  const endActivity = atEnd ? await activityOf(atEnd.id) : null;
  const endFoe = atEnd ? foeIn(await ctx.settle(atEnd.id).catch(() => null)) : null;
  h.log(`turn end: ${atEnd ? `replay ${atEnd.id}, activity ${endActivity}, save ${endFoe?.save?.total ?? "none"}` : "no replay"}`);
  h.expect(!!atEnd && endActivity === CAST && Number.isFinite(endFoe?.save?.total),
    "check 2: the foe ending its turn in the ring makes the Constitution save again");
  if (!atEnd) return;

  // 3. A later turn: the foe, sure to succeed, leaves the ring and comes back in — the save again, a success: slowed, standing.
  const entry = async (bonus) => {
    await h.pause(1500);
    await h.script(CLEAR);
    await ctx.removeStatusEffects(foe, "prone").catch(() => null);
    await h.setHp(foe, 100);
    await setBonus(bonus);
    await h.pause(800);
    const out = await moveTo(outside);
    const stray = out ? await replayFor("enter", 6) : null;
    const back = out ? await moveTo([home]) : null;
    const tick = back ? await replayFor("enter") : null;
    const activity = tick ? await activityOf(tick.id) : null;
    const res = tick ? foeIn(await ctx.settle(tick.id).catch(() => null)) : null;
    await h.pause(1500);
    return { out: !!out, stray: !!stray, back: !!back, tick: tick?.id ?? null, activity, success: res?.save?.success ?? null,
      prone: await h.hasStatus(foe, "prone"), slowed: (await h.script(SLOWED)) === true };
  };
  const saved = await entry("+50");
  h.log(`forced success: ${J(saved)}`);
  h.expect(saved.out && !saved.stray && saved.activity === CAST && saved.success === true && saved.slowed && !saved.prone,
    "check 3: re-entering the ring on a later turn replays the save; on a success the foe is slowed and not prone");

  // 4. The foe's own turn: sure to fail, out and back in once more — prone, and not slowed.
  if (!(await h.nextTurn())) { h.expect(false, "check 4: the next turn never came"); return; }
  const failed = await entry("-50");
  h.log(`forced failure: ${J(failed)}`);
  h.expect(failed.out && failed.activity === CAST && failed.success === false && failed.prone && !failed.slowed,
    "check 4: on a failed save in the ring the foe is prone and its Speed is not halved");
});
