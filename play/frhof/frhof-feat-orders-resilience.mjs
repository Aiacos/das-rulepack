// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./frhof-feat-orders-resilience.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.dnd-heroes-faerun.options.Item.hofOrdersResilie";
const ALLY = "mmBerserker00000";
const FOE = "mmBanditCaptain0";
const STR_SAVE = "system.abilities.str.save.roll.mode";

// covers: an ally put next to the bearer gets the Strength-save aura copy, the bearer gets none; the copy leaves once the bearer is
// Incapacitated; in combat, the Prone bearer stands up for 5 feet of movement.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const bearer = await h.caster();
  const cast = bearer ? await h.cast({ ally: ALLY }, { near: "Lanceur", disposition: 1 }) : null;
  const ally = cast?.ally;
  if (!bearer || !ally) { h.expect(false, "the creatures could not be placed"); return; }

  // The ally moved to a free square orthogonally next to the bearer (5 feet whatever the diagonal rule of the scene).
  const spot = await h.script(`const scene = canvas.scene; const g = scene.grid.size;
    const b = scene.tokens.get(${JSON.stringify(bearer.id)}); const a = scene.tokens.get(${JSON.stringify(ally.id)});
    if (!b || !a) return null;
    const rect = scene.dimensions.sceneRect;
    const busy = (x, y) => scene.tokens.some((t) => (t.id !== a.id) && (x < t.x + t.width * g) && (x + g > t.x) && (y < t.y + t.height * g) && (y + g > t.y));
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const x = b.x + dx * g, y = b.y + dy * g;
      if ((x < rect.x) || (y < rect.y) || (x + g > rect.x + rect.width) || (y + g > rect.y + rect.height) || busy(x, y)) continue;
      await a.update({ x, y }, { animate: false });
      return { x, y };
    }
    return null;`);
  if (!spot) { h.expect(false, "no free square next to the bearer"); return; }
  await h.pause(800);

  const itemId = await h.give(bearer, ITEM);
  // The aura copies of this item on a token: each with the keys its changes touch.
  const copies = (token) => h.script(`const actor = ${h.actorOf(token)};
    return (actor?.effects ?? []).filter((e) => e.getFlag("dnd5e-combat", "aura") && String(e.origin ?? "").includes(${JSON.stringify(`Item.${itemId}`)}))
      .map((e) => ({ disabled: e.disabled, keys: (e.system?.changes ?? e.changes ?? []).map((c) => c.key) }));`);
  const strCopy = async (token) => ((await copies(token)) ?? []).some((c) => !c.disabled && c.keys.includes(STR_SAVE));

  const on = await h.until(() => strCopy(ally), 16);
  h.log(`ally at ${JSON.stringify(spot)}, copies on the ally: ${JSON.stringify(await copies(ally))}`);
  h.expect(on, "check 1: the adjacent ally carries the aura copy giving Advantage on Strength saves");
  const own = (await copies(bearer)) ?? [];
  h.expect(own.length === 0, "check 2: the bearer gets no copy of its own aura");

  await h.status(bearer, "incapacitated");
  const off = await h.until(async () => !(await strCopy(ally)), 16);
  h.expect(on && off, "check 3: the ally's copy leaves once the bearer is Incapacitated");
  await ctx.call("set-status", { tokenId: bearer.id, statusId: "incapacitated", active: false });
  await h.pause(800);

  // In combat, on the bearer's turn: Prone, then standing up through the engine's own stand-up (the token menu's).
  const foe = await h.target(FOE);
  if (!foe) { h.expect(false, "check 4: the foe could not be placed"); return; }
  if (!(await h.combat(bearer, foe))) return;   // the helper counts the failed check and withholds the stamp
  if (!(await h.casterTurn(bearer))) { h.expect(false, "check 4: the bearer's turn never came"); return; }
  await h.status(bearer, "prone");
  await h.pause(1000);
  const before = await ctx.engine("movement", { tokenId: bearer.id });
  const stood = await ctx.engine("stand", { tokenId: bearer.id });
  await h.pause(800);
  const after = await ctx.engine("movement", { tokenId: bearer.id });
  const speed = Number(before?.combat?.speed);
  const cost = Number(before?.cap) - Number(after?.cap);
  h.log(`stand: ${JSON.stringify(stood)}, speed ${speed}, cap ${before?.cap} -> ${after?.cap}`);
  h.expect(!!stood?.stood && (cost === 5) && (speed / 2 !== 5),
    "check 4: the Prone bearer stands up for 5 feet of movement, not half its Speed");
});
