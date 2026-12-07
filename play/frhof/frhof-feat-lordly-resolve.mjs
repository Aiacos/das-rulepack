// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./frhof-feat-lordly-resolve.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.dnd-heroes-faerun.options.Item.hofLordlyResolve";
const BEARER_ACTIVITY = "kMfCYLBtEimXjpcR";
const EFFECT = "FC1005JDR7WAuF0D";
const ALLY = "mmBerserker00000";

// covers: a Prone ally chosen by the activity is asked and stands up with its Reaction; it carries the item's effect, which ends
// once the bearer is Incapacitated.
export default handWritten(json, async (h) => {
  const bearer = await h.caster();
  const cast = bearer ? await h.cast({ ally: ALLY }, { near: "Lanceur", disposition: 1 }) : null;
  const ally = cast?.ally;
  if (!bearer || !ally) { h.expect(false, "the creatures could not be placed"); return; }
  const itemId = await h.give(bearer, ITEM);
  await h.pause(800);
  const name = await h.script(`return ${h.actorOf(bearer)}.items.get(${JSON.stringify(itemId)})?.effects.get(${JSON.stringify(EFFECT)})?.name ?? null;`);
  await h.status(ally, "prone");
  await h.pause(800);
  const proneBefore = await h.hasStatus(ally, "prone");

  // The activity used on the Prone ally (no use of the item spent); the engine's question to the ally is answered "stand".
  const placed = await h.fresh(ally);
  const bolstered = async () => (await placed()).filter((e) => e.name === name || String(e?.origin ?? "").includes(`Item.${itemId}`));
  await h.use({ caster: bearer, itemId, activityId: BEARER_ACTIVITY, targets: [ally], consume: false });
  const asked = await h.answer(0);
  const stood = await h.until(async () => !(await h.hasStatus(ally, "prone")), 16);
  h.log(`prone before: ${proneBefore}, question answered: ${asked}, standing after: ${stood}`);
  h.expect(proneBefore && asked && stood, "check 1: the Prone ally is offered its Reaction to stand, and stands");

  const on = await h.until(async () => (await bolstered()).length === 1, 16);
  h.log(`effect name: ${name}, on the ally: ${(await bolstered()).length}`);
  h.expect(!!name && on, "check 2: the ally carries the item's effect");
  if (!on) return;

  await h.status(bearer, "incapacitated");
  const off = await h.until(async () => (await bolstered()).length === 0, 16);
  h.expect(off, "check 3: the ally's effect ends once the bearer is Incapacitated");
});
