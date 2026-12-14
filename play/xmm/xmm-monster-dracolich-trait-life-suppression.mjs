// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./xmm-monster-dracolich-trait-life-suppression.json", { with: { type: "json" } })).default;
// The monster placed from its compendium actor; the feature is its own embedded item
// (Compendium.dnd-monster-manual.actors.Actor.mmDracolich00000.Item.9QFfXoIfnqAlzAZg), played by the engine on its own.
const ACTOR_UUID = "Compendium.dnd-monster-manual.actors.Actor.mmDracolich00000";
const CREATURE = "mmDracolich00000";
const ITEM = "9QFfXoIfnqAlzAZg";
const OTHER = "mmBanditCaptain0";

// Healing as a spell or a potion gives it: through the game system's own damage application, which the engine watches.
const heal = (h, token, value) => h.script(`const a = ${h.actorOf(token)};
  await a.applyDamage([{ value: ${Number(value)}, type: "healing" }]); return true;`);

// covers: a captain standing beside the dracolich gets the aura's mark and regains no hit points from a heal; a captain far
// beyond 60 feet gets no mark and heals normally. Without the rule no mark is placed and both captains heal.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const cast = await h.cast({ creature: [ACTOR_UUID, CREATURE] }, { near: "Lanceur", disposition: -1 });
  const creature = cast?.creature;
  const nears = creature ? await h.cast({ near: OTHER }, { near: "Cible", disposition: 1 }) : null;
  const fars = creature ? await h.cast({ far: OTHER }, { near: "Cible lointaine", disposition: 1 }) : null;
  const near = nears?.near;
  const far = fars?.far;
  if (!creature || !near || !far) { h.expect(false, "the creatures could not be placed"); return; }
  await h.pause(1000);

  // The near captain on a free square touching the dracolich (whatever its size), inside the scene, with no wall in between.
  const at = await ctx.position(creature);
  const spot = await h.script(`const g = canvas.scene.grid.size;
    const me = canvas.scene.tokens.get(${JSON.stringify(creature.id)});
    const from = { x: ${Number(at.x)}, y: ${Number(at.y)} }; const mw = me.width ?? 1;
    const t = canvas.scene.tokens.get(${JSON.stringify(near.id)}); const w = t.width ?? 1;
    const rest = canvas.scene.tokens.contents.filter((o) => o.id !== t.id);
    const mid = (p, n) => ({ x: p.x + n * g / 2, y: p.y + n * g / 2 });
    for (let dx = -w; dx <= mw; dx++) for (let dy = -w; dy <= mw; dy++) {
      if (dx > -w && dx < mw && dy > -w && dy < mw) continue;
      const c = { x: from.x + dx * g, y: from.y + dy * g };
      if (c.x < 0 || c.y < 0 || c.x + w * g > canvas.dimensions.width || c.y + w * g > canvas.dimensions.height) continue;
      if (rest.some((o) => o._source.x < c.x + w * g && c.x < o._source.x + (o.width ?? 1) * g
        && o._source.y < c.y + w * g && c.y < o._source.y + (o.height ?? 1) * g)) continue;
      if (["move", "sight"].some((type) => CONFIG.Canvas.polygonBackends[type]
        .testCollision(mid(from, mw), mid(c, w), { type, mode: "any" }))) continue;
      return c;
    }
    return null;`);
  if (!spot) { h.expect(false, "no free square beside the dracolich"); return; }
  await ctx.call("move-token", { tokenId: near.id, x: spot.x, y: spot.y, elevation: at.elevation ?? 0 });
  await h.pause(1500);

  // Distance in feet between the token centres, and the aura's marks (engine aura copies whose origin is the feature).
  const feetTo = (token) => h.script(`const a = canvas.scene.tokens.get(${JSON.stringify(creature.id)})?.object?.center;
    const b = canvas.scene.tokens.get(${JSON.stringify(token.id)})?.object?.center;
    return (a && b) ? canvas.grid.measurePath([a, b]).distance : null;`);
  const marks = (token) => h.script(`return (${h.actorOf(token)}?.effects ?? []).filter((e) => !e.disabled
    && e.getFlag("dnd5e-combat", "aura") && String(e.origin ?? "").includes("Item.${ITEM}")).length;`);
  await h.until(async () => (await marks(near)) > 0, 20);
  const dNear = await feetTo(near);
  const dFar = await feetTo(far);
  const mNear = await marks(near);
  const mFar = await marks(far);
  h.log(`near captain ${dNear} ft, marks ${mNear}; far captain ${dFar} ft, marks ${mFar}`);
  h.expect(Number(dNear) <= 60 && mNear === 1, "check 1: the captain beside the dracolich carries the aura's mark");
  h.expect(Number(dFar) > 60 && mFar === 0, "check 2: the captain beyond 60 feet carries no mark");

  // Both captains at 20 hit points (under their maximum), both healed by 10 the same way.
  await h.setHp(near, 20);
  await h.setHp(far, 20);
  await h.pause(800);
  await heal(h, near, 10);
  await heal(h, far, 10);
  await h.pause(1500);
  const got = { near: await h.hp(near), far: await h.hp(far) };
  h.log(`healed 10 from 20: near ${got.near}, far ${got.far}`);
  h.expect(got.near === 20, "check 3: the captain inside the aura regains no hit points");
  h.expect(got.far === 30, "check 4: the captain outside the aura regains them");
});
