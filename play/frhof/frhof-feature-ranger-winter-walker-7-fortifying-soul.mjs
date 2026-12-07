// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./frhof-feature-ranger-winter-walker-7-fortifying-soul.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.dnd-heroes-faerun.options.Item.hofWiwFortifying";
const BOLSTER = "IcnQnbtJHWyU9O0I";
const EFFECT = "yOsSorHfe1rU5lnT";
const FLAG = "flags.dnd5e-combat.saveAdvantage.frightened";
const FOE = "mmBanditCaptain0";

// covers: the ranger bolsters another creature; the effect it receives carries the Frightened save-advantage mark, the
// creature's actor reads it, and the ranger, who owns the feature but was not chosen, does not.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const ranger = await h.caster();
  const other = await h.target(FOE);
  if (!ranger || !other) { h.expect(false, "the creatures could not be placed"); return; }
  const itemId = await h.give(ranger, ITEM);
  await h.pause(800);
  await h.setHp(other, 10);
  // The name of the item's own effect, read from the lent item: the copy placed on the creature carries it.
  const name = await h.script(`return ${h.actorOf(ranger)}.items.get(${JSON.stringify(itemId)})?.effects
    .get(${JSON.stringify(EFFECT)})?.name ?? null;`);
  // The creature's effects of that name, with their changes, and the flag its actor derives from them.
  const carried = () => h.script(`const a = ${h.actorOf(other)};
    return (a?.effects ?? []).filter((e) => e.name === ${JSON.stringify(name)} && !e.disabled)
      .map((e) => ({ id: e.id, keys: (e.system?.changes ?? e.changes ?? []).map((c) => c.key) }));`);
  const flagOf = (token) => h.script(`const v = foundry.utils.getProperty(${h.actorOf(token)} ?? {}, ${JSON.stringify(FLAG)});
    return (v === undefined || v === null) ? null : String(v);`);
  const before = await flagOf(other);

  // One use of the feature's activity on the other creature, without spending the feature's use.
  // The healing roll is asked for: the feature's activity is a heal, and its effect is placed when that roll resolves.
  // Not waited to settle: the use may hold a roll window open; any window is answered with its first button and logged.
  const using = h.ctx.use({ tokenId: ranger.id, itemId, activityId: BOLSTER, targetTokenIds: [other.id], consume: false, rollDamage: true })
    .catch((e) => ({ error: e.message }));
  for (let i = 0; i < 10 && !(await carried()).length; i++) {
    await h.pause(1500);
    const r = await h.ctx.call("list-dialogs", { waitMs: 500 }).catch(() => null);
    const open = (r?.windows ?? [])[0];
    if (open) { h.log(`window during the use: ${JSON.stringify(open).slice(0, 400)}`);
      const b = (open.buttons ?? [])[0]; await h.ctx.call("answer-dialog", { id: open.id, button: b?.action ?? b?.label ?? "ok" }).catch(() => {}); }
  }
  h.log(`the use: ${JSON.stringify(await Promise.race([using, h.pause(200).then(() => "still pending")]))?.slice(0, 500)}`);
  h.log(`effect name: ${name}, flag before: ${before}`);
  await h.until(async () => (await carried()).length > 0, 16);
  const placed = await carried();
  h.log(`placed on the creature: ${JSON.stringify(placed)}`);
  h.expect(!!name && placed.length === 1, "check 1: the creature chosen receives the feature's effect");

  h.expect(placed.length === 1 && placed[0].keys.includes(FLAG),
    "check 2: the placed effect carries the change that marks Advantage on saves against Frightened");

  const after = await flagOf(other);
  h.log(`creature flag after: ${after}`);
  h.expect(before === null && after === "true", "check 3: the creature's actor now holds the Frightened save-advantage mark");

  const own = await flagOf(ranger);
  h.log(`ranger flag: ${own}`);
  h.expect(own === null, "check 4: the ranger, owner of the feature but not chosen, holds no such mark");
});
