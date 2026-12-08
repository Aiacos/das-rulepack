// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./fraif-monster-cultist-of-bhaal-action-cursed-blade.json", { with: { type: "json" } })).default;
// The cultist placed from its compendium actor; the feature is its own embedded item (the id at the end of the item uuid
// Compendium.dnd-adventures-faerun.actors.Actor.aifCultistofBhaa.Item.XgyI7nMMlkBTtKmp), used on the placed actor.
const CREATURE = "Compendium.dnd-adventures-faerun.actors.Actor.aifCultistofBhaa";
const ITEM = "XgyI7nMMlkBTtKmp";
const ATTACK = "Kg1s4ab6OfgHh3zs";
const FOE = "mmBanditCaptain0";
// covers: the blade's attack roll against a foe at full hit points is rolled normally, and against the same foe a few hit points
// down it is rolled with Advantage. Without the rule both rolls are normal (the item's data carries no condition).
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const cast = await h.cast({ creature: CREATURE }, { near: "Lanceur", disposition: -1 });
  const creature = cast?.creature;
  const others = creature ? await h.cast({ foe: FOE }, { near: "Cible", disposition: 1 }) : null;
  const foe = others?.foe;
  if (!creature || !foe) { h.expect(false, "the creatures could not be placed"); return; }
  await h.pause(1000);
  // The foe stands within the blade's reach: a free square touching the cultist, inside the scene, with no wall in between.
  const at = await ctx.position(creature);
  const spot = await h.script(`const g = canvas.scene.grid.size;
    const me = canvas.scene.tokens.get(${JSON.stringify(creature.id)});
    const from = { x: ${Number(at.x)}, y: ${Number(at.y)} }; const mw = me.width ?? 1;
    const t = canvas.scene.tokens.get(${JSON.stringify(foe.id)}); const w = t.width ?? 1;
    const rest = canvas.scene.tokens.contents.filter((o) => o.id !== t.id);
    const mid = (p, n) => ({ x: p.x + n * g / 2, y: p.y + n * g / 2 });
    const spots = [];
    for (let dx = -w; dx <= mw; dx++) for (let dy = -w; dy <= mw; dy++) {
      if (dx > -w && dx < mw && dy > -w && dy < mw) continue;
      spots.push({ x: from.x + dx * g, y: from.y + dy * g });
    }
    for (const c of spots) {
      if (c.x < 0 || c.y < 0 || c.x + w * g > canvas.dimensions.width || c.y + w * g > canvas.dimensions.height) continue;
      if (rest.some((o) => o._source.x < c.x + w * g && c.x < o._source.x + (o.width ?? 1) * g
        && o._source.y < c.y + w * g && c.y < o._source.y + (o.height ?? 1) * g)) continue;
      if (["move", "sight"].some((type) => CONFIG.Canvas.polygonBackends[type]
        .testCollision(mid(from, mw), mid(c, w), { type, mode: "any" }))) continue;
      return c;
    }
    return null;`);
  if (!spot) { h.expect(false, "no free square beside the cultist"); return; }
  await ctx.call("move-token", { tokenId: foe.id, x: spot.x, y: spot.y, elevation: at.elevation ?? 0 });
  await h.pause(800);

  // The foe's hit point maximum, and the mode of the last attack roll the cultist's token made.
  const max = Number(await h.script(`return ${h.actorOf(foe)}?.system?.attributes?.hp?.max ?? null;`));
  if (!(max > 10)) { h.expect(false, "the foe's hit point maximum could not be read"); return; }
  const lastMode = () => h.script(`const m = game.messages.contents
    .filter((x) => x.type === "attack" && x.speaker?.token === ${JSON.stringify(creature.id)}).at(-1);
    return m?.rolls?.[0]?.options?.advantageMode ?? null;`);
  const strike = async (hp) => {
    await h.setHp(foe, hp);
    const mark = (await ctx.engineLog()).length;
    await h.use({ caster: creature, itemId: ITEM, activityId: ATTACK, targets: [foe], consume: false });
    await h.pause(1500);
    // Whether the engine named this blade among the roll's sources of Advantage.
    const named = (await ctx.engineLog()).slice(mark).some((l) => /attack: .*content\.Cursed Blade/.test(l));
    return { mode: await lastMode(), named };
  };

  // The arena may add its own Disadvantage (a ranged attack with a hostile creature within 5 feet): the checks read what the
  // blade adds on top of it, whatever the roll's mode without the blade.
  // 1. The foe has all its hit points: the blade adds nothing.
  const full = await strike(max);
  h.log(`foe at ${max}/${max}: attack roll mode ${full.mode}, blade named ${full.named}`);
  h.expect([0, -1].includes(full.mode) && !full.named, "check 1: against a foe with all its hit points the blade adds no Advantage");

  // 2. The same foe a few hit points down: the blade's Advantage, one step above the first roll.
  const hurt = await strike(max - 5);
  h.log(`foe at ${max - 5}/${max}: attack roll mode ${hurt.mode}, blade named ${hurt.named}`);
  h.expect(hurt.named && hurt.mode === full.mode + 1, "check 2: against a foe missing some hit points the blade gives Advantage");
});
