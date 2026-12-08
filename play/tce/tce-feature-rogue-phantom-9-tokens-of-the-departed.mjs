// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./tce-feature-rogue-phantom-9-tokens-of-the-departed.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.dnd-tashas-cauldron.tcoe-character-options.Item.tcoephaTokensOfT";
const HUMANOID = "mmBanditCaptain0";
// Squares between two tokens (the larger of the two axis gaps), from their positions.
const GAP = (a, b) => `const g = canvas.scene.grid.size; const s = canvas.scene.tokens.get(${JSON.stringify(a)});
  const t = canvas.scene.tokens.get(${JSON.stringify(b)}); if (!s || !t) return null;
  return Math.max(Math.abs(s._source.x - t._source.x), Math.abs(s._source.y - t._source.y)) / g;`;

// covers: a foe dropping to 0 HP far beyond 30 feet opens no offer; a foe dropping close to the phantom opens the reaction
// window with the feature, and taking it counts one trinket on the item's uses.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const phantom = await h.caster();
  const far = phantom ? (await h.cast({ far: HUMANOID }, { near: "Cible lointaine", disposition: -1 }))?.far : null;
  const near = far ? (await h.cast({ near: HUMANOID }, { near: "Lanceur", disposition: -1 }))?.near : null;
  if (!phantom || !far || !near) { h.expect(false, "the creatures could not be placed"); return; }
  const actor = h.actorOf(phantom);
  const itemId = await h.give(phantom, ITEM);
  await h.pause(1000);
  const itemRef = `${actor}.items.get(${JSON.stringify(itemId)})`;
  await h.script(`await ${itemRef}?.update({ "system.uses.spent": 0 }); return true;`);
  const name = await h.script(`return ${itemRef}?.name ?? null;`);
  const uses = () => h.script(`const i = ${itemRef}; return i ? { spent: i.system.uses.spent, max: i.system.uses.max } : null;`);
  const gaps = { near: await h.script(GAP(phantom.id, near.id)), far: await h.script(GAP(phantom.id, far.id)) };
  h.log(`item ${name}, uses ${JSON.stringify(await uses())}, squares from the phantom: ${JSON.stringify(gaps)}`);
  if (!name || !(gaps.near >= 1 && gaps.near <= 5 && gaps.far >= 8)) {
    h.expect(false, "the creatures are not where the play needs them"); return;
  }

  // A combat with the phantom first, so that its Reaction is counted.
  if (!(await h.combat(phantom, near))) return;
  await h.pause(800);

  // Everyone is asked for their reaction during the run, then the setting is put back.
  const asked = await ctx.engine("setting", { key: "reactionPrompts", value: "ask" });
  ctx.restore(() => ctx.engine("setting", { key: "reactionPrompts", value: asked?.before ?? "level" }).catch(() => {}));

  // Windows opened within `ms`: whether the feature was offered. `take`: its button is pressed; every other window, and the
  // offer when not taken, is answered with no reaction.
  const watch = async (ms, take) => {
    let offered = null;
    for (const stop = Date.now() + ms; !offered && Date.now() < stop;) {
      const r = await ctx.call("list-dialogs", { dialogsOnly: true, waitMs: 800 }).catch(() => null);
      for (const d of r?.windows ?? []) {
        const b = (d.buttons ?? []).find((x) => String(x.label ?? "").includes(name));
        if (b) offered = (d.buttons ?? []).map((x) => x.label);
        const press = b && take ? (b.action ?? b.label) : "none";
        await ctx.call("answer-dialog", { id: d.id, button: press }).catch(() => {});
      }
    }
    return offered;
  };
  await watch(2000, false);

  await h.hpThroughActor(far, 0);
  const forFar = await watch(8000, false);
  h.log(`window when the far foe dropped: ${JSON.stringify(forFar)}`);
  h.expect(!forFar, "check 1: a foe dropping far beyond 30 feet brings no offer");

  const before = await uses();
  await h.hpThroughActor(near, 0);
  const forNear = await watch(20000, true);
  h.log(`window when the near foe dropped: ${JSON.stringify(forNear)}`);
  h.expect(!!forNear, "check 2: a foe dropping close to the phantom opens the window with the feature");

  const counted = await h.until(async () => (await uses())?.spent === (Number(before?.spent) || 0) + 1, 20);
  h.log(`item uses ${JSON.stringify(before)} -> ${JSON.stringify(await uses())}`);
  h.expect(!!forNear && counted, "check 3: taking it counts one trinket on the item's uses");
});
