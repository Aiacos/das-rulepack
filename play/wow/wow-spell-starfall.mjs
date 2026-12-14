// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./wow-spell-starfall.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.dnd-world-warcraft.spells.Item.wowsplStarfall00";
const CAST = "fzPvvT1fQkzg5ekX";
const LINGER = "0eslIFVTQGNcpHrT";
const FOE = "mmBanditCaptain0";
const LEVELS = 5;

// covers: the starfield laid on a foe stays after the cast; the foe walking back in on its own turn takes radiant damage
// equal to the caster's Druid level from the lingering activity; the field is gone once the next round begins.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const caster = await h.caster();
  const foe = await h.target(FOE);
  if (!caster || !foe) { h.expect(false, "the creatures could not be placed"); return; }
  const actor = h.actorOf(caster);

  // The lingering damage reads the Druid level: a druid class is made for the run (removed at the end), then the level the
  // roll data really gives is read (a caster that already had Druid levels keeps its own count).
  const cls = await h.script(`const [it] = await ${actor}.createEmbeddedDocuments("Item", [{ name: "Test Druid (starfall)",
    type: "class", system: { identifier: "druid", levels: ${LEVELS} } }]); return it?.id ?? null;`);
  if (cls) ctx.restore(() => h.script(`await ${actor}.items.get(${JSON.stringify(cls)})?.delete(); return true;`).catch(() => {}));
  const itemId = await h.give(caster, ITEM, { spell: true });
  await h.pause(1000);
  const level = Number(await h.script(`return ${actor}?.getRollData()?.classes?.druid?.levels ?? 0;`)) || 0;
  h.log(`druid level in the roll data: ${level}`);
  await h.setHp(foe, 100);
  if (!(await h.combat(caster, foe))) return;

  // The field is laid over the foe only (one square around its centre); no creature is targeted by hand.
  const box = await ctx.box(foe);
  const home = await ctx.position(foe);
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
  const cast = await ctx.settle(since);
  const atCast = (cast?.targets ?? []).find((x) => String(x?.token ?? "").endsWith(`.Token.${foe.id}`)) ?? null;
  h.log(`cast: region ${regionId ?? "none"}, save ${atCast?.save?.total ?? "none"}`);
  h.expect(!!regionId && Number.isFinite(atCast?.save?.total), "check 1: the cast lays the field and the foe under it saves");
  if (!regionId) return;
  const present = async () => (await h.script(`return !!canvas.scene.regions.get(${JSON.stringify(regionId)});`)) === true;

  // The foe's turn, same round: the field must still be there (an instantaneous area is removed once resolved).
  await h.nextTurn();
  await h.pause(1500);
  const stays = await present();
  h.log(`field on the foe's turn: ${stays}`);
  h.expect(stays, "check 2: the field is still on the scene on the foe's turn after the cast");
  if (!stays) return;

  // The foe steps two squares away, then back into the field.
  const tickOf = (m) => m?.flags?.["dnd5e-combat"]?.areaTick ?? m?.flags?.areaTick ?? null;
  const seen = new Set();
  const replayFor = async (event) => {
    for (let k = 0; k < 16; k++) {
      await h.pause(500);
      const found = (await ctx.messagesSince(since)).find((m) => m.type === "usage" && !seen.has(m.id)
        && tickOf(m)?.event === event && String(tickOf(m)?.token ?? "").endsWith(`.Token.${foe.id}`));
      if (found) { seen.add(found.id); return found; }
    }
    return null;
  };
  // fix (wow-fix lot 3): the foe's hit points are set below its maximum and READ back as the baseline. The played run set 100 on
  // a Bandit Captain (52 maximum), the value was held at 52, `hp < 100` held at once before the replay's damage landed, and
  // "100 - 52" was logged as 52 lost while the engine logged +5 radiant (Druid level 5).
  await h.setHp(foe, 40);
  await h.pause(500);
  const base = Number(await h.hp(foe));
  await ctx.call("move-token", { tokenId: foe.id, x: home.x + 2 * grid, y: home.y, elevation: 0 });
  await h.pause(1200);
  await ctx.call("move-token", { tokenId: foe.id, x: home.x, y: home.y, elevation: 0 });
  const back = await replayFor("enter");
  const activity = back
    ? await h.script(`return game.messages.get(${JSON.stringify(back.id)})?.getAssociatedActivity?.()?.id ?? null;`) : null;
  h.log(`coming back: ${back ? `replay ${back.id}, activity ${activity}` : "nothing"}`);
  h.expect(!!back && activity === LINGER, "check 3: walking back into the field replays the lingering damage activity on the foe");
  if (!back) return;

  await ctx.settle(back.id).catch(() => null);
  await h.until(async () => Number(await h.hp(foe)) < base, 16);
  await h.pause(1000);
  const lost = base - Number(await h.hp(foe));
  h.log(`hit points lost to the replay: ${lost} of ${base} (druid level ${level})`);
  h.expect(level > 0 && lost === level, "check 4: the replay deals radiant damage equal to the caster's Druid level");

  // One turn on: a new round begins (the caster's turn) and the field is gone.
  await h.nextTurn();
  const gone = await h.until(async () => !(await present()), 16);
  h.log(`field after the round change: ${gone ? "removed" : "still there"}`);
  h.expect(gone, "check 5: the field is removed once the next round begins");
});
