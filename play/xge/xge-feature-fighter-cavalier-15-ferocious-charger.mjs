// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./xge-feature-fighter-cavalier-15-ferocious-charger.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.world.ddb-base-world-ddb-classes.Item.EGieY8RKXuE59QmD";
const STRIKE = "Compendium.dnd-players-handbook.classes.Item.phbmnkUnarmedStr";

// covers: on an unarmed hit the engine offers the feature; taken, the target rolls the Strength save and lands Prone on a failure.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const cavalier = await h.caster();
  // Beside the cavalier: an Unarmed Strike reaches 5 feet.
  const target = await h.target("mmBanditCaptain0", "Lanceur");
  if (!cavalier || !target) { h.expect(false, "the creatures could not be placed"); return; }
  const strikeId = await h.give(cavalier, STRIKE);
  await h.give(cavalier, ITEM);
  await h.pause(1500);
  const foe = h.actorOf(target);
  const prone = () => h.script(`return ${foe}?.statuses?.has("prone") ?? false;`);
  const stand = () => h.script(`await ${foe}?.toggleStatusEffect("prone", { active: false }); return true;`);
  ctx.restore(() => stand().catch(() => {}));
  const known = async () => (await ctx.call("list-dialogs", {})).windows.map((w) => w.id);
  // The engine's on-hit window: the button that names the feature is pressed; what the window offered is handed back.
  const take = async (ids, ms = 15000) => {
    for (const stop = Date.now() + ms; Date.now() < stop;) {
      const r = await ctx.call("list-dialogs", { dialogsOnly: true, excludeIds: ids, waitMs: 1500, details: true })
        .catch(() => null);
      for (const d of r?.windows ?? []) {
        const labels = (d.buttons ?? []).map((x) => x.label);
        const b = (d.buttons ?? []).find((x) => /Ferocious Charger/i.test(x.label ?? ""));
        if (b) { await ctx.call("answer-dialog", { id: d.id, button: b.action ?? b.label }); return { labels }; }
        h.log(`a window without the feature: ${d.title ?? ""} [${labels.join(", ")}]`);
        const no = (d.buttons ?? []).find((x) => /Cancel|Annuler|No\b/i.test(x.label ?? ""));
        if (no) await ctx.call("answer-dialog", { id: d.id, button: no.action ?? no.label }).catch(() => {});
        ids.push(d.id);
        if (no) return { declined: true, labels };
      }
    }
    return null;
  };

  // Strikes until one hits, the feature is taken and the save is failed (the save is random: repeated, 20 tries at most).
  let offered = null;
  let downed = false;
  for (let n = 1; n <= 20 && !downed; n++) {
    await stand();
    await h.setHp(target, 200);
    const ids = await known();
    const u = await ctx.use({ tokenId: cavalier.id, itemId: strikeId, activityType: "attack", targetTokenIds: [target.id] });
    const asked = await take(ids);
    if (asked?.declined) break;
    const r = await ctx.settle(u.usageMessageId, { timeoutMs: 45000 }).catch(() => null);
    const hit = (r?.targets ?? []).some((t) => t.hit === true);
    if (!hit) { h.log(`strike ${n}: miss`); continue; }
    if (asked) offered = asked;
    downed = asked ? await h.until(prone, 16) : false;
    h.log(`strike ${n}: hit, window ${asked ? `[${asked.labels.join(", ")}]` : "none"}, target prone: ${downed}`);
  }
  h.expect(!!offered, "check 1: on a hit the engine's window offers the feature");
  h.expect(downed, "check 2: a target that fails the feature's Strength save is knocked Prone");
});
