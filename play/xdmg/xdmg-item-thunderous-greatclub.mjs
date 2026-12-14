// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./xdmg-item-thunderous-greatclub.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.dnd-dungeon-masters-guide.equipment.Item.dmgThunderousGre";
// The item's own Constitution save activity of the Earthquake property (no effect of its own).
const CON_SAVE = "yLcHX3mcjhGVnbPj";
const MEDIUM = "mmBanditCaptain0";

// covers: a concentrating creature that passes the Earthquake Constitution save keeps its concentration; one that fails it
// loses it.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const bearer = await h.caster();
  if (!bearer) { h.expect(false, "the caster could not be placed"); return; }
  const actor = h.actorOf(bearer);
  const itemId = await h.give(bearer, ITEM);
  await h.pause(800);
  // The weapon held and attuned, as its properties ask.
  await h.script(`await ${actor}.items.get(${JSON.stringify(itemId)})?.update({ "system.equipped": true, "system.attuned": true });
    return true;`);
  const target = await h.target(MEDIUM);
  if (!target) return;
  await h.pause(1000);

  // The target moved beside the bearer, on a free square with no wall in between (either side).
  const at = await ctx.position(bearer);
  const spot = await h.script(`const g = canvas.scene.grid.size; const at = { x: ${Number(at.x)}, y: ${Number(at.y)} };
    const me = canvas.scene.tokens.get(${JSON.stringify(target.id)});
    const w = me.width ?? 1; const ht = me.height ?? 1;
    const rest = canvas.scene.tokens.contents.filter((t) => t.id !== me.id);
    const centre = (p) => ({ x: p.x + g / 2, y: p.y + g / 2 });
    const steps = [[1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 0], [-1, 1], [-1, -1]];
    for (const [dx, dy] of steps) {
      const c = { x: at.x + dx * g, y: at.y + dy * g };
      if (c.x < 0 || c.y < 0 || c.x + w * g > canvas.scene.dimensions.width || c.y + ht * g > canvas.scene.dimensions.height) continue;
      if (rest.some((o) => o._source.x < c.x + w * g && c.x < o._source.x + (o.width ?? 1) * g
        && o._source.y < c.y + ht * g && c.y < o._source.y + (o.height ?? 1) * g)) continue;
      if (["move", "sight"].some((type) => CONFIG.Canvas.polygonBackends[type]
        .testCollision(centre(at), centre(c), { type, mode: "any" }))) continue;
      return c;
    }
    return null;`);
  if (!spot) { h.expect(false, "no free square beside the bearer"); return; }
  await ctx.call("move-token", { tokenId: target.id, x: spot.x, y: spot.y, elevation: at.elevation ?? 0 });
  await h.pause(800);

  // The target made to concentrate on one of its own activities (dnd5e's concentration effect), dropped again at the end.
  const foe = h.actorOf(target);
  const concentrating = async () => Number(await h.script(`return ${foe}?.concentration?.effects?.size ?? 0;`)) || 0;
  ctx.restore(() => h.script(`const a = ${foe};
    for (const e of [...(a?.concentration?.effects ?? [])]) await a.endConcentration(e); return true;`).catch(() => {}));
  // dnd5e 6 refuses `beginConcentrating` on an activity that asks for no concentration: the effect is placed as dnd5e builds it
  // (the "concentrating" status), which is what `actor.concentration` and the engine read.
  const begun = await h.script(`const a = ${foe};
    const [e] = await a.createEmbeddedDocuments("ActiveEffect", [{ name: "Concentrating (scenario)", img: "systems/dnd5e/icons/svg/statuses/concentrating.svg",
      statuses: ["concentrating"], origin: a.uuid }]);
    return e?.id ?? null;`);
  ctx.restore(() => h.script(`const a = ${foe}; const ids = a.effects.filter((e) => e.name === "Concentrating (scenario)").map((e) => e.id);
    if (ids.length) await a.deleteEmbeddedDocuments("ActiveEffect", ids); return true;`).catch(() => {}));
  await h.pause(800);
  const before = await concentrating();
  h.log(`concentration effect ${begun}, concentrating ${before}`);
  h.expect(!!begun && before >= 1, "check 1: the target holds concentration before the save");
  if (!begun || before < 1) return;

  // One forced save: the d20 rigged (two dice, for a roll with Advantage or Disadvantage), retried a few times at most.
  const save = async (face, want) => {
    for (let i = 0; i < 5; i++) {
      await h.setHp(target, 100);
      await ctx.engine("rigD20", { face, count: 2 });
      const done = await h.use({ caster: bearer, itemId, activityId: CON_SAVE, targets: [target], consume: false });
      await h.pause(1500);
      if (done.outcome(target) === want) return true;
    }
    return false;
  };

  const passed = await save(20, "savedSave");
  const kept = passed ? await concentrating() : -1;
  h.log(`passed save: ${passed}, concentrating after ${kept}`);
  h.expect(passed && kept >= 1, "check 2: a passed Constitution save leaves the concentration in place");

  const failed = await save(1, "failedSave");
  const broken = failed && (await h.until(async () => (await concentrating()) === 0, 16));
  h.log(`failed save: ${failed}, concentration ended ${broken}`);
  h.expect(broken, "check 3: a failed Constitution save ends the target's concentration");
});
