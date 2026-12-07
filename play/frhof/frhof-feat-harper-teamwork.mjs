// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./frhof-feat-harper-teamwork.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.dnd-heroes-faerun.options.Item.hofHarperTeamwor";
const WORDPLAY = "mz5nIO2Cvsil15WQ";
const EFFECT = "BaE0kAZ4BsdIqdx6";
const FOE = "mmBanditCaptain0";

// covers: the foe marked by the feat loses the mark after one saving throw; marked again in combat, the mark lasts through the
// foe's turn and is gone when the bearer's next turn starts.
export default handWritten(json, async (h) => {
  const bearer = await h.caster();
  const foe = await h.target(FOE);
  if (!bearer || !foe) { h.expect(false, "the creatures could not be placed"); return; }
  const itemId = await h.give(bearer, ITEM);
  await h.pause(800);
  // The name of the item's own effect, read from the lent item: the copy placed on the foe carries it.
  const name = await h.script(`return ${h.actorOf(bearer)}.items.get(${JSON.stringify(itemId)})?.effects.get(${JSON.stringify(EFFECT)})?.name ?? null;`);
  const marked = async (placed) => (await placed()).filter((e) => e.name === name
    || String(e?.origin ?? "").includes(`Item.${itemId}`));
  // One use of the activity on the foe; the effects new on the foe are watched from just before it.
  const wordplay = async () => {
    const placed = await h.fresh(foe);
    await h.use({ caster: bearer, itemId, activityId: WORDPLAY, targets: [foe], consume: false });
    const on = await h.until(async () => (await marked(placed)).length === 1, 16);
    return { placed, on };
  };

  // Out of combat: the mark is placed, then the foe makes one saving throw.
  const first = await wordplay();
  h.log(`effect name: ${name}, on the foe: ${(await marked(first.placed)).length}`);
  h.expect(!!name && first.on, "check 1: the activity places its effect on the foe");
  if (!first.on) return;
  await h.script(`await ${h.actorOf(foe)}.rollSavingThrow({ ability: "dex" }, { configure: false }); return true;`);
  const spent = await h.until(async () => (await marked(first.placed)).length === 0, 16);
  h.expect(spent, "check 2: the foe's first saving throw ends the effect");

  // In combat, the bearer first: placed on the bearer's turn, kept on the foe's turn, gone when the bearer's turn comes back.
  if (!(await h.combat(bearer, foe))) return;
  // A new turn of the bearer, as the generated scenarios start a turn-bound ending.
  if (!(await h.casterTurn(bearer))) { h.expect(false, "check 3: the bearer's turn never came"); return; }
  const second = await wordplay();
  if (!second.on) { h.expect(false, "check 3: the effect could not be placed in combat"); return; }
  await h.nextTurn();
  await h.pause(1500);
  const kept = (await marked(second.placed)).length === 1;
  h.expect(kept, "check 3: the effect is still on the foe during the foe's own turn");
  await h.casterTurn(bearer);
  const gone = await h.until(async () => (await marked(second.placed)).length === 0, 16);
  h.expect(gone, "check 4: the effect ends when the bearer's next turn starts");
});
