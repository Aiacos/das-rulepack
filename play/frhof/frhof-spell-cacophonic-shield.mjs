// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./frhof-spell-cacophonic-shield.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.dnd-heroes-faerun.options.Item.hofCacophonicShi";
const CAST = "Kp4FocISru3OyCeK";
const SAVE = "lLOy0jFLtFX4TtFv";
const SHIELD = "mFaLCt7nvzFRKyJG";
const FOE = "mmBandit00000000";
const J = (x) => JSON.stringify(x);

// covers: the cast lays a lasting ring on the caster that spares a foe already beside it; the foe ending its turn there, then
// stepping back in on a later turn, is made to save again; ranged shots at the shielded caster get Disadvantage, melee and the
// caster's own shots do not.
//
// The cast is a self utility: dnd5e may leave its effect to the card's apply button, so the use is not awaited; when the
// engine has not put the shield on the caster within a few seconds, the play places it as that button does (placeItemEffect).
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
  ctx.restore(async () => {
    await ctx.call("move-token", { tokenId: foe.id, x: home.x, y: home.y, elevation: home.elevation ?? 0 }).catch(() => {});
  });

  // The item's regions and the effects it left on the caster, taken away at the end.
  const REGIONS = `return canvas.scene.regions.filter((r) => String(r.getFlag("dnd5e", "item") ?? "")
    .endsWith(".Item." + ${J(itemId)})).map((r) => ({ id: r.id, lasting: !!r.getFlag("dnd5e-combat", "area")?.usage }));`;
  const OWN = (tokenId) => `const a = canvas.scene.tokens.get(${J(tokenId)})?.actor;
    return (a?.effects?.contents ?? []).filter((e) => String(e.origin ?? "").includes(${J(`Item.${itemId}`)})).map((e) => e.id);`;
  ctx.restore(async () => {
    const ids = (await h.script(OWN(caster.id)).catch(() => null)) ?? [];
    if (ids.length) await h.script(`await ${h.actorOf(caster)}?.deleteEmbeddedDocuments("ActiveEffect", ${J(ids)}); return true;`).catch(() => null);
    const regions = ((await h.script(REGIONS).catch(() => null)) ?? []).map((r) => r.id);
    if (regions.length) await h.script(`await canvas.scene.deleteEmbeddedDocuments("Region", ${J(regions)}); return true;`).catch(() => null);
  });
  // The shield on the caster: a copy of the item's effect (its id kept, or its source recorded), enabled.
  const SHIELDED = `const a = ${h.actorOf(caster)};
    return (a?.effects?.contents ?? []).some((e) => !e.disabled && (e.id === ${J(SHIELD)}
      || [e._stats?.duplicateSource, e._stats?.compendiumSource].some((u) => typeof u === "string" && u.endsWith(".ActiveEffect." + ${J(SHIELD)}))));`;

  // The foe's weapons: one whose attack is ranged (the Bandit's crossbow), one whose attack is melee.
  const WEAPON = (kind) => `const actor = canvas.scene.tokens.get(${J(foe.id)})?.actor;
    const w = (actor?.items ?? []).find((i) => (i.type === "weapon")
      && i.system.activities.some((a) => (a.type === "attack") && (a.attack?.type?.value === ${J(kind)})));
    return w ? { id: w.id, name: w.name } : null;`;
  const bow = await h.script(WEAPON("ranged"));
  const blade = await h.script(WEAPON("melee"));
  if (!bow || !blade) { h.expect(false, `the ${FOE} lacks a ranged or a melee weapon: nothing could be checked`); return; }
  // A copy of the crossbow on the caster, for the caster's own shot.
  const lent = await h.script(`const from = canvas.scene.tokens.get(${J(foe.id)})?.actor; const to = ${h.actorOf(caster)};
    const data = from?.items.get(${J(bow.id)})?.toObject(); if (!data || !to) return null; delete data._id;
    const [made] = await to.createEmbeddedDocuments("Item", [data]); return made?.id ?? null;`);
  if (!lent) { h.expect(false, "the crossbow could not be handed to the caster"); return; }
  ctx.restore(() => h.script(`await ${h.actorOf(caster)}?.items.get(${J(lent)})?.delete(); return true;`).catch(() => null));

  // Moves the foe to the first of these offsets (in squares from the caster) it really reaches.
  const moveTo = async (cells) => {
    for (const [dx, dy] of cells) {
      const to = { x: cPos.x + dx * grid, y: cPos.y + dy * grid };
      await ctx.call("move-token", { tokenId: foe.id, ...to, elevation: cPos.elevation ?? 0 }).catch(() => null);
      await h.pause(1200);
      const at = await ctx.position(foe);
      if (at.x === to.x && at.y === to.y) return { dx, dy };
    }
    return null;
  };
  const beside = await moveTo([[1, 0], [-1, 0], [0, 1], [0, -1]]);
  if (!beside) { h.expect(false, "no free square beside the caster for the foe"); return; }

  if (!(await h.combat(caster, foe))) return;

  // 1. The cast: the ring is laid on the caster, lasting, and the foe already in it is left alone.
  const used = await ctx.use({ tokenId: caster.id, itemId, activityId: CAST, targetTokenIds: [], consume: false,
    usageConfig: { create: { measuredTemplate: false } } });
  if (used?.used === false || !used?.usageMessageId) {
    throw new Error(`the use of activity ${CAST} was refused (${used?.reason ?? used?.error ?? "no usage message"})`);
  }
  const since = used.usageMessageId;
  let zone = null;
  await h.until(async () => (zone = ((await h.script(REGIONS)) ?? []).find((r) => r.lasting) ?? null) !== null, 24);
  let by = "engine";
  if (!(await h.until(async () => (await h.script(SHIELDED)) === true, 12))) {
    by = "apply button (placeItemEffect)";
    const put = await ctx.engine("placeItemEffect", { tokenId: caster.id, casterId: caster.id, itemId, effectId: SHIELD })
      .catch((err) => ({ error: String(err?.message ?? err) }));
    h.log(`shield placed by the engine's test call: ${J(put)}`);
    await h.until(async () => (await h.script(SHIELDED)) === true, 10);
  }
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
  await h.pause(3000);
  const atCast = [...(await ticksFor("enter")), ...(await ticksFor("turnEnd"))];
  const hpAtCast = await h.hp(foe);
  const onFoe = await h.effectsFrom(foe, itemId);
  h.log(`cast: zone ${J(zone)}, shield by ${by} (${await h.script(SHIELDED)}), foe beside at ${beside.dx},${beside.dy},`
    + ` ${atCast.length} replay(s), hp ${hpAtCast}, ${onFoe.length} effect(s) of the item`);
  h.expect(!!zone && atCast.length === 0 && hpAtCast === 100 && onFoe.length === 0,
    "check 1: the cast lays a lasting ring on the caster and does nothing to the foe already inside it");
  if (!zone) return;

  // 2. Turns go on until the foe has ended a turn inside the ring.
  let atEnd = null;
  for (let i = 0; i < 4 && !atEnd; i++) {
    if (!(await h.nextTurn())) break;
    await h.pause(1500);
    atEnd = await replayFor("turnEnd");
  }
  const endActivity = atEnd ? await activityOf(atEnd.id) : null;
  const endRes = atEnd ? await ctx.settle(atEnd.id).catch(() => null) : null;
  const endFoe = (endRes?.targets ?? []).find((t) => String(t.token ?? "").endsWith(`.Token.${foe.id}`)) ?? null;
  h.log(`turn end: ${atEnd ? `replay ${atEnd.id}, activity ${endActivity}, save ${endFoe?.save?.total ?? "none"}` : "no replay"}`);
  h.expect(!!atEnd && endActivity === SAVE && Number.isFinite(endFoe?.save?.total),
    "check 2: the foe ending its turn in the ring makes the item's Constitution save again");
  if (!atEnd) return;

  // 3. On the next turn the foe steps out of the ring (nothing), then back beside the caster (the save again).
  await h.setHp(foe, 100);
  const away = await moveTo([[beside.dx * 4, beside.dy * 4], [beside.dx * 4 + beside.dy, beside.dy * 4 + beside.dx]]);
  const stray = away ? await replayFor("enter", 6) : null;
  const back = away ? await moveTo([[beside.dx, beside.dy]]) : null;
  const again = back ? await replayFor("enter") : null;
  const againActivity = again ? await activityOf(again.id) : null;
  if (again) await ctx.settle(again.id).catch(() => null);
  h.log(`away ${away ? "reached" : "not reached"}: ${stray ? "replay" : "nothing"}; back: ${again ? `replay ${again.id}, activity ${againActivity}` : "nothing"}`);
  h.expect(!!away && !stray && !!again && againActivity === SAVE,
    "check 3: stepping back into the ring on a later turn replays the save, stepping out does not");

  // 4. Thirty feet away, out of the ring: the foe's crossbow shot at the shielded caster has the spell's Disadvantage, its
  // melee attack and the caster's own shot at the foe do not.
  const spellName = await h.script(`return ${h.actorOf(caster)}?.items.get(${J(itemId)})?.name ?? null;`);
  const far = await moveTo([[beside.dx * 6, beside.dy * 6], [-beside.dx * 6, -beside.dy * 6], [beside.dy * 6, beside.dx * 6]]);
  if (!far) { h.expect(false, "check 4: the foe could not be placed 30 feet from the caster"); return; }
  const reasons = (attackerId, targetId, weapon) => ctx.engine("attackReasons", { attackerId, targetId, itemId: weapon }).catch(() => null);
  const fromSpell = (r) => (r?.disadvantage ?? []).some((x) => !!spellName && String(x).includes(spellName));
  const shot = await reasons(foe.id, caster.id, bow.id);
  const swing = await reasons(foe.id, caster.id, blade.id);
  const own = await reasons(caster.id, foe.id, lent);
  h.log(`spell "${spellName}": shot ${J(shot?.disadvantage ?? null)}, melee ${J(swing?.disadvantage ?? null)}, caster's shot ${J(own?.disadvantage ?? null)}`);
  h.expect(!!shot && !!swing && !!own && fromSpell(shot) && !fromSpell(swing) && !fromSpell(own),
    "check 4: a ranged attack at the shielded caster has the spell's Disadvantage; a melee one and the caster's own shot do not");
});
