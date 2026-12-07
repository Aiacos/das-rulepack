// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./xge-feature-fighter-cavalier-10-hold-the-line.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.world.ddb-base-world-ddb-classes.Item.BCA59cPRuyVPl5Zp";
const STRIKE = "Compendium.dnd-players-handbook.classes.Item.phbmnkUnarmedStr";
const EFFECT = "wOpw7Ou9kmdK2sTn";

// covers: a creature walking out of the cavalier's reach is hit by the reaction attack and carries the item's Held effect.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const cavalier = await h.caster();
  // An easy creature to hit, beside the cavalier.
  const foe = await h.target("mmZombie00000000", "Lanceur");
  if (!cavalier || !foe) { h.expect(false, "the creatures could not be placed"); return; }
  const itemId = await h.give(cavalier, ITEM);
  await h.give(cavalier, STRIKE);
  await h.pause(1000);
  const grid = await ctx.gridSize();
  const at = await ctx.position(cavalier);
  // The foe stands east of the cavalier and will walk further east (squares the arena keeps free).
  const home = { x: at.x + grid, y: at.y, elevation: at.elevation ?? 0 };
  await ctx.call("move-token", { tokenId: foe.id, x: home.x, y: home.y, elevation: home.elevation });
  await h.pause(800);
  const placed = await h.fresh(foe);
  await ctx.startCombat([foe, cavalier]);
  await h.pause(800);
  // The foe moves on its own turn: whoever the combat starts with, it is brought to the foe's.
  const turnOf = () => h.script("return game.combat?.combatant?.tokenId ?? null;");
  for (let k = 0; k < 2 && (await turnOf()) !== foe.id; k++) await h.nextTurn();

  // Everyone is asked for their reaction during the run, then the setting is put back.
  const asked = await ctx.engine("setting", { key: "reactionPrompts", value: "ask" });
  ctx.restore(() => ctx.engine("setting", { key: "reactionPrompts", value: asked?.before ?? "level" }).catch(() => {}));
  // A free square three to five squares east of the cavalier, read from the scene.
  const others = await h.script(`return canvas.scene.tokens.contents.map((t) => ({ id: t.id, name: t.name, x: t._source.x,
    y: t._source.y }));`);
  const free = (dx) => !others.some((t) => t.id !== foe.id && Math.abs(t.x - (at.x + dx * grid)) < grid
    && Math.abs(t.y - at.y) < grid);
  const step = [4, 3, 5].find(free);
  h.log(`tokens on the row: ${others.filter((t) => Math.abs(t.y - at.y) < grid).map((t) => `${t.name}@${t.x}`).join(", ")}`
    + ` — walking to +${step}`);
  if (step === undefined) { h.expect(false, "no free square east of the cavalier"); return; }
  const probe = { x: at.x + step * grid + grid / 2, y: at.y + grid / 2 };
  const threats = await ctx.engine("threats", { tokenId: foe.id, point: probe }).catch((e) => `error ${e.message}`);
  h.log(`cavalier at ${at.x},${at.y} — foe at ${home.x},${home.y} — threats on leaving: ${JSON.stringify(threats)}`);

  // The foe walks away: the cavalier's reaction window opens, and the strike it offers is taken, until one hits.
  let seen = null;
  for (let n = 0; n < 6 && !seen; n++) {
    await h.setHp(foe, 200);
    const moving = ctx.engine("move", { tokenId: foe.id, point: probe, stopAfterMs: 9000 }, { timeoutMs: 25000 }).catch(() => null);
    let offered = null;
    for (const stop = Date.now() + 7000; !offered && Date.now() < stop;) {
      const r = await ctx.call("list-dialogs", { dialogsOnly: true, waitMs: 800 }).catch(() => null);
      offered = (r?.windows ?? []).find((w) => (w.title ?? "").endsWith(` — ${cavalier.name}`)
        && (w.buttons ?? []).some((b) => b.action === "none")) ?? null;
    }
    const strike = (offered?.buttons ?? []).find((b) => b.action !== "none");
    h.log(`try ${n + 1}: reaction window ${offered ? `[${(offered.buttons ?? []).map((b) => b.label).join(", ")}]` : "absent"}`);
    if (offered) await ctx.call("answer-dialog", { id: offered.id, button: strike ? strike.action ?? strike.label : "none" }).catch(() => {});
    await moving;
    const own = (e) => String(e.origin ?? "").includes(itemId);
    const halted = strike ? await h.until(async () => (await placed()).some(own), 16) : false;
    if (halted) {
      const effect = (await placed()).find(own);
      seen = { offered: !!offered, name: effect.name,
        changes: JSON.stringify(effect.system?.changes ?? effect.changes ?? []).slice(0, 200) };
      break;
    }
    // A miss (or no window): back beside the cavalier, a full round on so that the Reaction returns, and again.
    await ctx.call("move-token", { tokenId: foe.id, x: home.x, y: home.y, elevation: home.elevation ?? 0 });
    await h.pause(600);
    await h.nextTurn();
    await h.nextTurn();
  }
  if (!seen) { h.expect(false, "the reaction attack never hit (6 tries at most)"); return; }
  h.log(`effect on the creature hit: ${JSON.stringify(seen)} (item effect ${EFFECT})`);
  h.expect(seen.offered, "check 1: leaving the cavalier's reach opens their reaction window, and the strike is made");
  h.expect(/movement/.test(seen.changes), "check 2: the creature hit carries the item's Held effect (movement set to 0)");
});
