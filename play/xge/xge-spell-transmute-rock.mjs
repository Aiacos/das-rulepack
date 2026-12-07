// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./xge-spell-transmute-rock.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.world.ddb-base-world-ddb-spells.Item.ddbTransmRock14I";
const MUD_TO_ROCK = "saveTransmRockII";
const FOE = "mmBanditCaptain0";

// covers: the Mud to Rock save is laid over a foe; the foe rolls its save and loses no hit points, whatever the roll.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const caster = await h.caster();
  const foe = await h.target(FOE);
  if (!caster || !foe) { h.expect(false, "the creatures could not be placed"); return; }
  const itemId = await h.give(caster, ITEM, { spell: true });
  await h.setHp(foe, 100);
  await h.pause(1000);

  // The area covers the foe's own square only: the caster stays out of it.
  const done = await h.use({ caster, itemId, activityId: MUD_TO_ROCK, targets: [foe],
    area: { shape: "rectangle", ...(await ctx.box(foe)) } });
  const regionId = done.used?.regionId ?? null;
  if (regionId) ctx.restore(() => ctx.call("delete-scene-object", { type: "Region", objectId: regionId }).catch(() => {}));
  const row = done.of(foe);
  h.log(`mud to rock: outcome ${done.outcome(foe) ?? "none"}, save ${row?.save?.total ?? "none"}, damage ${row?.damage?.applied ?? "none"}`);
  h.expect(!!row && Number.isFinite(row.save?.total), "check 1: the foe under the area makes the Dexterity save");

  // Without the rule the data rolls 4d8 (at least 2 even on a success): any loss of hit points would show it.
  await h.pause(1500);
  const hp = await h.hp(foe);
  const left = Number(hp?.value ?? hp);
  h.log(`foe hit points after the save: ${left}`);
  h.expect(left === 100, "check 2: the foe loses no hit points to the Mud to Rock save");
});
