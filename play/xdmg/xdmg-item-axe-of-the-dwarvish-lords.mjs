// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./xdmg-item-axe-of-the-dwarvish-lords.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.dnd-dungeon-masters-guide.equipment.Item.dmgAxeOfTheDwarv";
// The axe's thrown attack (its data already adds one force d8 to it).
const THROW = "DNPpfjzR43pxDMD0";
const WIELDER = "mmBerserker00000";
const GIANT = "mmOgre0000000000";      // a Giant
const OTHER = "mmBanditCaptain0";      // a Humanoid
const TRIES = 20;

// covers: a thrown hit on a Giant rolls two force d8, a thrown hit on a Humanoid only the one of the item's data.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  // A temporary wielder (the arena's own caster carries conditions of its own), and the two creatures it throws at.
  const cast = await h.cast({ wielder: WIELDER }, { near: "Lanceur", disposition: 1 });
  const wielder = cast?.wielder;
  const others = wielder ? await h.cast({ giant: GIANT, other: OTHER }, { near: "Cible", disposition: -1 }) : null;
  const { giant, other } = others ?? {};
  if (!wielder || !giant || !other) { h.expect(false, "the creatures could not be placed"); return; }
  // The axe is lent ready to use (held and attuned).
  const itemId = await ctx.ensureItem(wielder, ITEM, { byUuid: true, ready: true });
  await h.pause(1000);

  // Each target stands on a free square three squares from the wielder (15 feet: within the throw's normal range), with no
  // wall in between, so that the throw is neither at long range nor made beside the target.
  const placeAway = (token) => h.script(`const g = canvas.scene.grid.size;
    const t = canvas.scene.tokens.get(${JSON.stringify(wielder.id)}); const me = canvas.scene.tokens.get(${JSON.stringify(token.id)});
    const at = { x: t._source.x, y: t._source.y }; const w = me.width ?? 1; const hh = me.height ?? 1;
    const rest = canvas.scene.tokens.contents.filter((o) => o.id !== me.id);
    const centre = (p, n = 1, m = 1) => ({ x: p.x + n * g / 2, y: p.y + m * g / 2 });
    const W = canvas.scene.dimensions.sceneRect;
    for (const [dx, dy] of [[3, 0], [-3, 0], [0, 3], [0, -3], [3, 3], [-3, 3], [3, -3], [-3, -3]]) {
      const c = { x: at.x + dx * g, y: at.y + dy * g };
      if (c.x < W.x || c.y < W.y || c.x + w * g > W.x + W.width || c.y + hh * g > W.y + W.height) continue;
      if (rest.some((o) => o._source.x < c.x + w * g && c.x < o._source.x + (o.width ?? 1) * g
        && o._source.y < c.y + hh * g && c.y < o._source.y + (o.height ?? 1) * g)) continue;
      if (["move", "sight"].some((type) => CONFIG.Canvas.polygonBackends[type]
        .testCollision(centre(at), centre(c, w, hh), { type, mode: "any" }))) continue;
      return c;
    }
    return null;`);

  // The damage rolls posted after a usage message, each with its formula and type.
  const rollsAfter = (id) => h.script(`const all = game.messages.contents;
    const i = all.findIndex((m) => m.id === ${JSON.stringify(id)});
    if (i < 0) return [];
    return all.slice(i + 1).flatMap((m) => (m.rolls ?? []).filter((r) => r.options?.type || r.options?.types)
      .map((r) => ({ formula: r.formula, type: r.options?.type ?? (r.options?.types ?? [])[0] ?? null })));`);
  const forceDice = (rolls) => (rolls ?? []).filter((r) => r.type === "force")
    .reduce((n, r) => n + [...String(r.formula).matchAll(/(\d*)d8\b/g)].reduce((k, m) => k + (Number(m[1]) || 1), 0), 0);

  // Throws at one target until a hit that is not critical (doubled dice would hide the count), then its force dice.
  const throwAt = async (target, label) => {
    const spot = await placeAway(target);
    if (!spot) { h.log(`${label}: no free square three squares from the wielder`); return null; }
    await ctx.call("move-token", { tokenId: target.id, x: spot.x, y: spot.y, elevation: 0 });
    await h.pause(1000);
    for (let i = 1; i <= TRIES; i++) {
      await h.setHp(target, 200);
      const used = await ctx.use({ tokenId: wielder.id, itemId, activityId: THROW, targetTokenIds: [target.id], consume: false });
      if (!used?.usageMessageId) continue;
      const res = await ctx.settle(used.usageMessageId).catch(() => null);
      const t = (res?.targets ?? []).find((x) => String(x?.token ?? "").endsWith(`.Token.${target.id}`)) ?? null;
      if (t?.hit !== true || t?.critical === true) continue;
      await h.until(async () => forceDice(await rollsAfter(used.usageMessageId)) > 0, 16);
      await h.pause(1500);
      const rolls = (await rollsAfter(used.usageMessageId)) ?? [];
      h.log(`${label}, throw ${i}: ${rolls.map((r) => `${r.formula} ${r.type}`).join(" | ") || "no damage roll"}`);
      return forceDice(rolls);
    }
    h.log(`${label}: no plain hit in ${TRIES} throws`);
    return null;
  };

  const onGiant = await throwAt(giant, "Giant");
  h.expect(onGiant === 2, "check 1: a thrown hit on a Giant deals two force d8 (one more than the item's data)");
  const onOther = await throwAt(other, "Humanoid");
  h.expect(onOther === 1, "check 2: a thrown hit on a creature that is not a Giant deals the item's one force d8 only");
});
