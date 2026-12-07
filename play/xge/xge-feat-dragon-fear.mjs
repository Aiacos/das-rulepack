// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./xge-feat-dragon-fear.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.world.ddb-base-world-ddb-feats.Item.igX28or3WoX7aAqQ";
const ROAR = "saveDragFearfeat";
const FOE = "mmBanditCaptain0";
const HP = 100;

// covers: a foe that fails the roar's save is Frightened; each time it then takes damage it saves again (the rule): a forced
// failure keeps it Frightened, a forced success ends the fear. The foe's Wisdom saves are forced (a large malus, then a large
// bonus), so nothing rests on the dice. The item's own data has no repeated save: without the rule no save follows the damage.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const caster = await h.caster();
  const foe = await h.target(FOE);
  if (!caster || !foe) { h.expect(false, "the creatures could not be placed"); return; }
  const itemId = await h.give(caster, ITEM);
  await h.setHp(foe, HP);
  ctx.restore(() => ctx.removeStatusEffects(foe, "frightened"));

  // The foe's Wisdom saves are forced: every one fails first, every one passes later. Put back after the run.
  const actor = h.actorOf(foe);
  const was = await h.script(`return ${actor}?.system?.abilities?.wis?.bonuses?.save ?? "";`);
  ctx.restore(() => h.script(`await ${actor}.update({ "system.abilities.wis.bonuses.save": ${JSON.stringify(String(was ?? ""))} });
    return true;`).catch(() => null));
  const forceSave = (bonus) => h.script(`await ${actor}.update({ "system.abilities.wis.bonuses.save": ${JSON.stringify(bonus)} });
    return true;`);
  await forceSave("-40");
  await h.pause(1000);

  // 1. The roar, its area laid on the foe's square only; the Breath Weapon use it costs is not spent (the caster has none).
  const roar = await h.useUntil("failedSave", { caster, itemId, activityId: ROAR, targets: [foe], consume: false,
    area: { shape: "rectangle", ...(await ctx.box(foe)) } }, foe);
  if (!roar) return;
  const regionId = roar.used?.regionId ?? null;
  if (regionId) ctx.restore(() => ctx.call("delete-scene-object", { type: "Region", objectId: regionId }).catch(() => {}));
  const since = roar.used.usageMessageId;
  const scared = await h.until(async () => h.hasStatus(foe, "frightened"), 12);
  h.log(`roar: ${roar.outcome(foe)}, region ${regionId ?? "none"}, frightened ${scared}`);
  h.expect(scared, "check 1: the foe that fails the roar's save is Frightened");
  if (!scared) return;

  // A repeated save for the foe after damage (message ids already seen are skipped).
  const seen = new Set();
  const resaveOf = (m) => m?.flags?.["dnd5e-combat"]?.resave ?? null;
  const nextResave = async () => {
    for (let k = 0; k < 16; k++) {
      await h.pause(500);
      const found = (await ctx.messagesSince(since)).find((m) => m.type === "usage" && !seen.has(m.id)
        && resaveOf(m)?.moment === "isDamaged" && String(resaveOf(m)?.token ?? "").endsWith(`.Token.${foe.id}`));
      if (found) { seen.add(found.id); return found; }
    }
    return null;
  };
  const saveOf = async (message) => {
    const r = await ctx.settle(message.id);
    return (r?.targets ?? []).find((x) => String(x?.token ?? "").endsWith(`.Token.${foe.id}`))?.save ?? null;
  };
  const hurt = () => h.script(`await ${actor}.applyDamage(5); return true;`);

  // 2. Damage while the saves still fail: a repeated save comes, fails, and the fear stays.
  await hurt();
  const first = await nextResave();
  const firstSave = first ? await saveOf(first) : null;
  await h.pause(1000);
  const still = await h.hasStatus(foe, "frightened");
  h.log(`first damage: resave ${first?.id ?? "none"}, save ${firstSave?.total ?? "none"} (${firstSave?.success}), frightened ${still}`);
  h.expect(!!first && firstSave?.success === false && still,
    "check 2: taking damage makes the Frightened foe save again; failing, it stays Frightened");
  if (!first) return;

  // 3. The saves now forced to pass: the next damage brings a repeated save that ends the fear.
  await forceSave("+40");
  await h.pause(1000);
  await hurt();
  const second = await nextResave();
  const secondSave = second ? await saveOf(second) : null;
  const freed = await h.until(async () => !(await h.hasStatus(foe, "frightened")), 12);
  h.log(`second damage: resave ${second?.id ?? "none"}, save ${secondSave?.total ?? "none"} (${secondSave?.success}), freed ${freed}`);
  h.expect(!!second && secondSave?.success === true && freed,
    "check 3: a repeated save that succeeds after damage ends the foe's fear");
});
