// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./tce-feature-druid-spores-6-fungal-infestation.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.dnd-tashas-cauldron.tcoe-character-options.Item.tcoespoFungalInf";
const SUMMON = "sf4hqYiQAVeIFtdr";
// A construct (not a beast nor a humanoid) and two humanoids, all Medium.
const CONSTRUCT = "mmAnimatedArmor0";
const HUMANOID = "mmBanditCaptain0";
const OFFER = /Fungal Infestation/i;
// A free square beside a token, with no wall in between, other than the squares already taken.
const BESIDE = (id, me, taken) => `const g = canvas.scene.grid.size; const t = canvas.scene.tokens.get(${JSON.stringify(id)});
  const at = { x: t._source.x, y: t._source.y }; const taken = ${JSON.stringify(taken)};
  const rest = canvas.scene.tokens.contents.filter((o) => o.id !== ${JSON.stringify(me)} && o.id !== t.id);
  const centre = (p) => ({ x: p.x + g / 2, y: p.y + g / 2 });
  for (const [dx, dy] of [[0, 1], [0, -1], [-1, 0], [1, 0], [-1, 1], [-1, -1], [1, 1], [1, -1]]) {
    const c = { x: at.x + dx * g, y: at.y + dy * g };
    if (taken.some((o) => o.x === c.x && o.y === c.y)) continue;
    if (rest.some((o) => o._source.x < c.x + g && c.x < o._source.x + (o.width ?? 1) * g
      && o._source.y < c.y + g && c.y < o._source.y + (o.height ?? 1) * g)) continue;
    if (["move", "sight"].some((type) => CONFIG.Canvas.polygonBackends[type]
      .testCollision(centre(at), centre(c), { type, mode: "any" }))) continue;
    return c;
  }
  return null;`;
// Squares between two tokens (the larger of the two axis gaps), from their positions.
const GAP = (a, b) => `const g = canvas.scene.grid.size; const s = canvas.scene.tokens.get(${JSON.stringify(a)});
  const t = canvas.scene.tokens.get(${JSON.stringify(b)}); if (!s || !t) return null;
  return Math.max(Math.abs(s._source.x - t._source.x), Math.abs(s._source.y - t._source.y)) / g;`;
// Every token of the scene (position), the scene rectangle and the grid size.
const SNAPSHOT = `const s = canvas.scene; const r = s.dimensions.sceneRect;
  return { grid: s.grid.size, rect: { x: r.x, y: r.y, width: r.width, height: r.height },
    tokens: s.tokens.contents.map((t) => ({ id: t.id, x: t._source.x, y: t._source.y })) };`;

