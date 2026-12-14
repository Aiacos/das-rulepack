// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./xmm-monster-mimic-trait-adhesive-object-form-only.json", { with: { type: "json" } })).default;
// The mimic placed from its own sheet (the Monster Manual copy as a fallback), its adhesion used on two creatures beside it:
// a Medium one (held) and the same kind of creature made Gargantuan for the run (left out by the rule's size gate).
const MIMIC = ["Compendium.dnd-heroes-borderlands.actors.Actor.mmMimic000000000", "Compendium.dnd-monster-manual.actors.Actor.mmMimic000000000"];
const ITEM = "mmAdhesive000000";
const ADHERE = "FYt2snfprvi5DgcW";
const VICTIM = "mmBanditCaptain0";

export default handWritten(json, async (h) => {
  const { ctx } = h;
  const cast = await h.cast({ Mimic: MIMIC }, { near: "Lanceur", disposition: -1 });
  const mimic = cast?.Mimic;
  if (!mimic) { h.log("the mimic could not be placed"); return; }
  const small = (await h.cast({ Victime: VICTIM }, { near: "Lanceur", disposition: 1 }))?.Victime;
  const big = (await h.cast({ Colosse: VICTIM }, { near: "Lanceur", disposition: 1 }))?.Colosse;
  if (!small || !big) { h.log("the creatures beside the mimic could not be placed"); return; }
  await h.pause(1000);

  // A free square touching the mimic, out of walls, for a token.
  const besideMimic = async (token) => {
    const at = await ctx.position(mimic);
    const spot = await h.script(`const g = canvas.scene.grid.size; const at = { x: ${Number(at.x)}, y: ${Number(at.y)} };
      const me = canvas.scene.tokens.get(${JSON.stringify(mimic.id)}); const mw = me.width ?? 1;
      const rest = canvas.scene.tokens.contents.filter((t) => t.id !== ${JSON.stringify(token.id)});
      const mid = (p, n) => ({ x: p.x + n * g / 2, y: p.y + n * g / 2 });
      for (let dx = -1; dx <= mw; dx++) for (let dy = -1; dy <= mw; dy++) {
        if (dx > -1 && dx < mw && dy > -1 && dy < mw) continue;
        const c = { x: at.x + dx * g, y: at.y + dy * g };
        if (rest.some((o) => o._source.x < c.x + g && c.x < o._source.x + (o.width ?? 1) * g
          && o._source.y < c.y + g && c.y < o._source.y + (o.height ?? 1) * g)) continue;
        if (["move", "sight"].some((type) => CONFIG.Canvas.polygonBackends[type]
          .testCollision(mid(at, mw), mid(c, 1), { type, mode: "any" }))) continue;
        return c;
      }
      return null;`);
    if (!spot) return false;
    await ctx.call("move-token", { tokenId: token.id, x: spot.x, y: spot.y, elevation: at.elevation ?? 0 });
    await h.pause(800);
    return true;
  };
  if (!(await besideMimic(small)) || !(await besideMimic(big))) { h.log("no free square beside the mimic"); return; }

  // The second creature is Gargantuan for the run (its token is unlinked and removed at the end).
  const size = await h.script(`const a = ${h.actorOf(big)}; await a.update({ "system.traits.size": "grg" });
    return a.system.traits.size;`);
  h.log(`second creature's size: ${size}`);
  const has = (token) => h.hasStatus(token, "grappled");
  h.log(`before: ${await has(small)} / ${await has(big)}`);

  // The adhesion used on the Medium creature: the item's own effect holds it (the control: the use does land).
  const first = await ctx.use({ tokenId: mimic.id, itemId: ITEM, activityId: ADHERE, targetTokenIds: [small.id] });
  h.log(`first use: ${JSON.stringify({ used: first?.used, message: !!first?.usageMessageId, reason: first?.reason ?? first?.error })}`);
  const held = await h.until(() => has(small), 16);
  h.expect(held, "check 1: a Medium creature the adhesion is used on has the Grappled condition");

  // The same use on the Gargantuan creature: the size gate leaves it out, nothing is placed.
  const second = await ctx.use({ tokenId: mimic.id, itemId: ITEM, activityId: ADHERE, targetTokenIds: [big.id] });
  h.log(`second use: ${JSON.stringify({ used: second?.used, message: !!second?.usageMessageId, reason: second?.reason ?? second?.error })}`);
  await h.pause(5000);
  const placed = await has(big);
  h.expect(size === "grg" && !!second?.usageMessageId && placed === false,
    "check 2: a Gargantuan creature the adhesion is used on is not Grappled");
});
