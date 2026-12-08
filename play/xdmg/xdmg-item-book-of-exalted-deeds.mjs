// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./xdmg-item-book-of-exalted-deeds.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.dnd-dungeon-masters-guide.equipment.Item.dmgBookOfExalted";
// The activity that manifests the halo, and the halo effect it places on its user.
const HALO = "Af6i1srjXGNdzkGK";
const HALO_EFFECT = "xVePaG6sfu3n4Ueq";
const READER = "mmBerserker00000";
const UNDEAD = "mmZombie00000000";
const HUMANOID = "mmBanditCaptain0";
const SCIMITAR = { itemId: "w3cX0piuU875Hc2M", activityId: "YOx3cikY6oPu6Ojh" };   // the Bandit Captain's own

// covers: the halo makes its bearer shed light, and an adjacent Undead attacks the bearer with Disadvantage while an
// adjacent Humanoid does not.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  // A temporary bearer (the arena's own caster carries conditions of its own), and two foes.
  const cast = await h.cast({ reader: READER }, { near: "Lanceur", disposition: 1 });
  const reader = cast?.reader;
  const others = reader ? await h.cast({ undead: UNDEAD, humanoid: HUMANOID }, { near: "Cible", disposition: -1 }) : null;
  const { undead, humanoid } = others ?? {};
  if (!reader || !undead || !humanoid) { h.expect(false, "the creatures could not be placed"); return; }
  const actor = h.actorOf(reader);
  // The book is lent ready to use (held and attuned).
  const itemId = await ctx.ensureItem(reader, ITEM, { byUuid: true, ready: true });
  await h.pause(1500);

  // The halo is manifested (a utility activity: nothing to resolve, its effect read on the bearer).
  const name = await h.script(`return ${actor}.items.get(${JSON.stringify(itemId)})?.effects.get(${JSON.stringify(HALO_EFFECT)})?.name ?? null;`);
  const placed = await h.fresh(reader);
  const halo = async () => (await placed()).filter((e) => e.name === name || String(e?.origin ?? "").includes(`Item.${itemId}`));
  const used = await ctx.use({ tokenId: reader.id, itemId, activityId: HALO, targetTokenIds: [], consume: false });
  if (used?.usageMessageId) await ctx.settle(used.usageMessageId).catch(() => null);
  const on = await h.until(async () => (await halo()).length === 1, 16);
  // The light the halo's effect carries onto the bearer's token.
  const light = await h.script(`const a = ${actor};
    const e = a.effects.find((x) => !x.disabled && (x.name === ${JSON.stringify(name)}) && !x.transfer);
    if (!e) return null;
    const c = (k) => Number((e.system?.changes ?? e.changes ?? []).find((x) => x.key === "token.light." + k)?.value ?? 0);
    return { bright: c("bright"), dim: c("dim") };`);
  h.log(`halo effect: ${name}, used ${!!used?.usageMessageId}, on ${on}, light ${JSON.stringify(light)}`);
  h.expect(on && light?.bright > 0 && light?.dim > light?.bright, "check 1: the manifested halo makes its bearer shed bright and dim light");
  if (!on) return;

  // A free square beside the bearer, with no wall in between.
  const beside = (token) => h.script(`const g = canvas.scene.grid.size; const t = canvas.scene.tokens.get(${JSON.stringify(reader.id)});
    const at = { x: t._source.x, y: t._source.y }; const me = ${JSON.stringify(token.id)};
    const rest = canvas.scene.tokens.contents.filter((o) => o.id !== me && o.id !== t.id);
    const centre = (p) => ({ x: p.x + g / 2, y: p.y + g / 2 });
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const c = { x: at.x + dx * g, y: at.y + dy * g };
      if (rest.some((o) => o._source.x < c.x + g && c.x < o._source.x + (o.width ?? 1) * g
        && o._source.y < c.y + g && c.y < o._source.y + (o.height ?? 1) * g)) continue;
      if (["move", "sight"].some((type) => CONFIG.Canvas.polygonBackends[type]
        .testCollision(centre(at), centre(c), { type, mode: "any" }))) continue;
      return c;
    }
    return null;`);
  // A far square (eight squares right or left of the bearer) to send a foe out of the way.
  const away = (token) => h.script(`const g = canvas.scene.grid.size; const t = canvas.scene.tokens.get(${JSON.stringify(reader.id)});
    const W = canvas.scene.dimensions.sceneRect; const me = ${JSON.stringify(token.id)};
    const rest = canvas.scene.tokens.contents.filter((o) => o.id !== me);
    for (const dx of [8, -8, 10, -10]) {
      const c = { x: t._source.x + dx * g, y: t._source.y };
      if (c.x < W.x || c.x + g > W.x + W.width) continue;
      if (rest.some((o) => o._source.x < c.x + g && c.x < o._source.x + (o.width ?? 1) * g
        && o._source.y < c.y + g && c.y < o._source.y + (o.height ?? 1) * g)) continue;
      return c;
    }
    return null;`);
  // The first attack activity of a creature's own items.
  const attackOf = (token) => h.script(`const a = ${h.actorOf(token)};
    for (const i of a.items) { const x = i.system.activities?.find?.((y) => y.type === "attack"); if (x) return { itemId: i.id, activityId: x.id }; }
    return null;`);
  // One attack of `foe` against the bearer, from the square beside it: the advantage mode of its attack roll.
  const attackFrom = async (foe, other, weapon, label) => {
    const gone = await away(other);
    if (gone) await ctx.call("move-token", { tokenId: other.id, x: gone.x, y: gone.y, elevation: 0 });
    const spot = await beside(foe);
    if (!spot || !weapon) { h.log(`${label}: ${spot ? "no attack activity" : "no free square beside the bearer"}`); return null; }
    await ctx.call("move-token", { tokenId: foe.id, x: spot.x, y: spot.y, elevation: 0 });
    await h.pause(1200);
    await h.setHp(reader, 60);   // above half its maximum: not Bloodied
    const mine = () => h.script(`return game.messages.contents
      .filter((m) => m.type === "attack" && m.speaker?.token === ${JSON.stringify(foe.id)})
      .map((m) => ({ id: m.id, mode: m.rolls?.[0]?.options?.advantageMode ?? null }));`);
    const before = (await mine()) ?? [];
    const swing = await ctx.use({ tokenId: foe.id, ...weapon, targetTokenIds: [reader.id], consume: false });
    if (swing?.usageMessageId) await ctx.settle(swing.usageMessageId).catch(() => null);
    await h.until(async () => ((await mine()) ?? []).length > before.length, 16);
    const made = ((await mine()) ?? []).filter((m) => !before.some((b) => b.id === m.id));
    h.log(`${label}: ${JSON.stringify(made)}`);
    return made.length === 1 ? made[0].mode : null;
  };

  const undeadMode = await attackFrom(undead, humanoid, await attackOf(undead), "Undead beside the haloed bearer");
  h.expect(undeadMode === -1, "check 2: an Undead within the halo's bright light attacks the bearer with Disadvantage");
  const humanoidMode = await attackFrom(humanoid, undead, SCIMITAR, "Humanoid beside the haloed bearer");
  h.expect(humanoidMode === 0, "check 3: a Humanoid at the same place attacks the bearer without Disadvantage");
});
