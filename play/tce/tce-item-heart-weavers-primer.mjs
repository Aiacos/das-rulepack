// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./tce-item-heart-weavers-primer.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.dnd-tashas-cauldron.tcoe-magic-items.Item.tcoeHeartWeavers";
// An Enchantment cantrip with a saving throw (no slot spent), lent to the arena's caster.
const MIND_SLIVER = "Compendium.dnd-players-handbook.spells.Item.phbsplMindSliver";
const SLIVER = "pIHrgeAoBDsA7vv8";
const FOE = "mmBanditCaptain0";
const TRIES = 5;

// covers: the holder casts Mind Sliver at a foe; before the foe's saving throw the holder is offered the primer, takes it, the
// engine gives that save Disadvantage (its own line, and a save rolled with two d20 keeping the lower), and one charge is spent.
// Without the rule the primer opens no window and the save is rolled plainly.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const caster = await h.caster();
  const foe = caster ? await h.target(FOE) : null;
  if (!caster || !foe) { h.expect(false, "the creatures could not be placed"); return; }
  const actor = h.actorOf(caster);
  const itemId = await h.give(caster, ITEM);
  const item = `${actor}?.items.get(${JSON.stringify(itemId)})`;
  // Held (and attuned, should the item ask for it): the engine reads the declarations of worn equipment only.
  await h.script(`await ${item}?.update({ "system.equipped": true, "system.attuned": true }); return true;`);
  ctx.restore(() => h.script(`await ${item}?.update({ "system.equipped": false, "system.attuned": false }); return true;`)
    .catch(() => {}));
  const spellId = await h.give(caster, MIND_SLIVER, { spell: true });
  const name = await h.script(`return ${item}?.name ?? null;`);
  if (!name) { h.expect(false, "the lent primer could not be read"); return; }
  await h.pause(1000);

  // Everyone is asked for their reaction during the run, then the setting is put back.
  const asked = await ctx.engine("setting", { key: "reactionPrompts", value: "ask" });
  ctx.restore(() => ctx.engine("setting", { key: "reactionPrompts", value: asked?.before ?? "level" }).catch(() => {}));
  const spent = () => h.script(`return ${item}?.system.uses?.spent ?? null;`);
  const refill = () => h.script(`await ${item}?.update({ "system.uses.spent": 0 }); return true;`);
  ctx.restore(() => refill().catch(() => {}));
  const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

  let seen = null;
  for (let n = 0; n < TRIES && !seen; n++) {
    await h.setHp(foe, 80);
    await refill();
    await h.pause(400);
    const before = await spent();
    const mark = (await ctx.engineLog()).length;
    const since = await ctx.lastMessageId();
    let used = null;
    // The scenario tool silences every reaction by default: this use lets them open.
    const running = ctx.use({ tokenId: caster.id, itemId: spellId, activityId: SLIVER, targetTokenIds: [foe.id], consume: false,
      usageConfig: { "dnd5e-combat": { autoReact: false } } }).then((u) => { used = u; return u; })
      .catch((e) => ({ error: e.message }));
    let taken = false;
    for (const stop = Date.now() + 30000; Date.now() < stop;) {
      const r = await ctx.call("list-dialogs", { dialogsOnly: true, waitMs: 800 }).catch(() => null);
      const open = (r?.windows ?? [])[0] ?? null;
      if (open) {
        const offer = (open.buttons ?? []).find((b) => String(b.label ?? "").includes(name)) ?? null;
        if (offer) taken = true;
        await ctx.call("answer-dialog", { id: open.id, button: offer ? offer.action ?? offer.label : "none" }).catch(() => {});
      } else if ((await ctx.engineLog()).slice(mark).some((l) => /action resolved/.test(l))) {
        await h.pause(2500);
        if (!((await ctx.call("list-dialogs", { dialogsOnly: true, waitMs: 800 }).catch(() => null))?.windows ?? []).length) break;
      }
    }
    await running;
    await h.pause(2500);
    if (!taken) continue;
    const lines = (await ctx.engineLog()).slice(mark).map((l) => l.replace(/^dnd5e-combat \| /, ""));
    // Every roll since the cast began: the save card may come before the usage card is known to the scenario.
    const rolls = (await ctx.messagesSince(since)).flatMap((m) => m.rolls ?? []);
    seen = { try: n + 1,
      said: lines.some((l) => new RegExp(`reacts before .*saving throw: ${escaped}.*\\(Disadvantage\\)`).test(l)),
      lower: rolls.some((roll) => /2d20kl/.test(JSON.stringify(roll ?? ""))) || rolls.some((roll) => roll?.options?.advantageMode === -1),
      formulas: rolls.map((roll) => String(roll?.formula ?? "").slice(0, 24)),
      uses: [before, await spent()] };
  }
  h.log(`primer taken: ${JSON.stringify(seen)}`);
  h.expect(!!seen && seen.said, "check 1: before the foe saves against the holder's Enchantment spell, the primer is offered and taken");
  h.expect(!!seen && seen.lower, "check 2: the foe's saving throw is rolled with Disadvantage");
  h.expect(!!seen && seen.uses[1] === seen.uses[0] + 1, "check 3: one charge of the primer is spent");
  await h.script(`const open = [...foundry.applications.instances.values()]
      .filter((x) => x.rendered && /Dialog/.test(x.constructor.name));
    for (const d of open) await d.close(); return true;`);
});
