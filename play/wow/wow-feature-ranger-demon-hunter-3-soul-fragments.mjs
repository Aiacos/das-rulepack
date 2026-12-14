// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./wow-feature-ranger-demon-hunter-3-soul-fragments.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.dnd-world-warcraft.classes.Item.wowrngSoulFragme";
const REGAIN = "DQB8FITq9o0UjzBh";
const HUMANOID = "mmBanditCaptain0";
const ALLY = "mmBandit00000000";
// Squares between two tokens (the larger of the two axis gaps), from their positions.
const GAP = (a, b) => `const g = canvas.scene.grid.size; const s = canvas.scene.tokens.get(${JSON.stringify(a)});
  const t = canvas.scene.tokens.get(${JSON.stringify(b)}); if (!s || !t) return null;
  return Math.max(Math.abs(s._source.x - t._source.x), Math.abs(s._source.y - t._source.y)) / g;`;

// covers: the lent item keeps only its Long Rest recovery; a foe dropping 150 ft off and an ally dropping close bring no
// offer; a foe dropping 20 ft off opens the window with the regain, and taking it gives one spent fragment back.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const hunter = await h.caster();
  const near = hunter ? await h.target(HUMANOID) : null;
  const far = near ? (await h.cast({ far: HUMANOID }, { near: "Cible lointaine", disposition: -1 }))?.far : null;
  const ally = far ? (await h.cast({ ally: ALLY }, { near: "Lanceur", disposition: 1 }))?.ally : null;
  if (!hunter || !near || !far || !ally) { h.expect(false, "the creatures could not be placed"); return; }
  const actor = h.actorOf(hunter);
  const itemId = await h.give(hunter, ITEM);
  await h.pause(1000);
  const itemRef = `${actor}.items.get(${JSON.stringify(itemId)})`;
  const periods = () => h.script(`return (${itemRef}?.system.uses.recovery ?? []).map((r) => r.period);`);

  // Check 1: the data fix leaves the Long Rest recovery alone, without the one on Initiative.
  let seen = null;
  await h.until(async () => { seen = await periods(); return Array.isArray(seen) && !seen.includes("initiative"); }, 16);
  h.log(`recovery periods of the lent item: ${JSON.stringify(seen)}`);
  h.expect(Array.isArray(seen) && seen.includes("lr") && !seen.includes("initiative"),
    "check 1: the lent item recovers its fragments on a Long Rest only, not on Initiative");

  const names = await h.script(`const i = ${itemRef}; return i ? [i.name, i.system.activities.get(${JSON.stringify(REGAIN)})?.name]
    .filter(Boolean) : [];`);
  const uses = () => h.script(`const i = ${itemRef}; return i ? { spent: Number(i.system.uses.spent) || 0, max: i.system.uses.max } : null;`);
  const gaps = { near: await h.script(GAP(hunter.id, near.id)), far: await h.script(GAP(hunter.id, far.id)),
    ally: await h.script(GAP(hunter.id, ally.id)) };
  h.log(`labels ${JSON.stringify(names)}, squares from the hunter: ${JSON.stringify(gaps)}`);
  if (!names.length || !(gaps.near >= 1 && gaps.near <= 5 && gaps.far >= 8 && gaps.ally >= 1 && gaps.ally <= 5)) {
    h.expect(false, "the creatures are not where the play needs them"); return;
  }

  // A combat with the hunter first, so that its Reaction is counted.
  if (!(await h.combat(hunter, near))) return;
  await h.pause(800);
  // Three fragments, one of them spent (set after the Initiative, whatever it did to the uses).
  await h.script(`await ${itemRef}?.update({ "system.uses.max": "3", "system.uses.spent": 1 }); return true;`);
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
        const b = (d.buttons ?? []).find((x) => names.some((n) => String(x.label ?? "").includes(n)));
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
  h.expect(!forFar, "check 2: a foe dropping far beyond 30 feet brings no offer");

  await h.hpThroughActor(ally, 0);
  const forAlly = await watch(8000, false);
  h.log(`window when the ally dropped: ${JSON.stringify(forAlly)}`);
  h.expect(!forAlly, "check 3: an ally dropping close to the hunter brings no offer");

  const before = await uses();
  await h.hpThroughActor(near, 0);
  const forNear = await watch(20000, true);
  h.log(`window when the near foe dropped: ${JSON.stringify(forNear)}`);
  h.expect(!!forNear, "check 4: a foe dropping within 30 feet opens the window with the regain");

  const back = await h.until(async () => (await uses())?.spent === (Number(before?.spent) || 0) - 1, 20);
  h.log(`item uses ${JSON.stringify(before)} -> ${JSON.stringify(await uses())}`);
  h.expect(!!forNear && before?.spent === 1 && back, "check 5: taking it gives one spent fragment back");
});
