// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./wow-option-expendable-minions.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.dnd-world-warcraft.classes.Item.wowinvExpendMini";
// A summon of the caster's own, through dnd5e's summon activity (flags.dnd5e.summon.origin): the Steel Defender, already played
// with summonAt on the test world; the artificer levels give it its hit points.
const OPTIONS = "Compendium.dnd-forge-artificer.options.Item";
const ARTIFICER = `${OPTIONS}.efaArtificer0000`;
const DEFENDER = `${OPTIONS}.efabatSteelDefen`;
const SUMMON = "aEZfDItSfjH7OXac";
const FOE = "mmBanditCaptain0";
// The warlock class of the system's classes compendium, found by its identifier (the heal reads @classes.warlock.levels).
const FIND_WARLOCK = `const pack = game.packs.get("dnd5e.classes"); if (!pack) return null;
  const index = await pack.getIndex({ fields: ["system.identifier"] });
  return index.find((e) => e.type === "class" && e.system?.identifier === "warlock")?.uuid ?? null;`;

// covers: a creature the warlock summoned drops to 0 HP and the free prompt heals the warlock by level plus Charisma; a foe
// that is no summon of the warlock drops to 0 HP and nothing is offered.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const caster = await h.caster();
  const foe = caster ? await h.target(FOE) : null;
  if (!caster || !foe) { h.expect(false, "the creatures could not be placed"); return; }
  const actor = h.actorOf(caster);

  const warlock = await h.script(FIND_WARLOCK);
  if (!warlock) { h.expect(false, "no warlock class in the system's classes compendium"); return; }
  await ctx.ensureItem(caster, warlock, { system: { levels: 9 } });
  await ctx.ensureItem(caster, ARTIFICER, { system: { levels: 3 } });
  const itemId = await h.give(caster, ITEM);
  const defenderId = await h.give(caster, DEFENDER);
  await h.pause(1500);
  const name = await h.script(`return ${actor}.items.get(${JSON.stringify(itemId)})?.name ?? null;`);
  const heal = await h.script(`const d = ${actor}.getRollData();
    return (Number(d.classes?.warlock?.levels) || 0) + (Number(d.abilities?.cha?.mod) || 0);`);
  const max = await h.script(`return ${actor}.system.attributes.hp.max;`);
  h.log(`feature ${name}; expected heal ${heal}; caster max HP ${max}`);
  if (!name || !(heal > 0) || !(max > heal + 1)) { h.expect(false, "the lent feature or the caster's numbers could not be read"); return; }

  // Everyone is asked for their reaction during the run, then the setting is put back.
  const asked = await ctx.engine("setting", { key: "reactionPrompts", value: "ask" });
  ctx.restore(() => ctx.engine("setting", { key: "reactionPrompts", value: asked?.before ?? "level" }).catch(() => {}));

  // The windows open on the page for a while: the one offering the feature is answered (`take`) or declined; others declined.
  const watch = async (take, ms) => {
    let offered = false;
    for (const stop = Date.now() + ms; Date.now() < stop && !offered;) {
      const r = await ctx.call("list-dialogs", { dialogsOnly: true, waitMs: 800 }).catch(() => null);
      for (const d of r?.windows ?? []) {
        const labels = (d.buttons ?? []).map((x) => x.label ?? "");
        const b = (d.buttons ?? []).find((x) => String(x.label ?? "").includes(name));
        if (b) offered = true;
        const none = (d.buttons ?? []).find((x) => x.action === "none") ?? null;
        const press = (b && take) ? b : none;
        h.log(`window ${d.title ?? ""} [${labels.join(", ")}]: ${press ? press.label : "left open"}`);
        if (press) await ctx.call("answer-dialog", { id: d.id, button: press.action ?? press.label }).catch(() => {});
      }
    }
    return offered;
  };

  // 1. A foe that nobody summoned drops to 0 HP in the caster's sight: the feature is not offered.
  await h.setHp(caster, 1);
  await h.hpThroughActor(foe, 0);
  const offeredForFoe = await watch(false, 8000);
  h.expect(!offeredForFoe, "check 1: a creature that is no summon of the warlock drops to 0 HP and the feature is not offered");

  // 2. The caster's own summon, two squares below it (the arena's other tokens are to its right), drops to 0 HP.
  const grid = await ctx.gridSize();
  const p = await ctx.position(caster);
  const live = async () => (await ctx.call("list-scene-objects", { type: "Token" })).objects.Token.map((t) => t.id);
  const actorsBefore = await h.script("return game.actors.map((a) => a.id);");
  const summoned = [];
  ctx.restore(async () => {
    const now = await live();
    for (const id of summoned) {
      if (now.includes(id)) await ctx.call("delete-scene-object", { type: "Token", objectId: id }).catch(() => {});
    }
    await h.script(`const before = new Set(${JSON.stringify(actorsBefore)});
      for (const a of game.actors.filter((x) => !before.has(x.id) && !x.getActiveTokens().length)) await a.delete();
      return true;`);
  });
  const minion = (await ctx.engine("summonAt", { tokenId: caster.id, itemId: defenderId, activityId: SUMMON,
    x: p.x, y: p.y + 2 * grid })).tokens?.[0];
  if (!minion) { h.expect(false, "the summon could not be placed"); return; }
  summoned.push(minion.id);
  await h.pause(2500);
  const origin = await h.script(`const a = canvas.scene.tokens.get(${JSON.stringify(minion.id)})?.actor;
    return { origin: a?.getFlag("dnd5e", "summon")?.origin ?? null, hp: a?.system.attributes.hp.value ?? null };`);
  h.log(`summon ${minion.name}: ${JSON.stringify(origin)}`);
  if (!(Number(origin?.hp) > 0)) await h.hpThroughActor(minion, 10);
  await h.setHp(caster, 1);
  await h.pause(800);
  await h.hpThroughActor(minion, 0);
  const offered = await watch(true, 20000);
  const hpOf = async (t) => { const v = await h.hp(t); return typeof v === "number" ? v : Number(v?.value); };
  let after = null;
  await h.until(async () => { after = await hpOf(caster); return after !== 1; }, 16);
  h.log(`offered ${offered}; caster HP 1 -> ${after}`);
  h.expect(offered, "check 2: the warlock's summon drops to 0 HP and the feature is offered to the warlock");
  h.expect(after === 1 + heal, "check 3: taken, the warlock regains its warlock level plus its Charisma modifier");
});
