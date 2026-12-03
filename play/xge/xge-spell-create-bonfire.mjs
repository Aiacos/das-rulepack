// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./xge-spell-create-bonfire.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.world.ddb-base-world-ddb-spells.Item.ddbCreateBonfi14";
const CAST = "ddbBonfirSpellSa";
const ONGOING = "ddbBonfirZoneSa1";
const FOE = "mmBanditCaptain0";

// covers: the fire square laid on a foe replays the ongoing save when the foe ends its turn in it, then when it steps back in.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const caster = await h.caster();
  const foe = await h.target(FOE);
  if (!caster || !foe) { h.expect(false, "the creatures could not be placed"); return; }
  const itemId = await h.give(caster, ITEM, { spell: true });
  await h.setHp(foe, 100);
  await h.pause(1000);

  // The bonfire is laid on the foe's own square (one 5-foot cell).
  const home = await ctx.position(foe);
  const grid = await ctx.gridSize();
  const cast = await h.use({ caster, itemId, activityId: CAST, targets: [foe],
    area: { shape: "rectangle", ...(await ctx.box(foe)) } });
  const regionId = cast.used?.regionId ?? null;
  if (regionId) ctx.restore(() => ctx.call("delete-scene-object", { type: "Region", objectId: regionId }).catch(() => {}));
  const since = cast.used.usageMessageId;
  h.log(`cast: region ${regionId ?? "none"}, foe ${cast.outcome(foe) ?? "no outcome"}`);
  h.expect(!!regionId && !!cast.of(foe), "check 1: the cast lays the bonfire and resolves on the foe inside it");
  if (!regionId) return;

  // A replay of the zone against the foe, for one moment, after `after` (message ids already seen).
  const seen = new Set();
  const tickOf = (m) => m.flags?.["dnd5e-combat"]?.areaTick ?? m.flags?.areaTick ?? null;
  const replayFor = async (event) => {
    for (let k = 0; k < 16; k++) {
      await h.pause(500);
      const found = (await ctx.messagesSince(since)).find((m) => m.type === "usage" && !seen.has(m.id)
        && tickOf(m)?.event === event && String(tickOf(m)?.token ?? "").endsWith(`.Token.${foe.id}`));
      if (found) { seen.add(found.id); return found; }
    }
    return null;
  };
  const activityOf = (id) => h.script(`return game.messages.get(${JSON.stringify(id)})?.getAssociatedActivity?.()?.id ?? null;`);

  // The foe ends its turn standing in the fire.
  if (!(await h.combat(caster, foe))) return;
  await h.nextTurn();
  await h.nextTurn();
  const atEnd = await replayFor("turnEnd");
  h.log(`turn end: ${atEnd ? `replay ${atEnd.id}` : "no replay"}`);
  h.expect(!!atEnd, "check 2: the foe ending its turn in the bonfire is made to save again");
  if (!atEnd) return;
  const endActivity = await activityOf(atEnd.id);
  const endRes = await ctx.settle(atEnd.id);
  const endFoe = (endRes?.targets ?? []).find((t) => String(t.token ?? "").endsWith(`.Token.${foe.id}`)) ?? null;
  h.log(`turn end replay: activity ${endActivity}, save ${endFoe?.save?.total ?? "none"}, damage ${endFoe?.damage?.applied ?? "none"}`);
  h.expect(endActivity === ONGOING && Number.isFinite(endFoe?.save?.total),
    "check 3: that replay is the item's ongoing save activity, rolled by the foe");

  // A new turn (the caster's): the foe steps two squares away, then back into the fire.
  await ctx.call("move-token", { tokenId: foe.id, x: home.x + 2 * grid, y: home.y, elevation: 0 });
  await h.pause(1200);
  const stray = await replayFor("enter");
  await ctx.call("move-token", { tokenId: foe.id, x: home.x, y: home.y, elevation: 0 });
  const back = await replayFor("enter");
  const backActivity = back ? await activityOf(back.id) : null;
  h.log(`leaving: ${stray ? "replay" : "nothing"}; coming back: ${back ? `replay ${back.id}, activity ${backActivity}` : "nothing"}`);
  h.expect(!stray && !!back && backActivity === ONGOING,
    "check 4: stepping back into the bonfire on a new turn replays the ongoing save, leaving it does not");
});
