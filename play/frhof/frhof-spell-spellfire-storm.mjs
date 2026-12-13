// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./frhof-spell-spellfire-storm.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.dnd-heroes-faerun.options.Item.hofSpellfireStor";
const CAST = "FYfPb6ScQN3lS7vL";
const FOE = "mmBanditCaptain0";
// The scene's light sources, read on the game master's page.
const LIGHTS = `return canvas.scene.lights.contents.map((l) => ({ id: l.id, negative: l.config.negative === true,
  bright: l.config.bright, dim: l.config.dim }));`;

// covers: the storm laid over a foe lights 20 feet of bright light; the foe ending its turn inside saves again with the
// item's own save; on a later turn, leaving replays nothing and stepping back in replays that save.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const caster = await h.caster();
  const foe = await h.target(FOE);
  if (!caster || !foe) { h.expect(false, "the creatures could not be placed"); return; }
  const itemId = await h.give(caster, ITEM, { spell: true });
  await h.setHp(foe, 100);
  await h.pause(1000);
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

  // The storm is laid over the foe only (one square around its centre), the caster outside it; no creature targeted by hand.
  const home = await ctx.position(foe);
  const grid = await ctx.gridSize();
  const box = await ctx.box(foe);
  const used = await ctx.use({ tokenId: caster.id, itemId, activityId: CAST, targetTokenIds: [], consume: false,
    usageConfig: { create: { measuredTemplate: false } },
    area: { shape: "circle", x: box.x + box.width / 2, y: box.y + box.height / 2, radius: grid } });
  if (used?.used === false || !used?.usageMessageId) {
    throw new Error(`the use of activity ${CAST} was refused (${used?.reason ?? used?.error ?? "no usage message"})`);
  }
  if (used.regionId) ctx.restore(() => ctx.call("delete-scene-object", { type: "Region", objectId: used.regionId }).catch(() => {}));
  const since = used.usageMessageId;
  const cast = await ctx.settle(since);
  const atCast = (cast?.targets ?? []).find((x) => typeof x?.token === "string" && x.token.endsWith(`.Token.${foe.id}`));
  h.log(`cast: region ${used.regionId ?? "none"}, save ${atCast?.save?.total ?? "none"}`);
  h.expect(!!used.regionId && Number.isFinite(atCast?.save?.total), "check 1: the storm is laid and the foe inside makes the save");
  if (!used.regionId) return;

  await h.until(async () => (await freshLights()).length > 0, 10);
  const lit = await freshLights();
  h.log(`lights laid: ${JSON.stringify(lit)}`);
  h.expect(lit.length === 1 && lit[0].negative === false && lit[0].bright === 20,
    "check 2: the storm carries one bright light of 20 feet");

  // A replay of the storm against the foe, for one moment, not seen before.
  const seen = new Set();
  const tickOf = (m) => m?.flags?.["dnd5e-combat"]?.areaTick ?? m?.flags?.areaTick ?? null;
  const replayFor = async (event, tries = 16) => {
    for (let k = 0; k < tries; k++) {
      await h.pause(500);
      const found = (await ctx.messagesSince(since)).find((m) => m.type === "usage" && !seen.has(m.id)
        && tickOf(m)?.event === event && String(tickOf(m)?.token ?? "").endsWith(`.Token.${foe.id}`));
      if (found) { seen.add(found.id); return found; }
    }
    return null;
  };
  const activityOf = (id) => h.script(`return game.messages.get(${JSON.stringify(id)})?.getAssociatedActivity?.()?.id ?? null;`);

  // The foe's turn passes, ending inside the storm.
  await h.nextTurn();
  await h.nextTurn();
  const atEnd = await replayFor("turnEnd");
  h.log(`turn end: ${atEnd ? `replay ${atEnd.id}` : "no replay"}`);
  h.expect(!!atEnd, "check 3: the foe ending its turn in the storm is made to save again");
  if (!atEnd) return;
  const endActivity = await activityOf(atEnd.id);
  const endRes = await ctx.settle(atEnd.id);
  const endFoe = (endRes?.targets ?? []).find((t) => String(t.token ?? "").endsWith(`.Token.${foe.id}`)) ?? null;
  h.log(`turn end replay: activity ${endActivity}, save ${endFoe?.save?.total ?? "none"}`);
  h.expect(endActivity === CAST && Number.isFinite(endFoe?.save?.total),
    "check 4: that replay is the storm's own save, rolled by the foe");

  // The caster's turn now: the foe steps two squares away, then back into the storm.
  await ctx.call("move-token", { tokenId: foe.id, x: home.x + 2 * grid, y: home.y, elevation: 0 });
  await h.pause(1200);
  const stray = await replayFor("enter", 6);
  await ctx.call("move-token", { tokenId: foe.id, x: home.x, y: home.y, elevation: 0 });
  const back = await replayFor("enter");
  const backActivity = back ? await activityOf(back.id) : null;
  h.log(`leaving: ${stray ? "replay" : "nothing"}; coming back: ${back ? `replay ${back.id}, activity ${backActivity}` : "nothing"}`);
  h.expect(!stray && !!back && backActivity === CAST,
    "check 5: stepping back into the storm on a new turn replays its save, leaving it does not");
});
