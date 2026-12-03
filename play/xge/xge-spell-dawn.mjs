// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./xge-spell-dawn.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.world.ddb-base-world-ddb-spells.Item.ddbDawn14IIIIIII";
const CAST = "saveDawnIIIIIIII";
const ONGOING = "ddbDawnSpZoneSa1";
// The scene's light sources, read on the game master's page.
const LIGHTS = `return canvas.scene.lights.contents.map((l) => ({ id: l.id, negative: l.config.negative === true,
  bright: l.config.bright, dim: l.config.dim }));`;
// covers: the cast lays the zone over a creature not targeted by hand, which is resolved by it; the zone lights 30 feet of
// bright light; when that creature ends its turn inside, the ongoing save is replayed against it.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const caster = await h.caster();
  const target = await h.target("mmBanditCaptain0");
  if (!target) return;
  const itemId = await h.give(caster, ITEM, { spell: true });
  await h.setHp(target, 100);
  const lightsBefore = (await h.script(LIGHTS)).map((l) => l.id);
  const freshLights = async () => (await h.script(LIGHTS)).filter((l) => !lightsBefore.includes(l.id));
  ctx.restore(async () => {
    const left = (await freshLights().catch(() => [])).map((l) => l.id);
    if (left.length) {
      await h.script(`await canvas.scene.deleteEmbeddedDocuments("AmbientLight", ${JSON.stringify(left)}); return true;`)
        .catch(() => null);
    }
  });
  if (!(await h.combat(caster, target))) return;

  // The zone is laid over the target only (one square around its centre); no creature is targeted by hand.
  const box = await ctx.box(target);
  const grid = await h.script("return { size: canvas.scene.grid.size };");
  const used = await ctx.use({ tokenId: caster.id, itemId, activityId: CAST, targetTokenIds: [],
    usageConfig: { create: { measuredTemplate: false } },
    area: { shape: "circle", x: box.x + box.width / 2, y: box.y + box.height / 2, radius: grid.size } });
  if (used?.used === false || !used?.usageMessageId) {
    throw new Error(`the use of activity ${CAST} was refused (${used?.reason ?? used?.error ?? "no usage message"})`);
  }
  if (used.regionId) ctx.restore(() => ctx.call("delete-scene-object", { type: "Region", objectId: used.regionId }).catch(() => {}));
  const since = used.usageMessageId;
  const cast = await ctx.settle(since);
  const atCast = (cast?.targets ?? []).find((x) => typeof x?.token === "string" && x.token.endsWith(`.Token.${target.id}`));
  h.log(`cast: step ${cast?.step}, ${(cast?.targets ?? []).length} target(s), save ${atCast?.save?.total ?? "none"}`);
  h.expect(!!atCast && atCast.save?.total !== undefined && atCast.save?.total !== null,
    "check 1: the creature under the zone, not targeted by hand, makes the cast's saving throw");

  await h.until(async () => (await freshLights()).length > 0, 10);
  const lit = await freshLights();
  h.log(`lights laid: ${JSON.stringify(lit)}`);
  h.expect(lit.length === 1 && lit[0].negative === false && lit[0].bright === 30,
    "check 2: the zone carries one bright light of 30 feet");

  // Turns go on until the target has ended a turn inside the zone and the zone has played again against it.
  const tickOf = (m) => m?.flags?.["dnd5e-combat"]?.areaTick ?? m?.flags?.areaTick ?? null;
  let replayed = null;
  for (let i = 0; i < 4 && !replayed; i++) {
    if (!(await h.nextTurn())) break;
    await h.pause(2500);
    replayed = (await ctx.messagesSince(since)).find((m) => m.type === "usage" && tickOf(m)?.event === "turnEnd"
      && String(tickOf(m)?.token ?? "").endsWith(`.Token.${target.id}`)) ?? null;
  }
  h.log(`replay: ${replayed ? replayed.id : "none"} (activity ${ONGOING} expected)`);
  h.expect(!!replayed, "check 3: the target ending its turn in the zone is struck again by it");
  if (!replayed) return;

  const r = await ctx.settle(replayed.id);
  const again = (r?.targets ?? []).find((x) => typeof x?.token === "string" && x.token.endsWith(`.Token.${target.id}`));
  h.log(`replay resolution: step ${r?.step}, save ${again?.save?.total ?? "none"}, damage ${again?.damage?.applied ?? 0}`);
  h.expect(!!again && Number.isFinite(again.save?.total), "check 4: the replay makes the target save once more");
});
