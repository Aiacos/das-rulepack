// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./xge-spell-melfs-minute-meteors.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.world.ddb-base-world-ddb-spells.Item.ddbMelfsMinMet14";
const THROW = "saveMelfMinuMete";
const FOE = "mmBanditCaptain0";
const MODULE = "dnd5e-combat";

// covers: the cast on the caster's turn starts concentration; a second use in that same turn is the engine's recast (marked
// on its card), keeps that concentration, is paid with the bonus action (the action untouched), and makes the foe save.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const caster = await h.caster();
  const foe = await h.target(FOE);
  if (!caster || !foe) { h.expect(false, "the creatures could not be placed"); return; }
  const itemId = await h.give(caster, ITEM, { spell: true });
  await h.setHp(foe, 100);
  if (!(await h.combat(caster, foe))) return;

  // The caster's turn, so that the engine charges its own budget (action, bonus action).
  const current = await h.script("return game.combat?.combatant?.tokenId ?? null;");
  if (current !== caster.id && !(await h.casterTurn(caster))) {
    h.expect(false, "the caster's turn never came");
    return;
  }
  const budget = async () => {
    const b = await ctx.engine("budget", { tokenId: caster.id }).catch(() => null);
    return b ? { action: Number(b.action), bonus: Number(b.bonus) } : null;
  };
  h.log(`budget at the turn's start: ${JSON.stringify(await budget())}`);

  // The caster's concentration effects on the lent item (dnd5e's flag, read as the engine's concentrationOn reads it).
  const CONC = `const a = ${h.actorOf(caster)};
    return (a?.effects?.contents ?? []).filter((e) => e.statuses?.has?.("concentrating")).filter((e) => {
      const d = e.getFlag("dnd5e", "item") ?? {}; return (d.id === ${JSON.stringify(itemId)}) || (d.data?._id === ${JSON.stringify(itemId)});
    }).map((e) => e.id);`;

  // 1. The cast, thrown at the foe.
  const cast = await h.use({ caster, itemId, activityId: THROW, targets: [foe] });
  const since = cast.used.usageMessageId;
  let conc = [];
  await h.until(async () => (conc = (await h.script(CONC)) ?? []).length > 0, 12);
  h.log(`cast: foe ${cast.outcome(foe) ?? "no outcome"}, concentration ${JSON.stringify(conc)}`);
  h.expect(!!cast.of(foe) && conc.length === 1, "check 1: the cast resolves on the foe and the caster concentrates on the spell");
  if (conc.length !== 1) return;
  const held = conc[0];
  await h.pause(1500);
  const before = await budget();
  h.log(`budget after the cast: ${JSON.stringify(before)}`);

  // 2. The same activity used again in the same turn: the engine stops the plain use and relaunches it as a recast.
  // Its answer is `used: false` (the plain use was stopped), so it is not passed through h.use, which would throw on that.
  await h.setHp(foe, 100);
  const again = await ctx.use({ tokenId: caster.id, itemId, activityId: THROW, targetTokenIds: [foe.id] })
    .catch((e) => ({ used: false, error: String(e?.message ?? e) }));
  let recast = null;
  await h.until(async () => {
    recast = (await ctx.messagesSince(since)).find((m) => m.type === "usage" && m.id !== since
      && m.flags?.[MODULE]?.recast === true) ?? null;
    return !!recast;
  }, 20);
  h.log(`second use: used ${again?.used}, recast card ${recast?.id ?? "none"}`);
  h.expect(!!recast, "check 2: the second throw is a recast under the running concentration");
  if (!recast) return;

  await h.pause(1500);
  const after = (await h.script(CONC)) ?? [];
  h.log(`concentration after the recast: ${JSON.stringify(after)} (held ${held})`);
  h.expect(after.length === 1 && after[0] === held, "check 3: the recast keeps the very concentration the cast began");

  // 4. The recast is paid with the bonus action, not with the action.
  let spent = null;
  await h.until(async () => {
    spent = await budget();
    return !!spent && !!before && spent.bonus !== before.bonus;
  }, 12);
  h.log(`budget after the recast: ${JSON.stringify(spent)} (before ${JSON.stringify(before)})`);
  h.expect(!!before && !!spent && before.bonus >= 1 && spent.bonus === before.bonus - 1 && spent.action === before.action,
    "check 4: the recast spends the bonus action and leaves the action as it was");

  // 5. The recast throw makes the foe save.
  const r = await ctx.settle(recast.id);
  const struck = (r?.targets ?? []).find((t) => String(t?.token ?? "").endsWith(`.Token.${foe.id}`)) ?? null;
  h.log(`recast throw: step ${r?.step}, save ${struck?.save?.total ?? "none"}, damage ${struck?.damage?.applied ?? "none"}`);
  h.expect(!!struck && Number.isFinite(struck.save?.total), "check 5: the recast throw makes the foe roll its Dexterity save");
});
