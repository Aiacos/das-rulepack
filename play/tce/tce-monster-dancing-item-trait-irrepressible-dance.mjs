// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import(
  "./tce-monster-dancing-item-trait-irrepressible-dance.json", { with: { type: "json" } })).default;
// The dancing item placed from its compendium actor; the trait is its own embedded item
// (Compendium.dnd-tashas-cauldron.tcoe-actors.Actor.tcoeDancingItem0.Item.jb0lrORzTp8wh9SQ), played by the engine on its own.
const CREATURE = "Compendium.dnd-tashas-cauldron.tcoe-actors.Actor.tcoeDancingItem0";
const ITEM = "jb0lrORzTp8wh9SQ";
const FOE = "mmBanditCaptain0";
const DANCE = /energetic|melancholy/i;

// A free square for `mover` whose Chebyshev distance to `center` is between `min` and `max` squares, inside the scene, with no
// other token on it and (for an adjacent square) no wall between them; null when there is none.
const SPOT = (center, mover, min, max) => `const g = canvas.scene.grid.size;
  const me = canvas.scene.tokens.get(${JSON.stringify(center)}); const t = canvas.scene.tokens.get(${JSON.stringify(mover)});
  if (!me || !t) return null;
  const w = Math.max(1, Math.ceil(t.width ?? 1)); const mw = Math.max(1, Math.ceil(me.width ?? 1));
  const from = { x: me._source.x, y: me._source.y };
  const rest = canvas.scene.tokens.contents.filter((o) => o.id !== t.id);
  const mid = (p, n) => ({ x: p.x + n * g / 2, y: p.y + n * g / 2 });
  for (let r = ${Number(min)}; r <= ${Number(max)}; r++) {
    for (let dx = -r - w + 1; dx <= r + mw - 1; dx++) for (let dy = -r - w + 1; dy <= r + mw - 1; dy++) {
      const ring = Math.max(dx < 0 ? -dx - w + 1 : dx - mw + 1, dy < 0 ? -dy - w + 1 : dy - mw + 1);
      if (ring !== r) continue;
      const c = { x: from.x + dx * g, y: from.y + dy * g };
      if (c.x < 0 || c.y < 0 || c.x + w * g > canvas.dimensions.width || c.y + w * g > canvas.dimensions.height) continue;
      if (rest.some((o) => o._source.x < c.x + w * g && c.x < o._source.x + (o.width ?? 1) * g
        && o._source.y < c.y + w * g && c.y < o._source.y + (o.height ?? 1) * g)) continue;
      if (r === 1 && ["move", "sight"].some((type) => CONFIG.Canvas.polygonBackends[type]
        .testCollision(mid(from, mw), mid(c, w), { type, mode: "any" }))) continue;
      return c;
    }
  }
  return null;`;

// covers: a captain stands beside the dancing item. When the captain's turn starts the engine plays the item's speed card on
// it and asks which of the two dances; the second option is picked: only that effect lands and the walking speed moves by 10
// feet its way. With the item Incapacitated, the captain's next turn start brings no card. Without the rule no card comes.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const cast = await h.cast({ creature: CREATURE }, { near: "Lanceur", disposition: -1 });
  const dancer = cast?.creature ?? null;
  const others = dancer ? await h.cast({ captain: FOE }, { near: "Cible", disposition: 1 }) : null;
  const captain = others?.captain ?? null;
  if (!dancer || !captain) { h.expect(false, "the creatures could not be placed"); return; }
  await h.pause(1000);

  // The captain on a free square touching the item (well inside 10 feet).
  const at = await ctx.position(dancer);
  const spot = await h.script(SPOT(dancer.id, captain.id, 1, 1));
  if (!spot) { h.expect(false, "no free square beside the dancing item"); return; }
  await ctx.call("move-token", { tokenId: captain.id, x: spot.x, y: spot.y, elevation: at.elevation ?? 0 });
  await h.pause(800);

  // A combat with the item's turn first, the captain's next.
  if (!(await h.combat(dancer, captain))) return;
  await h.pause(1500);

  const walk = async () => Number(await h.script(`return ${h.actorOf(captain)}?.system?.attributes?.movement?.walk ?? null;`));
  const danceCard = async (mark) => (await ctx.messagesSince(mark)).find((m) => {
    const tick = m?.flags?.["dnd5e-combat"]?.areaTick;
    return tick?.event === "emanation" && String(tick.source ?? "").endsWith(`.Token.${dancer.id}`);
  }) ?? null;

  const before = await walk();
  const since = await h.fresh(captain);
  const mark = await ctx.lastMessageId();
  if (!(await h.nextTurn())) return;
  let card = null;
  await h.until(async () => !!(card = await danceCard(mark)), 20);
  h.log(`speed card at the captain's turn start: ${card ? card.id : "none"} (walk before ${before})`);
  h.expect(!!card, "check 1: when the captain starts its turn beside the item the engine plays the item's card on it");
  if (!card) return;

  // The engine asks which dance: the second option, so that a timed-out window (which takes the first) cannot pass for it.
  const asked = await h.answer(1);
  h.log(`dance question answered: ${asked}`);
  const dances = async () => (await since()).filter((e) => DANCE.test(String(e?.name ?? "")));
  await h.until(async () => (await dances()).length > 0, 16);
  await h.pause(1500);
  const placed = await dances();
  h.log(`dance effects on the captain: ${placed.map((e) => e.name).join(", ") || "none"} (item ${ITEM})`);
  h.expect(asked && placed.length === 1, "check 2: asked which dance, the captain carries exactly one of the two effects");
  if (placed.length !== 1) return;

  const after = await walk();
  const want = /energetic/i.test(String(placed[0].name)) ? 10 : -10;
  h.log(`walking speed: ${before} -> ${after} (expected change ${want})`);
  h.expect(Number.isFinite(before) && after - before === want, `check 3: the chosen dance moves the walking speed by ${want} feet`);

  // The item Incapacitated: on the captain's next turn start nothing is played.
  await h.status(dancer, "incapacitated");
  await h.pause(800);
  const mark2 = await ctx.lastMessageId();
  if (!(await h.nextTurn())) return;
  if (!(await h.nextTurn())) return;
  await h.pause(5000);
  const again = await danceCard(mark2);
  h.log(`card with the item Incapacitated: ${again ? again.id : "none"}`);
  h.expect(!again, "check 4: with the item Incapacitated the captain's turn start brings no card");
});
