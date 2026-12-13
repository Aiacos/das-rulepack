// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import(
  "./rhw-monster-saidra-dhonaire-action-multiattack.json", { with: { type: "json" } })).default;
// The monster is placed from its compendium actor; Multiattack is its own embedded item (the id at the end of the item uuid
// Compendium.dnd-ravenloft-horrors-within.actors.Actor.rhwSaidradHonair.Item.Ok0SNjp30aj3jYkx), used through its utility
// activity. The feature it may swap in (Spellcasting) is found on the placed actor by its English name.
const CREATURE = ["Compendium.dnd-ravenloft-horrors-within.actors.Actor.rhwSaidradHonair", "rhwSaidradHonair"];
const ITEM = "Ok0SNjp30aj3jYkx";
const ACTIVITY = "5Gh8iddyAwSXJKX4";
const SWAP = "spellcasting";
const FOE = "mmBanditCaptain0";

// covers: on her turn the monster opens Multiattack; the plan carries three bursts plus one swap for her Spellcasting, and a
// casting activity of that feature is then not refused for want of an action.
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

  // The Spellcasting feature on the placed actor: its item id and one of its activities that costs an action.
  const swap = await h.script(`const a = ${h.actorOf(monster)};
    const want = ${JSON.stringify(SWAP)};
    const named = (i) => String(i.flags?.babele?.originalName ?? i.name ?? "").toLowerCase() === want;
    const item = a?.items.find(named);
    const acts = item ? [...item.system.activities.values()] : [];
    const act = acts.find((x) => x.activation?.type === "action") ?? acts[0] ?? null;
    return item && act ? { itemId: item.id, activityId: act.id, type: act.type, activation: act.activation?.type ?? null } : null;`);
  h.log(`swapped-in feature: ${JSON.stringify(swap)}`);
  if (!swap) { h.expect(false, "the Spellcasting feature was not found on the placed monster"); return; }

  const budget = () => ctx.engine("budget", { tokenId: monster.id });
  // Multiattack itself (a utility with nothing to resolve: used, not settled) opens the plan and spends the action.
  await ctx.use({ tokenId: monster.id, itemId: ITEM, activityId: ACTIVITY, targetTokenIds: [], consume: false });
  let b1 = null;
  await h.until(async () => !!(b1 = await budget())?.multi, 16);
  h.log(`after Multiattack: budget ${JSON.stringify(b1)?.slice(0, 600)}`);
  const replace = b1?.multi?.plan?.replace ?? [];
  h.expect(replace.some((r) => r.n === 1 && (r.refs ?? []).includes(`id:${swap.itemId}`))
    && Number(b1?.attacks?.granted) === 3,
  "check 1: the opened plan holds three attacks and one swap for the Spellcasting feature");

  // The action is spent; the engine's own issue list for a casting activity of Spellcasting must not say the action is gone.
  const noAction = await h.script('return game.i18n.localize("DND5ECOMBAT.Souci.noAction");');
  const issues = (await ctx.engine("issues", { tokenId: monster.id, itemId: swap.itemId, activityId: swap.activityId })) ?? [];
  h.log(`issues of the Spellcasting activity inside Multiattack: ${issues.join(" / ") || "none"}`);
  h.expect(swap.activation === "action" && Number(b1?.action) === 0 && typeof noAction === "string"
    && !issues.some((line) => String(line).includes(noAction)),
  "check 2: with the action spent on Multiattack, a Spellcasting activity still fits it (no lost-action issue)");
});
