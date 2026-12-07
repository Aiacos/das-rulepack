// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./xge-feature-wizard-war-10-durable-magic.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.world.ddb-base-world-ddb-classes.Item.ZCzVrm85T4KYYnZd";
const EFFECT = "kbv8F9HvRAPIKoKK";
// A concentration spell to hold, found by name on the game master's page (SRD 2024 first, then the older SRD).
const FIND_SPELL = `for (const p of ["dnd5e.spells24", "dnd5e.spells"]) {
    const pack = game.packs.get(p);
    if (!pack) continue;
    const index = await pack.getIndex();
    const e = index.find((x) => x.name === "Bless");
    if (e) return e.uuid ?? \`Compendium.\${p}.Item.\${e._id}\`;
  }
  return null;`;

// covers: without concentration the feature's bonus stays off; holding concentration on a spell turns it on;
// dropping that concentration turns it off again.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const wizard = await h.caster();
  if (!wizard) { h.expect(false, "the caster could not be found"); return; }
  const actor = h.actorOf(wizard);
  const itemId = await h.give(wizard, ITEM);
  const spellUuid = await h.script(FIND_SPELL);
  if (!spellUuid) { h.expect(false, "no concentration spell on the server: nothing could be checked"); return; }
  const spellId = await h.give(wizard, spellUuid, { spell: true });
  await h.pause(1500);
  const state = () => h.script(`const a = ${actor};
    const e = a?.items.get(${JSON.stringify(itemId)})?.effects.get(${JSON.stringify(EFFECT)});
    return { found: !!e, disabled: e?.disabled ?? null, ac: a?.system.attributes.ac.value ?? null,
      concentrating: Array.from(a?.concentration?.effects ?? []).length };`);

  const idle = await state();
  h.log(`before: ${JSON.stringify(idle)}`);
  h.expect(idle.found && idle.disabled === true && idle.concentrating === 0,
    "check 1: not concentrating, the feature's bonus effect is off");

  const { effectId } = await ctx.engine("concentrate", { tokenId: wizard.id, itemId: spellId });
  if (effectId) {
    ctx.restore(() => h.script(`await ${actor}?.effects.get(${JSON.stringify(effectId)})?.delete(); return true;`)
      .catch(() => {}));
  }
  let held = null;
  await h.until(async () => { held = await state(); return held.disabled === false; }, 16);
  h.log(`concentrating: ${JSON.stringify(held)} (concentration effect ${effectId})`);
  // The armor class is logged only: an actor whose AC is a flat value does not add the effect's bonus to it.
  h.expect(!!effectId && held.disabled === false && held.concentrating >= 1,
    "check 2: holding concentration on a spell turns the bonus on");

  await h.script(`await ${actor}?.effects.get(${JSON.stringify(effectId)})?.delete(); return true;`);
  let after = null;
  await h.until(async () => { after = await state(); return after.disabled === true; }, 16);
  h.log(`after: ${JSON.stringify(after)}`);
  h.expect(after.disabled === true && after.concentrating === 0,
    "check 3: once the concentration ends the bonus is off again");
});