// covers: a construct dropping beside the druid and a humanoid dropping four squares away bring no reaction offer; a
// humanoid dropping beside the druid brings it; the zombie raised in a combat takes its turn right after the druid.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const druid = await h.caster();
  const far = await h.target(HUMANOID);
  const near = druid && far ? await h.cast({ armor: CONSTRUCT, bandit: HUMANOID }, { near: "Lanceur", disposition: -1 }) : null;
  const { armor, bandit } = near ?? {};
  if (!druid || !far || !armor || !bandit) { h.expect(false, "the creatures could not be placed"); return; }
  const itemId = await h.give(druid, ITEM);
  await h.pause(1000);

  // The construct and the near humanoid on two free squares beside the druid.
  const armorAt = await h.script(BESIDE(druid.id, armor.id, []));
  if (!armorAt) { h.expect(false, "no free square beside the druid"); return; }
  await ctx.call("move-token", { tokenId: armor.id, x: armorAt.x, y: armorAt.y, elevation: 0 });
  await h.pause(800);
  const banditAt = await h.script(BESIDE(druid.id, bandit.id, [armorAt]));
  if (!banditAt) { h.expect(false, "no second free square beside the druid"); return; }
  await ctx.call("move-token", { tokenId: bandit.id, x: banditAt.x, y: banditAt.y, elevation: 0 });
  await h.pause(1000);
  const gaps = { armor: await h.script(GAP(druid.id, armor.id)), bandit: await h.script(GAP(druid.id, bandit.id)),
    far: await h.script(GAP(druid.id, far.id)) };
  h.log(`squares from the druid: ${JSON.stringify(gaps)}`);
  if (!(gaps.armor === 1 && gaps.bandit === 1 && gaps.far >= 3)) { h.expect(false, "the creatures are not where the play needs them"); return; }

  // A combat with fixed initiatives: the druid at 20, the far humanoid at 10.
  if (!(await h.combat(druid, far))) return;
  await h.pause(800);

  // Everyone is asked for their reaction during the run, then the setting is put back.
  const asked = await ctx.engine("setting", { key: "reactionPrompts", value: "ask" });
  ctx.restore(() => ctx.engine("setting", { key: "reactionPrompts", value: asked?.before ?? "level" }).catch(() => {}));

  // Windows opened within `ms`: whether the feature was offered; every window is answered with no reaction (taking it
  // would wait for a placement click).
  const watch = async (ms) => {
    let offered = false;
    for (const stop = Date.now() + ms; Date.now() < stop;) {
      const r = await ctx.call("list-dialogs", { dialogsOnly: true, waitMs: 800 }).catch(() => null);
      const open = (r?.windows ?? [])[0] ?? null;
      if (!open) continue;
      if ((open.buttons ?? []).some((b) => OFFER.test(b.label ?? ""))) offered = true;
      await ctx.call("answer-dialog", { id: open.id, button: "none" }).catch(() => {});
      if (offered) break;
    }
    return offered;
  };
  await watch(2000);

  await h.hpThroughActor(armor, 0);
  const forConstruct = await watch(8000);
  h.log(`offered when the construct dropped beside the druid: ${forConstruct}`);
  h.expect(!forConstruct, "check 1: a construct dropping beside the druid offers nothing");

  await h.hpThroughActor(far, 0);
  const forFar = await watch(8000);
  h.log(`offered when the humanoid dropped ${gaps.far} squares away: ${forFar}`);
  h.expect(!forFar, "check 2: a humanoid dropping farther than 10 feet offers nothing");

  await h.hpThroughActor(bandit, 0);
  const forNear = await watch(20000);
  h.log(`offered when the humanoid dropped beside the druid: ${forNear}`);
  h.expect(forNear, "check 3: a humanoid dropping beside the druid offers the reaction");

  // The zombie raised on a free square near the druid, through the engine's placement (nothing consumed).
  const summoned = [];
  const live = async () => (await ctx.call("list-scene-objects", { type: "Token" })).objects.Token.map((t) => t.id);
  const actorsBefore = await h.script("return game.actors.map((a) => a.id);");
  ctx.restore(async () => {
    const now = await live();
    for (const id of summoned) {
      if (now.includes(id)) await ctx.call("delete-scene-object", { type: "Token", objectId: id }).catch(() => {});
    }
    await h.script(`const before = new Set(${JSON.stringify(actorsBefore)});
      for (const a of game.actors.filter((x) => !before.has(x.id) && !x.getActiveTokens().length)) await a.delete();
      return true;`);
  });
  const snap = await h.script(SNAPSHOT);
  const p = await ctx.position(druid);
  const grid = snap.grid;
  const free = (dx, dy) => {
    const x = p.x + dx * grid;
    const y = p.y + dy * grid;
    return x >= snap.rect.x && x + grid <= snap.rect.x + snap.rect.width
      && y >= snap.rect.y && y + grid <= snap.rect.y + snap.rect.height
      && !snap.tokens.some((t) => Math.abs(t.x - x) < grid && Math.abs(t.y - y) < grid);
  };
  const spot = [[0, 2], [0, -2], [-1, 2], [-1, -2], [1, 2], [1, -2], [0, 3], [0, -3], [-2, 0], [-2, 2], [-2, -2]]
    .filter(([dx, dy]) => free(dx, dy)).map(([dx, dy]) => ({ x: p.x + dx * grid, y: p.y + dy * grid }))[0];
  if (!spot) { h.expect(false, "no free square near the druid for the zombie"); return; }
  const zombie = (await ctx.engine("summonAt", { tokenId: druid.id, itemId, activityId: SUMMON, x: spot.x, y: spot.y }))?.tokens?.[0];
  if (!zombie) { h.expect(false, "the zombie could not be raised"); return; }
  summoned.push(zombie.id);
  await h.pause(2500);
  const turns = await h.script("return (game.combat?.turns ?? []).map((c) => c.tokenId);");
  h.log(`turn order: druid at ${turns.indexOf(druid.id)}, zombie at ${turns.indexOf(zombie.id)}, far humanoid at ${turns.indexOf(far.id)}`);
  h.expect(turns.includes(zombie.id) && turns.indexOf(zombie.id) === turns.indexOf(druid.id) + 1,
    "check 4: in the running combat the zombie takes its turn right after the druid");
});
