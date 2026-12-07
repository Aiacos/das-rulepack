// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";
import { combatOf } from "../lib/steps.mjs";

const json = (await import("./xphb-feature-bard-dance-6-tandem-footwork.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.dnd-players-handbook.classes.Item.phbbrdTandemFoot";
const ACTIVITY = "dnd5eactivity000";
const INSPIRATION = "Compendium.dnd-players-handbook.classes.Item.phbbrdBardicInsp";
const FOE = "mmBanditCaptain0";
// The bard class of the same package, found by its identifier (its scale gives the die the activity rolls).
const BARD_CLASS = `const pack = game.packs.get("dnd-players-handbook.classes");
  const index = await pack?.getIndex({ fields: ["system.identifier"] });
  return index?.find((e) => e.type === "class" && e.system?.identifier === "bard")?.uuid ?? null;`;
// The engine's cards for this item's die added to an Initiative, posted since `t0` (the page's clock).
const CARDS = (t0) => `return game.messages.contents.filter((m) => (m.timestamp >= ${Number(t0) || 0})
  && m.flags?.["dnd5e-combat"]?.rollBonus?.item === "tandem-footwork"
  && m.flags["dnd5e-combat"].rollBonus.kind === "initiative").map((m) => m.flags["dnd5e-combat"].rollBonus.added);`;

// covers: at the bard's first Initiative the engine offers the die; accepted, one Bardic Inspiration use is spent and the
// rolled number is added to the bard's own Initiative (20 set by the play).
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const bearer = await h.caster();
  const foe = await h.target(FOE);
  if (!bearer || !foe) return;
  const actor = h.actorOf(bearer);

  // One bard level, then Bardic Inspiration (three uses, none spent), then the feature, which pays with it.
  const bard = await h.script(BARD_CLASS);
  if (bard) await h.give(bearer, bard);
  const inspiration = await h.give(bearer, INSPIRATION);
  await h.pause(800);
  await h.script(`await ${actor}.items.get(${JSON.stringify(inspiration)})?.update({ "system.uses.max": "3",
    "system.uses.spent": 0 }); return true;`);
  const itemId = await h.give(bearer, ITEM);
  await h.pause(1000);
  const formula = await h.script(`return ${actor}.items.get(${JSON.stringify(itemId)})?.system.activities
    .get(${JSON.stringify(ACTIVITY)})?.roll?.formula ?? null;`);
  const die = await h.script(`return String(${actor}.getRollData()?.scale?.bard?.inspiration ?? "");`);
  const spent = () => h.script(`return ${actor}.items.get(${JSON.stringify(inspiration)})?.system.uses.spent ?? null;`);
  const before = await spent();
  const t0 = await h.script("return Date.now();");
  h.log(`bard class ${bard}, activity formula ${formula}, scale die ${die}, inspiration spent ${before}`);

  // The combat gives the bard its first Initiative (20): the engine asks whether to add the die; "add" is the second option.
  if (!(await h.combat(bearer, foe))) return;
  const asked = await h.answer(1, 30);
  h.expect(asked, "check 1: the bard's first Initiative opens the question for this feature's die");

  const initiative = async () => (await combatOf(ctx))?.combatants?.find((c) => c.tokenId === bearer.id)?.initiative ?? null;
  let added = null;
  await h.until(async () => { added = (await h.script(CARDS(t0)))?.[0] ?? null; return Number.isFinite(added); }, 20);
  await h.pause(1500);
  const now = await initiative();
  h.log(`die added ${added}, bard Initiative ${now}`);
  h.expect(Number.isFinite(added) && added >= 1 && now === 20 + added,
    "check 2: the card is this feature's, and the rolled number is added to the bard's Initiative");

  const after = await spent();
  h.log(`inspiration spent ${before} -> ${after}`);
  h.expect(Number.isFinite(before) && after === before + 1, "check 3: one use of Bardic Inspiration is spent");
});
