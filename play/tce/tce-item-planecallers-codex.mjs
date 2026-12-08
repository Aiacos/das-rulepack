// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./tce-item-planecallers-codex.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.dnd-tashas-cauldron.tcoe-magic-items.Item.tcoePlanecallers";
const ACTIVITY = "dnd5eactivity000";
const EFFECT = "uO4mXpzWnTwghox8";

// covers: a creature's blow is rolled normally; once the codex's charge activity has placed its effect on that creature, the
// effect carries Advantage on attack rolls and the same blow is rolled with Advantage. Without the rule the placed effect is
// empty and the blow stays normal (checks 2 and 3 fail).
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const reader = await h.caster();
  const ally = await h.target("mmBanditCaptain0");
  if (!reader || !ally) { h.expect(false, "the creatures could not be placed"); return; }
  const itemId = await h.give(reader, ITEM);
  await h.pause(1000);

  // The creature is moved to a free square beside the caster, with no wall between the two (the arena has walls).
  const at = await ctx.position(reader);
  const spot = await h.script(`const g = canvas.scene.grid.size; const at = { x: ${Number(at.x)}, y: ${Number(at.y)} };
    const others = canvas.scene.tokens.contents.filter((t) => t.id !== ${JSON.stringify(ally.id)});
    const centre = (p) => ({ x: p.x + g / 2, y: p.y + g / 2 });
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) {
      const c = { x: at.x + dx * g, y: at.y + dy * g };
      if (c.x < 0 || c.y < 0) continue;
      if (others.some((t) => Math.abs(t._source.x - c.x) < g && Math.abs(t._source.y - c.y) < g)) continue;
      const blocked = ["move", "sight"].some((type) => CONFIG.Canvas.polygonBackends[type]
        .testCollision(centre(at), centre(c), { type, mode: "any" }));
      if (!blocked) return c;
    }
    return null;`);
  if (!spot) { h.expect(false, "no free square beside the caster"); return; }
  await ctx.call("move-token", { tokenId: ally.id, x: spot.x, y: spot.y, elevation: at.elevation ?? 0 });
  await h.pause(1000);

  // One attack activity of the creature (melee first), its effect name on the codex, and one blow at the caster with its mode.
  const info = await h.script(`const a = ${h.actorOf(ally)}; let melee = null; let any = null;
    for (const i of a?.items ?? []) for (const act of i.system.activities ?? []) {
      if (act.type !== "attack") continue;
      any ??= { item: i.id, activity: act.id };
      if (!melee && act.attack?.type?.value === "melee") melee = { item: i.id, activity: act.id };
    }
    const effect = ${h.actorOf(reader)}?.items.get(${JSON.stringify(itemId)})?.effects.get(${JSON.stringify(EFFECT)});
    return { blow: melee ?? any, effect: effect?.name ?? null };`);
  if (!info?.blow || !info?.effect) { h.expect(false, "no attack of the creature, or the codex effect, was found"); return; }
  const blow = async () => {
    await h.setHp(reader, 100);
    await h.use({ caster: ally, itemId: info.blow.item, activityId: info.blow.activity, targets: [reader], consume: false });
    await h.pause(1500);
    return h.script(`const m = game.messages.contents.filter((x) => x.type === "attack").at(-1);
      return { mode: m?.rolls?.[0]?.options?.advantageMode ?? null };`);
  };

  const plain = await blow();
  h.log(`blow before the codex: ${JSON.stringify(plain)}`);
  h.expect(plain?.mode === 0, "check 1: before the codex's charge the creature's blow is rolled normally");

  // The charge activity used on the creature, without spending a charge; its effect read among the creature's new effects.
  const placed = await h.fresh(ally);
  await h.use({ caster: reader, itemId, activityId: ACTIVITY, targets: [ally], consume: false });
  const called = async () => (await placed()).filter((e) => e.name === info.effect);
  await h.until(async () => (await called()).length > 0, 16);
  const mine = await called();
  const changes = mine.length ? await h.script(`const e = ${h.actorOf(ally)}?.effects.get(${JSON.stringify(mine[0]._id ?? mine[0].id)});
    return (e?.system?.changes ?? e?.changes ?? []).map((c) => ({ key: c.key, value: String(c.value) }));`) : [];
  h.log(`placed: ${mine.length}, changes ${JSON.stringify(changes)}`);
  h.expect(mine.length === 1 && ["str", "dex"].every((a) => (changes ?? [])
    .some((c) => c.key === `system.abilities.${a}.attack.roll.mode` && c.value === "1")),
  "check 2: the codex's effect is on the creature and gives Advantage on its attack rolls");

  const helped = await blow();
  h.log(`blow under the codex: ${JSON.stringify(helped)}`);
  h.expect(helped?.mode === 1, "check 3: under the codex's effect the creature's blow is rolled with Advantage");
});
