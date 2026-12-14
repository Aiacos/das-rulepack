// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import(
  "./wow-monster-thrall-legendary-spirit-wolf-strike.json", { with: { type: "json" } })).default;
// Thrall placed from his compendium actor (actorUuid); the legendary action is his own embedded item (the id at the end of the
// item uuid Compendium.dnd-world-warcraft.actors.Actor.wowThrallGZRj1Vq.Item.b4LzFKTzxRj3XmdG), used on the placed actor. The
// attack whose Advantage the engine is asked about is the first attack activity found on the placed actor's items.
const CREATURE = "Compendium.dnd-world-warcraft.actors.Actor.wowThrallGZRj1Vq";
const ITEM = "b4LzFKTzxRj3XmdG";
const SAVE = "rR0KZ0XH6HxAlfLy";
const MARK = "wow-thrall-spirit-wolf-strike";
const FIRST = "mmBanditCaptain0";
const SECOND = "mmKnight00000000";
const ENGINE = "/modules/dnd5e-combat/scripts";

// covers: on the foe's turn the legendary save is failed (d20 forced to 1); the foe carries the rule's mark, Thrall's attack
// has the feature's Advantage against it and not against an unmarked foe; the mark holds through Thrall's next turn start
// and is gone once that turn ends. Without the rule checks 1, 2 and 4 fail.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const cast = await h.cast({ thrall: CREATURE }, { near: "Lanceur", disposition: -1 });
  const thrall = cast?.thrall;
  const others = thrall ? await h.cast({ first: FIRST, second: SECOND }, { near: "Cible", disposition: 1 }) : null;
  const { first, second } = others ?? {};
  if (!thrall || !first || !second) { h.expect(false, "the creatures could not be placed"); return; }
  await h.setHp(first, 100);
  await h.pause(1000);

  // The engine's mark of the rule, read on a foe's own actor.
  const marks = async (token) => Number(await h.script(`return (${h.actorOf(token)}?.effects ?? [])
    .filter((e) => !e.disabled && e.getFlag("dnd5e-combat", "mark") === ${JSON.stringify(MARK)}).length;`)) || 0;
  // The engine's declared Advantage reasons for an attack of Thrall against a foe: true when the feature gives one.
  const advantage = (token) => h.script(`const T = await import("${ENGINE}/adapter/engine/triggers.mjs");
    const k = canvas.scene.tokens.get(${JSON.stringify(thrall.id)}); const v = canvas.scene.tokens.get(${JSON.stringify(token.id)});
    const feature = k?.actor?.items.get(${JSON.stringify(ITEM)});
    const act = (k?.actor?.items.contents ?? []).flatMap((i) => [...(i.system.activities?.values?.() ?? [])])
      .find((a) => a.type === "attack");
    if (!act || !feature) return null;
    return T.declaredAttackModifiers(k, v, act).advantage.includes(feature.name);`, 15000);

  // Thrall acts first; the legendary action is taken on the foe's turn, as the table would.
  if (!(await h.combat(thrall, first))) return;
  const turnOf = () => h.script("return game.combat?.combatant?.tokenId ?? null;");
  for (let k = 0; k < 2 && (await turnOf()) !== first.id; k++) await h.nextTurn();
  if ((await turnOf()) !== first.id) { h.expect(false, "the turn never came to the foe"); return; }

  await ctx.engine("rigD20", { face: 1, count: 1 });
  const done = await h.use({ caster: thrall, itemId: ITEM, activityId: SAVE, targets: [first], consume: false });
  const outcome = done.outcome(first);
  const on = await h.until(async () => (await marks(first)) === 1, 12);
  h.log(`forced 1: ${outcome}, marked ${on}, hit points ${await h.hp(first)}`);
  h.expect(outcome === "failedSave" && on, "check 1: the foe that fails the save carries the rule's mark");
  if (!on) return;

  const withMark = await advantage(first);
  const withoutMark = await advantage(second);
  h.log(`advantage from the feature: marked foe ${withMark}, unmarked foe ${withoutMark}`);
  h.expect(withMark === true, "check 2: Thrall's attack against the marked foe has the feature's Advantage");
  h.expect(withoutMark === false, "check 3: an unmarked foe gives Thrall no Advantage from the feature");

  // Thrall's next turn starts: the mark is still there.
  if (!(await h.nextTurn())) return;
  await h.pause(1500);
  const held = (await turnOf()) === thrall.id && (await marks(first)) === 1;
  h.expect(held, "check 4: the mark still holds when Thrall's next turn starts");

  // Thrall's turn ends: the mark is gone.
  if (!(await h.nextTurn())) return;
  const gone = await h.until(async () => (await marks(first)) === 0, 12);
  h.log(`mark gone once Thrall's turn ended: ${gone}`);
  h.expect(gone, "check 5: the mark ends when Thrall's next turn ends");
});
