// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import(
  "./rhw-monster-inquisitor-of-the-mind-fire-action-multiattack.json", { with: { type: "json" } })).default;
// The monster is placed from its compendium actor; Multiattack is its own embedded item (the id at the end of the item uuid
// Compendium.dnd-ravenloft-horrors-within.actors.Actor.rhwFireInquisito.Item.bGAsFeY64xKifqZq), used through its utility
// activity. The spell the swap names is looked up among the cast activities of the placed actor.
const CREATURE = ["Compendium.dnd-ravenloft-horrors-within.actors.Actor.rhwFireInquisito", "rhwFireInquisito"];
const ITEM = "bGAsFeY64xKifqZq";
const ACTIVITY = "Yw1XKbqOzMMgzab5";
const SWAP = "hold monster";
const FOE = "mmBanditCaptain0";

// covers: on its turn the inquisitor opens its Multiattack; the plan keeps the two options of three uses and carries one swap
// for its Hold Monster casting, which the text reading alone does not give.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const cast = await h.cast({ monster: CREATURE }, { near: "Lanceur", disposition: -1 });
  const monster = cast?.monster ?? null;
  const other = monster ? await h.cast({ foe: FOE }, { near: "Cible", disposition: 1 }) : null;
  const foe = other?.foe ?? null;
  if (!monster || !foe) { h.expect(false, "the creatures could not be placed"); return; }
  await h.setHp(foe, 100);
  await h.pause(1000);
  if (!(await h.combat(monster, foe))) return;
  await h.pause(800);

  // The cast activity of the placed actor whose spell carries the swapped-in name.
  const spell = await h.script(`const a = ${h.actorOf(monster)};
    const want = ${JSON.stringify(SWAP)};
    // The official actor holds the spell as an item of its own (found on the placed actor), not behind a cast activity.
    const own = [...(a?.items ?? [])].find((i) => String(i.name ?? "").toLowerCase() === want);
    if (own) return { itemId: own.id, activityId: null };
    for (const item of a?.items ?? []) {
      for (const act of item.system.activities?.values?.() ?? []) {
        if (act.type !== "cast" || !act.spell?.uuid) continue;
        const s = await fromUuid(act.spell.uuid);
        if (String(s?.name ?? "").toLowerCase() === want) return { itemId: item.id, activityId: act.id };
      }
    }
    return null;`);
  h.log(`swapped-in casting: ${JSON.stringify(spell)}`);

  const budget = () => ctx.engine("budget", { tokenId: monster.id });
  // Multiattack itself (a utility with nothing to resolve: used, not settled) opens the plan and spends the action.
  await ctx.use({ tokenId: monster.id, itemId: ITEM, activityId: ACTIVITY, targetTokenIds: [], consume: false });
  let b1 = null;
  await h.until(async () => !!(b1 = await budget())?.multi, 16);
  h.log(`after Multiattack: budget ${JSON.stringify(b1)?.slice(0, 700)}`);
  const plan = b1?.multi?.plan ?? {};
  const replace = plan.replace ?? [];
  h.expect(replace.some((r) => r.n === 1 && !r.of && (r.refs ?? []).includes(`name:${SWAP}`))
    && Number(b1?.attacks?.granted) === 3,
  "check 1: the opened plan grants three uses and one swap for the Hold Monster casting");

  const options = plan.options ?? [];
  const optionOf = (name) => options.some((groups) => groups.length === 1 && groups[0].n === 3
    && (groups[0].refs ?? []).includes(`name:${name}`));
  h.expect(options.length === 2 && optionOf("silvered longsword") && optionOf("mind fire") && !!spell,
  "check 2: the plan keeps both three-use options, and the actor has the casting the swap names");
});
