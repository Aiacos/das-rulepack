// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import(
  "./wow-monster-lord-godfrey-action-cursed-bullet.json", { with: { type: "json" } })).default;
// The monster is placed from its compendium actor (a full uuid: a bare 16-character id would be looked up in the Monster
// Manual); the action is its own embedded item (...Actor.wowLordGodfreyj7.Item.Z9Ko8aWM8rN8Icbk), used on the placed actor.
const CREATURE = "Compendium.dnd-world-warcraft.actors.Actor.wowLordGodfreyj7";
const ITEM = "Z9Ko8aWM8rN8Icbk";
const ATTACK = "RsBMHxIWLOgWeCpp";
const OTHER = "mmBanditCaptain0";
// Under the target's maximum (hit points set above it are cut at the next damage), and above 10 (the most 1d10 can deal).
const HP = 40;

// covers: a hit leaves the target Poisoned; at the end of its turn the engine repeats the item's Constitution save, which a
// forced failure (save bonus -50) leaves Poisoned and a forced success (save bonus +50) ends. Without the rule no repeated
// save is ever made and the condition never ends (checks 2 and 3 fail).
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const cast = await h.cast({ godfrey: CREATURE }, { near: "Lanceur", disposition: 1 });
  const godfrey = cast?.godfrey ?? null;
  const victim = godfrey ? (await h.cast({ victim: OTHER }, { near: "Cible", disposition: -1 }))?.victim : null;
  if (!godfrey || !victim) { h.expect(false, "the creatures could not be placed"); return; }
  const actor = h.actorOf(victim);
  await h.setHp(victim, HP);
  await h.pause(1000);

  // The victim's Constitution save bonus, forced for each repeated save and put back after the run.
  const was = await h.script(`return ${actor}?.system?.abilities?.con?.bonuses?.save ?? "";`);
  ctx.restore(() => h.script(`await ${actor}?.update({ "system.abilities.con.bonuses.save": ${JSON.stringify(String(was ?? ""))} });
    return true;`).catch(() => {}));
  const saveBonus = (n) => h.script(`await ${actor}.update({ "system.abilities.con.bonuses.save": ${JSON.stringify(String(n))} });
    return true;`);
  // The repeated saves the engine asked of the victim (its resave cards).
  const resaves = () => h.script(`const t = canvas.scene.tokens.get(${JSON.stringify(victim.id)});
    return game.messages.contents.filter((m) => m.getFlag("dnd5e-combat", "resave")?.token === t?.uuid).length;`);

  // A combat with Lord Godfrey first, then the victim.
  if (!(await h.combat(godfrey, victim))) return;
  await h.pause(800);

  // The cursed bullet, used until it hits.
  const done = await h.useUntil("hit", { caster: godfrey, itemId: ITEM, activityId: ATTACK, targets: [victim], consume: false },
    victim);
  if (!done) return;
  const poisoned = await h.until(async () => h.hasStatus(victim, "poisoned"), 12);
  h.log(`hit: ${done.outcome(victim)}, poisoned ${poisoned}`);
  h.expect(poisoned, "check 1: a hit leaves the victim Poisoned");
  if (!poisoned) return;

  // The victim's turn: its start brings the item's 1d10 poison (the engine's own reading, logged only).
  await h.setHp(victim, HP);
  const before = Number(await resaves()) || 0;
  if (!(await h.nextTurn())) return;
  await h.until(async () => (await h.hp(victim)) < HP, 12);
  h.log(`start of the victim's turn: ${HP} -> ${await h.hp(victim)}`);

  // The end of that turn, the save forced to fail: a repeated save is made, and the victim stays Poisoned.
  await saveBonus(-50);
  await h.pause(800);
  if (!(await h.nextTurn())) return;
  const asked = await h.until(async () => (Number(await resaves()) || 0) > before, 16);
  await h.pause(3000);
  const kept = await h.hasStatus(victim, "poisoned");
  h.log(`end of the victim's turn (bonus -50): resave ${asked}, poisoned ${kept}`);
  h.expect(asked && kept, "check 2: at the end of its turn the victim repeats the save, and a failure keeps it Poisoned");

  // One round on, the save forced to succeed: the condition ends at the end of the victim's next turn.
  const second = Number(await resaves()) || 0;
  await saveBonus(50);
  await h.pause(800);
  if (!(await h.nextTurn())) return;
  await h.setHp(victim, HP);
  if (!(await h.nextTurn())) return;
  const again = await h.until(async () => (Number(await resaves()) || 0) > second, 16);
  const cured = await h.until(async () => !(await h.hasStatus(victim, "poisoned")), 16);
  h.log(`end of the victim's next turn (bonus +50): resave ${again}, poison ended ${cured}`);
  h.expect(again && cured, "check 3: a successful repeated save at the end of its turn ends the Poisoned condition");
});
