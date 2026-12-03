// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./xge-spell-maddening-darkness.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.world.ddb-base-world-ddb-spells.Item.ddbMaddenDarkn14";
const CAST = "utilityMaddeDark";
const ONGOING = "addOngoinSave1II";
const FOE = "mmBanditCaptain0";
// The scene's light sources, read on the game master's page.
const LIGHTS = `return canvas.scene.lights.contents.map((l) => ({ id: l.id, negative: l.config.negative === true,
  region: l.getFlag("dnd5e-combat", "region") ?? null }));`;
// covers: the cast lays the zone over a foe without targeting it; the zone carries a darkness source; when the foe's own turn
// starts inside, the ongoing save activity is replayed against it, and the psychic damage (never zero, halved or not) lands.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const caster = await h.caster();
  const foe = await h.target(FOE);
  if (!caster || !foe) { h.expect(false, "the creatures could not be placed"); return; }
  const itemId = await h.give(caster, ITEM, { spell: true });
  await h.setHp(foe, 100);
  const lightsBefore = (await h.script(LIGHTS)).map((l) => l.id);
  const freshLights = async () => (await h.script(LIGHTS)).filter((l) => !lightsBefore.includes(l.id));
  ctx.restore(async () => {
    const left = (await freshLights().catch(() => [])).map((l) => l.id);
    if (left.length) {
      await h.script(`await canvas.scene.deleteEmbeddedDocuments("AmbientLight", ${JSON.stringify(left)}); return true;`)
        .catch(() => null);
    }
  });
  if (!(await h.combat(caster, foe))) return;

  // The zone is laid over the foe only (one square around its centre), on the caster's turn; nobody is targeted by hand.
  const box = await ctx.box(foe);
  const grid = await ctx.gridSize();
  const used = await ctx.use({ tokenId: caster.id, itemId, activityId: CAST, targetTokenIds: [],
    usageConfig: { create: { measuredTemplate: false } },
    area: { shape: "circle", x: box.x + box.width / 2, y: box.y + box.height / 2, radius: grid } });
  if (used?.used === false || !used?.usageMessageId) {
    throw new Error(`the use of activity ${CAST} was refused (${used?.reason ?? used?.error ?? "no usage message"})`);
  }
  const regionId = used.regionId ?? null;
  if (regionId) ctx.restore(() => ctx.call("delete-scene-object", { type: "Region", objectId: regionId }).catch(() => {}));
  const since = used.usageMessageId;
  // The cast is a utility activity: it rolls nothing, so its resolution never reaches a terminal step and is not awaited
  // (as in the held Investiture of Flame and Wall of Sand). A short pause lets the zone and its light be laid.
  await h.pause(1500);
  h.log(`cast: region ${regionId ?? "none"}`);
  h.expect(!!regionId, "check 1: the cast lays the zone over the foe");
  if (!regionId) return;

  await h.until(async () => (await freshLights()).length > 0, 10);
  const lit = await freshLights();
  h.log(`lights laid: ${JSON.stringify(lit)}`);
  h.expect(lit.length === 1 && lit[0].negative === true && lit[0].region === regionId,
    "check 2: the zone carries one darkness source tied to it");

  // Turns go on until the foe's own turn has started inside the zone and the zone has played again against it.
  const hpBefore = await h.hp(foe);
  const tickOf = (m) => m?.flags?.["dnd5e-combat"]?.areaTick ?? m?.flags?.areaTick ?? null;
  const forFoe = (m) => String(tickOf(m)?.token ?? "").endsWith(`.Token.${foe.id}`);
  let replayed = null;
  for (let i = 0; i < 4 && !replayed; i++) {
    if (!(await h.nextTurn())) break;
    for (let k = 0; k < 8 && !replayed; k++) {
      await h.pause(500);
      replayed = (await ctx.messagesSince(since)).find((m) => m.type === "usage" && forFoe(m)
        && tickOf(m)?.event === "turnStart") ?? null;
    }
  }
  h.log(`replay: ${replayed ? replayed.id : "none"}`);
  h.expect(!!replayed, "check 3: the foe starting its turn inside the zone is made to save again");
  if (!replayed) return;

  const activity = await h.script(`return game.messages.get(${JSON.stringify(replayed.id)})?.getAssociatedActivity?.()?.id ?? null;`);
  const r = await ctx.settle(replayed.id);
  const again = (r?.targets ?? []).find((x) => String(x?.token ?? "").endsWith(`.Token.${foe.id}`)) ?? null;
  h.log(`replay resolution: activity ${activity}, save ${again?.save?.total ?? "none"}, damage ${again?.damage?.applied ?? "none"}`);
  h.expect(activity === ONGOING && Number.isFinite(again?.save?.total),
    "check 4: that replay is the item's ongoing save activity, rolled by the foe");

  // Eight dice of damage, halved at best, always leave a mark; 100 hit points always survive them.
  let hpAfter = await h.hp(foe);
  await h.until(async () => (hpAfter = await h.hp(foe)) < hpBefore, 12);
  h.log(`foe hit points: ${hpBefore} -> ${hpAfter}`);
  h.expect(hpAfter < hpBefore, "check 5: the replayed save deals its psychic damage to the foe");
});
