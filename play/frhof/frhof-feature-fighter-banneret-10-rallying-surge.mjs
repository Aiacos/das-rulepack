// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./frhof-feature-fighter-banneret-10-rallying-surge.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.dnd-heroes-faerun.options.Item.hofPdkRallyingSu";
const ACTIVITY = "f2S9cHcG1bVxZVeE";
const ALLY = "mmBanditCaptain0";
const FOE = "mmBerserker00000";
const SCIMITAR = { itemId: "w3cX0piuU875Hc2M", activityId: "YOx3cikY6oPu6Ojh" };

// covers: on the fighter's turn the feature is used on an ally; the ally's next weapon blow costs its Reaction, not its action.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const fighter = await h.caster();
  const mates = fighter ? await h.cast({ ally: ALLY }, { near: "Cible", disposition: 1 }) : null;
  const ally = mates?.ally;
  const others = ally ? await h.cast({ foe: FOE }, { near: "Cible lointaine", disposition: -1 }) : null;
  const foe = others?.foe;
  if (!fighter || !ally || !foe) { h.expect(false, "the creatures could not be placed"); return; }
  const itemId = await h.give(fighter, ITEM);
  await h.pause(1000);
  // The foe on a free square beside the ally, with no wall in between: the ally's melee blow reaches it.
  const beside = await h.script(`const g = canvas.scene.grid.size;
    const t = canvas.scene.tokens.get(${JSON.stringify(ally.id)});
    const at = { x: t._source.x, y: t._source.y }; const me = ${JSON.stringify(foe.id)};
    const rest = canvas.scene.tokens.contents.filter((o) => o.id !== me && o.id !== t.id);
    const centre = (p) => ({ x: p.x + g / 2, y: p.y + g / 2 });
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const c = { x: at.x + dx * g, y: at.y + dy * g };
      if (c.x < 0 || c.y < 0) continue;
      if (rest.some((o) => o._source.x < c.x + g && c.x < o._source.x + (o.width ?? 1) * g
        && o._source.y < c.y + g && c.y < o._source.y + (o.height ?? 1) * g)) continue;
      if (["move", "sight"].some((type) => CONFIG.Canvas.polygonBackends[type]
        .testCollision(centre(at), centre(c), { type, mode: "any" }))) continue;
      return c;
    }
    return null;`);
  if (!beside) { h.expect(false, "no free square beside the ally"); return; }
  await ctx.call("move-token", { tokenId: foe.id, x: beside.x, y: beside.y, elevation: 0 });
  await h.pause(1000);
  await h.setHp(foe, 200);

  // A combat with the fighter first: everything below happens on the fighter's turn, outside the ally's own.
  if (!(await h.combat(fighter, ally))) return;
  await h.pause(800);
  const budget = () => ctx.engine("budget", { tokenId: ally.id });
  const b00 = await budget();
  h.log(`the ally's budget before the feature: ${JSON.stringify(b00)?.slice(0, 400)}`);

  // The feature used on the ally (a utility use: nothing to settle; its area, sized by a scale the lent item lacks, is not laid).
  await ctx.use({ tokenId: fighter.id, itemId, activityId: ACTIVITY, targetTokenIds: [ally.id], consume: false,
    usageConfig: { create: { measuredTemplate: false } } });
  await h.until(async () => !!(await budget())?.commanded, 12);
  const b0 = await budget();
  h.log(`the ally's budget once rallied: ${JSON.stringify(b0)?.slice(0, 400)}`);
  h.expect(!b00?.commanded && !!b0?.commanded, "check 1: rallied, the ally holds the order to strike with its Reaction this turn");

  // The ally strikes the foe beside it, on the fighter's turn.
  const strike = await ctx.use({ tokenId: ally.id, ...SCIMITAR, targetTokenIds: [foe.id], consume: false });
  if (strike?.usageMessageId) await ctx.settle(strike.usageMessageId).catch(() => null);
  await h.pause(2500);
  const b1 = await budget();
  h.log(`the ally's budget after its blow: ${JSON.stringify(b1)?.slice(0, 400)}`);
  h.expect(((b0?.reaction ?? 1) > (b1?.reaction ?? 1) || (b1?.reactionUsed === true && !b0?.reactionUsed))
    && b1?.action === b0?.action, "check 2: the ally's blow is paid with its Reaction, its action left whole");
  h.expect(!!b1 && !b1.commanded, "check 3: the order is spent by that one blow");
});
