// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./frhof-feat-purple-dragon-rook.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.dnd-heroes-faerun.options.Item.hofPurpleDragonR";
const RALLY = "x7pM3AZJgz3lZZBx";
// The arena's player character (the engine's tools/arene-sorts.mjs): Heroic Inspiration is a character's alone in dnd5e.
const HERO = "Héros";

// A page script: a square beside the token, clear of every other token, of walls and of sight blockers, or null.
const BESIDE = (tokenId) => `const g = canvas.scene.grid.size; const t = canvas.scene.tokens.get(${JSON.stringify(tokenId)});
  const at = { x: t._source.x, y: t._source.y };
  const rest = canvas.scene.tokens.contents.filter((o) => o.id !== t.id);
  const centre = (p) => ({ x: p.x + g / 2, y: p.y + g / 2 });
  const taken = (c) => rest.some((o) => Math.abs(o._source.x - c.x) < g && Math.abs(o._source.y - c.y) < g);
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) {
    const c = { x: at.x + dx * g, y: at.y + dy * g };
    if (taken(c)) continue;
    if (["move", "sight"].some((type) => CONFIG.Canvas.polygonBackends[type]
      .testCollision(centre(at), centre(c), { type, mode: "any" }))) continue;
    return c;
  }
  return null;`;
// The engine's Heroic Inspiration cards (flag `heroic.kind`), posted since `t0` (the page's clock).
const GIVEN = (t0) => `return game.messages.contents.filter((m) => (m.timestamp >= ${Number(t0) || 0})
  && m.flags?.["dnd5e-combat"]?.heroic?.kind === "given").length;`;

// covers: the bearer uses Rallying Cry on the arena's player character standing beside it; that character, without Heroic
// Inspiration before, has it after, and the engine posts its card.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const bearer = await h.caster();
  const hero = await ctx.token(HERO).catch(() => null);
  if (!bearer || !hero) { h.expect(false, `the bearer or the ${HERO} token is missing from the arena`); return; }
  const heroActor = h.actorOf(hero);
  const itemId = await h.give(bearer, ITEM);
  await h.pause(800);

  // The character one square beside the bearer (well inside 30 feet; the runner puts it back afterwards).
  const home = await ctx.position(hero);
  ctx.restore(() => ctx.call("move-token", { tokenId: hero.id, x: home.x, y: home.y, elevation: home.elevation ?? 0 })
    .catch(() => {}));
  const beside = await h.script(BESIDE(bearer.id));
  if (!beside) { h.expect(false, "no free square beside the bearer"); return; }
  await ctx.call("move-token", { tokenId: hero.id, x: beside.x, y: beside.y, elevation: 0 });
  await h.pause(1200);

  // Its Heroic Inspiration taken away for the run, and given back as it was afterwards.
  const had = await h.script(`return ${heroActor}?.system.attributes.inspiration === true;`);
  ctx.restore(() => h.script(`await ${heroActor}?.update({ "system.attributes.inspiration": ${had === true} }); return true;`)
    .catch(() => {}));
  await h.script(`await ${heroActor}?.update({ "system.attributes.inspiration": false }); return true;`);
  await h.pause(600);
  const inspired = () => h.script(`return ${heroActor}?.system.attributes.inspiration === true;`);
  const before = await inspired();
  const t0 = await h.script("return Date.now();");

  // The use is a utility with nothing to resolve: it is not waited to settle, what it gives is read on the character.
  const done = await ctx.use({ tokenId: bearer.id, itemId, activityId: RALLY, targetTokenIds: [hero.id] })
    .catch((e) => ({ error: e.message }));
  h.log(`rallying cry used: ${done?.usageMessageId ?? done?.error ?? done?.reason}, inspiration before ${before}`);
  const after = await h.until(inspired, 16);
  h.expect(before === false && after, "check 1: the targeted character, without Heroic Inspiration before, has it after the use");

  let cards = 0;
  await h.until(async () => (cards = Number(await h.script(GIVEN(t0))) || 0) > 0, 10);
  h.log(`heroic inspiration cards since the use: ${cards}`);
  h.expect(cards >= 1, "check 2: the engine posts its card for the Heroic Inspiration given");
});
