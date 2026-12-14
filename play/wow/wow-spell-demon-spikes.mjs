// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./wow-spell-demon-spikes.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.dnd-world-warcraft.spells.Item.wowsplDemonSpike";
const CAST = "br0lvdwjaDVs9Mrz";
const EFFECT = "A90ayf5vMs0Dbg78";
const FOE = "mmBanditCaptain0";
const SCIMITAR = { itemId: "w3cX0piuU875Hc2M", activityId: "YOx3cikY6oPu6Ojh" };

// covers: without the spikes a melee hit from the next square costs the foe nothing; with them, a ranged hit from 20 feet
// costs nothing and a melee hit from the next square costs the foe exactly 10 piercing.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const caster = await h.caster();
  const foe = await h.target(FOE);
  if (!caster || !foe) { h.expect(false, "the creatures could not be placed"); return; }
  const actor = h.actorOf(caster);
  const itemId = await h.give(caster, ITEM, { spell: true });
  // 30: under the foe's maximum (hit points set above it are cut at the next damage, and the cut reads as damage).
  await h.setHp(foe, 30);
  await h.pause(1000);
  const grid = await ctx.gridSize();
  const cPos = await ctx.position(caster);
  const fPos = await ctx.position(foe);
  ctx.restore(async () => {
    await ctx.call("move-token", { tokenId: foe.id, x: fPos.x, y: fPos.y, elevation: fPos.elevation }).catch(() => {});
  });

  // The name of the item's own effect, read on the lent item: the copy the cast places carries it.
  const name = await h.script(`return ${actor}.items.get(${JSON.stringify(itemId)})?.effects.get(${JSON.stringify(EFFECT)})?.name ?? null;`);
  const placed = await h.fresh(caster);
  const spikes = async () => (await placed()).filter((e) => (e.name === name) || String(e?.origin ?? "").includes(`Item.${itemId}`));
  // Whatever the cast placed on the caster is taken off at the end.
  ctx.restore(async () => {
    const ids = (await spikes().catch(() => [])).map((e) => e?._id ?? e?.id).filter(Boolean);
    if (ids.length) await h.script(`await ${actor}?.deleteEmbeddedDocuments("ActiveEffect", ${JSON.stringify(ids)}); return true;`).catch(() => null);
  });

  // The foe's first ranged weapon attack, read on the page: { itemId, activityId } or null.
  const RANGED = `const actor = ${h.actorOf(foe)};
    for (const i of actor?.items ?? []) {
      if (i.type !== "weapon") continue;
      for (const a of i.system.activities ?? []) {
        if (a.type === "attack" && a.attack?.type?.value === "ranged") return { itemId: i.id, activityId: a.id };
      }
    }
    return null;`;
  // Moves the foe to the first of these squares (offsets from the caster) it really reaches.
  const moveTo = async (cells) => {
    for (const [dx, dy] of cells) {
      const to = { x: cPos.x + dx * grid, y: cPos.y + dy * grid };
      await ctx.call("move-token", { tokenId: foe.id, ...to, elevation: cPos.elevation }).catch(() => null);
      await h.pause(1200);
      const at = await ctx.position(foe);
      if (at.x === to.x && at.y === to.y) return { dx, dy };
    }
    return null;
  };
  const lastMessage = () => h.script("return game.messages.contents.at(-1)?.id ?? null;");
  const lashesSince = async (since) => (await ctx.messagesSince(since)).filter((m) => {
    const r = m.flags?.["dnd5e-combat"]?.retaliation ?? null;
    return !!r && String(r.attacker ?? "").endsWith(`.Token.${foe.id}`);
  });
  const SIDES = [[1, 0], [-1, 0], [0, 1], [0, -1]];

  // No spikes yet: a melee hit from the next square.
  const near = await moveTo(SIDES);
  if (!near) { h.expect(false, "check 1: no free square beside the caster for the foe"); return; }
  const plainSince = await lastMessage();
  if (!(await h.useUntil("hit", { caster: foe, ...SCIMITAR, targets: [caster], consume: false }, caster))) return;
  await h.pause(2500);
  const hpPlain = await h.hp(foe);
  const lashPlain = plainSince ? await lashesSince(plainSince) : [];
  h.log(`melee hit without the spikes: foe hp ${hpPlain}, ${lashPlain.length} lash(es)`);
  h.expect(hpPlain === 30 && lashPlain.length === 0, "check 1: without the spikes, a melee hit from the next square costs nothing");

  // The cast: a utility activity on the caster itself, nothing to resolve; its effect is read on the caster.
  const used = await ctx.use({ tokenId: caster.id, itemId, activityId: CAST, targetTokenIds: [], consume: false });
  if (used?.usageMessageId) await ctx.settle(used.usageMessageId).catch(() => null);
  const on = await h.until(async () => (await spikes()).length === 1, 16);
  h.log(`effect name ${name}, use ${used?.used !== false && !!used?.usageMessageId}, spike effects ${(await spikes()).length}`);
  h.expect(on, "check 2: the cast places the spikes' effect on the caster");
  if (!on) return;

  // Spiked: a ranged hit from 20 feet.
  const far = await moveTo([[4, 0], [-4, 0], [0, 4], [0, -4]]);
  const ranged = far ? await h.script(RANGED) : null;
  if (!far || !ranged) { h.expect(false, "check 3: the foe could not attack from 20 feet"); return; }
  const farSince = await lastMessage();
  if (!(await h.useUntil("hit", { caster: foe, ...ranged, targets: [caster], consume: false }, caster))) return;
  await h.pause(2500);
  const hpFar = await h.hp(foe);
  const lashFar = farSince ? await lashesSince(farSince) : [];
  h.log(`spiked, ranged hit from 20 feet: foe hp ${hpFar}, ${lashFar.length} lash(es)`);
  h.expect(hpFar === 30 && lashFar.length === 0, "check 3: spiked, a ranged hit from 20 feet draws nothing back");

  // Spiked: a melee hit from the next square.
  const close = await moveTo(SIDES);
  if (!close) { h.expect(false, "check 4: no free square beside the caster for the foe"); return; }
  // A critical hit is a hit too, and the spikes answer it: the first version waited for a plain "hit" with useUntil, which put back
  // the caster's hit points only, so a critical before it lashed the foe once more (the log: two lashes, foe 30 -> 10). Each try now
  // starts with the foe at 30 and counts the lashes of that try only, and the first hit or critical ends the loop.
  let hpNear = null;
  let lashNear = [];
  for (let n = 1; n <= 20 && hpNear === null; n++) {
    await h.setHp(foe, 30);
    await h.setHp(caster, 999);
    await h.pause(400);
    const nearSince = await lastMessage();
    const done = await h.use({ caster: foe, ...SCIMITAR, targets: [caster], consume: false });
    const outcome = done.outcome(caster);
    if (outcome !== "hit" && outcome !== "crit") continue;
    await h.until(async () => (await h.hp(foe)) < 30, 12);
    await h.pause(1500);
    hpNear = await h.hp(foe);
    lashNear = nearSince ? await lashesSince(nearSince) : [];
  }
  if (hpNear === null) { h.expect(false, "check 4: the foe never hit the caster in melee in 20 tries"); return; }
  h.log(`spiked, melee hit: foe hp ${hpNear}, ${lashNear.length} lash(es), spikes still on: ${(await spikes()).length}`);
  h.expect(hpNear === 20 && lashNear.length === 1, "check 4: spiked, a melee hit from the next square costs the foe exactly 10");
});
