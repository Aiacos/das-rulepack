// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./xge-feat-flames-of-phlegethos.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.world.ddb-base-world-ddb-feats.Item.sy7DjgxncEYb5afB";
const WREATHE = "utilityFlaOPfeat";
const EFFECT = "XWAkLSQzaW0GeraT";
const FOE = "mmBanditCaptain0";
const SCIMITAR = { itemId: "w3cX0piuU875Hc2M", activityId: "YOx3cikY6oPu6Ojh" };

// covers: unwreathed, a melee hit from the next square costs the foe nothing; wreathed, a ranged hit from 20 feet costs nothing
// and a melee hit from the next square burns the foe for 1 to 4.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const caster = await h.caster();
  const foe = await h.target(FOE);
  if (!caster || !foe) { h.expect(false, "the creatures could not be placed"); return; }
  const actor = h.actorOf(caster);
  const itemId = await h.give(caster, ITEM);
  // 30: under the foe's maximum (hit points set above it are cut at the next damage, and the cut reads as damage).
  await h.setHp(foe, 30);
  await h.pause(1000);
  const grid = await ctx.gridSize();
  const cPos = await ctx.position(caster);
  const fPos = await ctx.position(foe);
  ctx.restore(async () => {
    await ctx.call("move-token", { tokenId: foe.id, x: fPos.x, y: fPos.y, elevation: fPos.elevation }).catch(() => {});
  });
  // Whatever this item placed on the caster is taken off at the end.
  ctx.restore(async () => {
    await h.script(`const a = ${actor}; const ids = a?.effects.filter((e) => String(e.origin ?? "").includes(${JSON.stringify(`Item.${itemId}`)}))
      .map((e) => e.id) ?? []; if (ids.length) await a.deleteEmbeddedDocuments("ActiveEffect", ids); return true;`).catch(() => null);
  });

  // The name of the item's own effect, read on the lent item: the copy the activity places carries it.
  const name = await h.script(`return ${actor}.items.get(${JSON.stringify(itemId)})?.effects.get(${JSON.stringify(EFFECT)})?.name ?? null;`);
  const placed = await h.fresh(caster);
  const wreath = async () => (await placed()).filter((e) => (e.name === name) || String(e?.origin ?? "").includes(`Item.${itemId}`));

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

  // Not wreathed: a melee hit from the next square.
  const near = await moveTo(SIDES);
  if (!near) { h.expect(false, "check 1: no free square beside the caster for the foe"); return; }
  const plainSince = await lastMessage();
  if (!(await h.useUntil("hit", { caster: foe, ...SCIMITAR, targets: [caster], consume: false }, caster))) return;
  await h.pause(2500);
  const hpPlain = await h.hp(foe);
  const lashPlain = plainSince ? await lashesSince(plainSince) : [];
  h.log(`unwreathed melee hit: foe hp ${hpPlain}, ${lashPlain.length} lash(es)`);
  h.expect(hpPlain === 30 && lashPlain.length === 0, "check 1: without the flames, a melee hit from the next square costs nothing");

  // The flames: the utility activity has nothing to resolve; its effect is read on the caster.
  const used = await ctx.use({ tokenId: caster.id, itemId, activityId: WREATHE, targetTokenIds: [], consume: false });
  if (used?.usageMessageId) await ctx.settle(used.usageMessageId).catch(() => null);
  const on = await h.until(async () => (await wreath()).length === 1, 16);
  h.log(`effect name ${name}, use ${used?.used !== false && !!used?.usageMessageId}, wreath effects ${(await wreath()).length}`);
  h.expect(on, "check 2: the wreathing activity places its effect on the caster");
  if (!on) return;

  // Wreathed: a ranged hit from 20 feet.
  const far = await moveTo([[4, 0], [-4, 0], [0, 4], [0, -4]]);
  const ranged = far ? await h.script(RANGED) : null;
  if (!far || !ranged) { h.expect(false, "check 3: the foe could not attack from 20 feet"); return; }
  const farSince = await lastMessage();
  if (!(await h.useUntil("hit", { caster: foe, ...ranged, targets: [caster], consume: false }, caster))) return;
  await h.pause(2500);
  const hpFar = await h.hp(foe);
  const lashFar = farSince ? await lashesSince(farSince) : [];
  h.log(`wreathed ranged hit from 20 feet: foe hp ${hpFar}, ${lashFar.length} lash(es)`);
  h.expect(hpFar === 30 && lashFar.length === 0, "check 3: wreathed, a ranged hit from 20 feet draws no flames");

  // Wreathed: a melee hit from the next square.
  const close = await moveTo(SIDES);
  if (!close) { h.expect(false, "check 4: no free square beside the caster for the foe"); return; }
  const nearSince = await lastMessage();
  if (!(await h.useUntil("hit", { caster: foe, ...SCIMITAR, targets: [caster], consume: false }, caster))) return;
  await h.until(async () => (await h.hp(foe)) < 100, 12);
  const hpNear = await h.hp(foe);
  const lashNear = nearSince ? await lashesSince(nearSince) : [];
  h.log(`wreathed melee hit: foe hp ${hpNear}, ${lashNear.length} lash(es), wreath still on: ${(await wreath()).length}`);
  h.expect(hpNear >= 26 && hpNear <= 29 && lashNear.length === 1,
    "check 4: wreathed, a melee hit from the next square burns the foe for 1 to 4");
});
