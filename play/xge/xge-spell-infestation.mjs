// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./xge-spell-infestation.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.world.ddb-base-world-ddb-spells.Item.ddbInfestation14";
const ACTIVITY = "saveInfestationI";
const FOE = "mmBanditCaptain0";
// The die's faces, in order, and the grid step of each (di: rows, dj: columns).
const ORDER = ["n", "s", "e", "w"];
const VECTORS = { n: { di: -1, dj: 0 }, s: { di: 1, dj: 0 }, e: { di: 0, dj: 1 }, w: { di: 0, dj: -1 } };

// covers: a foe that fails the save gets a visible d4 over the four cardinal directions and is shifted one square that
// way (or stays when that square is blocked); the item alone only deals damage and moves nothing.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const caster = await h.caster();
  const foe = await h.target(FOE);
  if (!caster || !foe) { h.expect(false, "the creatures could not be placed"); return; }
  const itemId = await h.give(caster, ITEM, { spell: true });
  const grid = await ctx.gridSize();
  const home = await ctx.position(foe);
  ctx.restore(() => ctx.call("move-token", { tokenId: foe.id, x: home.x, y: home.y, elevation: home.elevation }).catch(() => {}));
  await h.setHp(foe, 100);
  await h.pause(1000);

  // The cantrip again until the foe fails its Constitution save (a saved one moves nothing).
  const use = { caster, itemId, activityId: ACTIVITY, targets: [foe] };
  const done = await h.useUntil("failedSave", use, foe);
  if (!done) return;
  const since = done.used.usageMessageId;

  // The direction roll: a chat message flagged by the engine with the foe, the face, the direction and the squares moved.
  let flag = null;
  await h.until(async () => {
    flag = (await ctx.messagesSince(since)).map((m) => m.flags?.["dnd5e-combat"]?.randomMove ?? null)
      .filter((f) => f && String(f.token ?? "").endsWith(`.Token.${foe.id}`)).at(-1) ?? null;
    return !!flag;
  }, 40);
  h.log(`direction roll: ${flag ? JSON.stringify(flag) : "none"}`);
  h.expect(!!flag, "check 1: a failed save shows a direction roll for the foe");
  if (!flag) return;

  h.expect(flag.face >= 1 && flag.face <= 4 && flag.direction === ORDER[flag.face - 1] && flag.wanted === 1,
    "check 2: the roll is a d4 read as north, south, east, west, for one square");

  await h.pause(1500);
  const end = await ctx.position(foe);
  const di = Math.round((end.y - home.y) / grid);
  const dj = Math.round((end.x - home.x) / grid);
  const v = VECTORS[flag.direction] ?? { di: NaN, dj: NaN };
  h.log(`foe shifted by rows ${di}, columns ${dj}; squares ${flag.cells}, blocked ${flag.blocked}`);
  h.expect(flag.cells === 1 ? (di === v.di && dj === v.dj) : (flag.cells === 0 && flag.blocked === true && di === 0 && dj === 0),
    "check 3: the foe is shifted one square in the rolled direction, or stays where that square is blocked");
});
