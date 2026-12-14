// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./wow-item-judgment-armor.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.dnd-world-warcraft.items.Item.wowJudgmentArmmw";
const UNDEAD = "mmZombie00000000";
const HUMANOID = "mmBanditCaptain0";
// A page script: the first item of a token's actor that carries an attack activity, or null.
const WEAPON = (tokenId) => `const actor = canvas.scene.tokens.get(${JSON.stringify(tokenId)})?.actor;
  const w = (actor?.items ?? []).find((i) => i.system?.activities?.some?.((a) => a.type === "attack"));
  return w ? w.id : null;`;

// covers: worn, the armor gives Disadvantage to an undead's attack on its wearer and not to a humanoid's; taken off, the
// undead's attack loses that Disadvantage.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const wearer = await h.caster();
  const cast = wearer ? await h.cast({ undead: UNDEAD, humanoid: HUMANOID }, { near: "Cible", disposition: -1 }) : null;
  const { undead, humanoid } = cast ?? {};
  if (!wearer || !undead || !humanoid) { h.expect(false, "the creatures could not be placed"); return; }
  const itemId = await h.give(wearer, ITEM);
  const actor = h.actorOf(wearer);
  const wear = (on) => h.script(`await ${actor}.items.get(${JSON.stringify(itemId)})?.update({ "system.equipped": ${on === true},
    "system.attuned": ${on === true} }); return true;`);
  await wear(true);
  await h.pause(1000);
  const name = await h.script(`return ${actor}.items.get(${JSON.stringify(itemId)})?.name ?? null;`);
  const undeadWeapon = await h.script(WEAPON(undead.id));
  const humanoidWeapon = await h.script(WEAPON(humanoid.id));
  if (!name || !undeadWeapon || !humanoidWeapon) { h.expect(false, "the armor or the attacks could not be read"); return; }
  const reasons = (attacker, itemId2) => ctx.engine("attackReasons", { attackerId: attacker.id, targetId: wearer.id, itemId: itemId2 });
  const fromArmor = (r) => (r?.disadvantage ?? []).some((x) => String(x).endsWith(`.${name}`));

  const byUndead = await reasons(undead, undeadWeapon);
  const byHumanoid = await reasons(humanoid, humanoidWeapon);
  h.log(`worn — undead: ${JSON.stringify(byUndead?.disadvantage ?? null)}, humanoid: ${JSON.stringify(byHumanoid?.disadvantage ?? null)}`);
  h.expect(fromArmor(byUndead), "check 1: the undead's attack on the wearer has the armor's Disadvantage");
  h.expect(!!byHumanoid && !fromArmor(byHumanoid), "check 2: a humanoid's attack on the wearer has no Disadvantage from the armor");

  await wear(false);
  await h.pause(1000);
  const unworn = await reasons(undead, undeadWeapon);
  h.log(`taken off — undead: ${JSON.stringify(unworn?.disadvantage ?? null)}`);
  h.expect(!!unworn && !fromArmor(unworn), "check 3: once the armor is taken off, the undead's attack loses that Disadvantage");
});
