// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./tce-item-shadowfell-shard.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.dnd-tashas-cauldron.tcoe-magic-items.Item.tcoeShadowfellSh";
const CURSE = "dnd5eactivity000";
const STRENGTH = "nhjneZTfpgRwmace";
const OPTIONS = ["nhjneZTfpgRwmace", "iAc2Fe16jXphdJwI", "6DW6R5Rnhy798YDp", "xtSGArF3DQkwe4Ep", "f18efpVeupGEwedx", "dyn6QTgQxmn1U5lf"];
const FOE = "mmBanditCaptain0";

// covers: in combat, on the bearer's turn, the curse is used on a foe and answered with Strength: only that curse is placed,
// the foe rolls Strength checks and saves with Disadvantage, the curse is still there when the bearer's next turn starts and
// is gone once that turn ends.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const bearer = await h.caster();
  const foe = await h.target(FOE);
  if (!bearer || !foe) { h.expect(false, "the creatures could not be placed"); return; }
  const actor = h.actorOf(bearer);
  const foeActor = h.actorOf(foe);
  const itemId = await h.give(bearer, ITEM);
  await h.pause(1000);
  const item = `${actor}.items.get(${JSON.stringify(itemId)})`;
  // The six curse names, and the place of the Strength one among the activity's own effects (the order of the engine's question).
  const info = await h.script(`const it = ${item}; const act = it?.system.activities.get(${JSON.stringify(CURSE)});
    const own = Array.from(act?.applicableEffects ?? []).map((e) => e?.id ?? e?._id ?? null);
    const ids = own.length ? own : Array.from(act?.effects ?? []).map((e) => e?._id ?? e?.effect?.id ?? null);
    return { names: ${JSON.stringify(OPTIONS)}.map((id) => it?.effects.get(id)?.name ?? null),
      pick: ids.indexOf(${JSON.stringify(STRENGTH)}) };`);
  h.log(`curse names ${JSON.stringify(info?.names)}, Strength option ${info?.pick}`);
  if (!info || info.names.some((n) => !n) || info.pick < 0) { h.expect(false, "the item's curse effects could not be read"); return; }
  const modes = () => h.script(`const a = ${foeActor}?.system.abilities;
    return { check: a?.str?.check?.roll?.mode ?? null, save: a?.str?.save?.roll?.mode ?? null };`);
  const before = await modes();
  if (!(await h.combat(bearer, foe))) return;

  const placed = await h.fresh(foe);
  const curses = async () => (await placed()).filter((e) => info.names.includes(e.name));
  // The curse used on the foe (a utility with nothing to resolve: read on the foe), the engine's question answered meanwhile.
  let asking = true;
  const answering = (async () => { while (asking) await h.answer(info.pick, 2); })();
  await ctx.use({ tokenId: bearer.id, itemId, activityId: CURSE, targetTokenIds: [foe.id], consume: false });
  const came = await h.until(async () => (await curses()).length > 0, 20);
  await h.pause(2000);
  asking = false;
  await answering;
  const got = await curses();
  h.log(`placed: ${JSON.stringify(got.map((e) => e.name))}`);
  h.expect(came && got.length === 1 && got[0].name === info.names[0], "check 1: only the chosen curse (Strength) is placed, not all six");

  // Check 2: the curse gives Disadvantage on Strength checks and saves.
  const after = await modes();
  h.log(`Strength roll modes before ${JSON.stringify(before)}, after ${JSON.stringify(after)}`);
  h.expect(!!before && !!after && Number(before.check) !== -1 && Number(before.save) !== -1
    && Number(after.check) === -1 && Number(after.save) === -1, "check 2: the foe has Disadvantage on Strength checks and saves");

  // Check 3: the bearer's turn ends, the foe's turn passes, the bearer's next turn starts: the curse is still there.
  const curseId = got[0]?._id ?? got[0]?.id;
  const present = async () => (await h.effects(foe)).some((e) => (e?._id ?? e?.id) === curseId && !e.disabled);
  await h.nextTurn();
  await h.nextTurn();
  const turn = await h.script("return game.combat?.combatant?.tokenId ?? null;");
  const still = await present();
  h.log(`current token ${turn} (bearer ${bearer.id}), curse still there: ${still}`);
  h.expect(turn === bearer.id && still, "check 3: the curse is still on the foe when the bearer's next turn starts");

  // Check 4: the bearer's next turn ends: the curse is gone.
  await h.nextTurn();
  const gone = await h.until(async () => !(await present()), 10);
  h.expect(gone, "check 4: the curse ends when the bearer's next turn ends");
});
