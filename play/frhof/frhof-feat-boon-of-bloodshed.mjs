// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./frhof-feat-boon-of-bloodshed.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.dnd-heroes-faerun.options.Item.hofBoonofBloodsh";
const FORTUNE_EFFECT = "ocEMVTgsH9KIajRG";
const CAPTAIN = "mmBanditCaptain0";
// The captain's scimitar (its item and attack activity on the cast creature), as other played scenarios use it.
const SCIMITAR = { itemId: "w3cX0piuU875Hc2M", activityId: "YOx3cikY6oPu6Ojh" };
// A free square beside a token, with no wall in between, other than the squares already taken.
const BESIDE = (id, me, taken) => `const g = canvas.scene.grid.size; const t = canvas.scene.tokens.get(${JSON.stringify(id)});
  const at = { x: t._source.x, y: t._source.y }; const taken = ${JSON.stringify(taken)};
  const rest = canvas.scene.tokens.contents.filter((o) => o.id !== ${JSON.stringify(me)} && o.id !== t.id);
  const centre = (p) => ({ x: p.x + g / 2, y: p.y + g / 2 });
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const c = { x: at.x + dx * g, y: at.y + dy * g };
    if (taken.some((o) => o.x === c.x && o.y === c.y)) continue;
    if (rest.some((o) => o._source.x < c.x + g && c.x < o._source.x + (o.width ?? 1) * g
      && o._source.y < c.y + g && c.y < o._source.y + (o.height ?? 1) * g)) continue;
    if (["move", "sight"].some((type) => CONFIG.Canvas.polygonBackends[type]
      .testCollision(centre(at), centre(c), { type, mode: "any" }))) continue;
    return c;
  }
  return null;`;

// covers: a Bloodied bearer's first hit of a turn adds its proficiency bonus, its second hit that turn does not; an enemy it
// sees drop gives its next attack Advantage, and that mark is spent by the attack.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  // A temporary bearer (a captain on the players' side) and two hostile captains placed beside it.
  const own = await h.cast({ bearer: CAPTAIN }, { near: "Cible lointaine", disposition: 1 });
  const bearer = own?.bearer;
  const others = bearer ? await h.cast({ foe: CAPTAIN, other: CAPTAIN }, { near: "Lanceur", disposition: -1 }) : null;
  const foe = others?.foe;
  const other = others?.other;
  if (!bearer || !foe || !other) { h.expect(false, "the creatures could not be placed"); return; }
  const actor = h.actorOf(bearer);
  const itemId = await h.give(bearer, ITEM);
  await h.pause(1000);
  const foeAt = await h.script(BESIDE(bearer.id, foe.id, []));
  if (!foeAt) { h.expect(false, "no free square beside the bearer"); return; }
  await ctx.call("move-token", { tokenId: foe.id, x: foeAt.x, y: foeAt.y, elevation: 0 });
  await h.pause(800);
  const otherAt = await h.script(BESIDE(bearer.id, other.id, [foeAt]));
  if (!otherAt) { h.expect(false, "no second free square beside the bearer"); return; }
  await ctx.call("move-token", { tokenId: other.id, x: otherAt.x, y: otherAt.y, elevation: 0 });
  await h.pause(1000);
  if (!(await h.combat(bearer, foe))) return;

  const prof = await h.script(`return ${actor}.system.attributes.prof ?? null;`);
  const max = await h.script(`return ${actor}.system.attributes.hp.max ?? null;`);
  if (!Number.isInteger(prof) || !Number.isInteger(max)) { h.expect(false, "the bearer's data could not be read"); return; }
  // The bearer at half its hit points: dnd5e gives it the Bloodied status.
  await h.hpThroughActor(bearer, Math.floor(max / 2));
  const bloodied = await h.until(() => h.hasStatus(bearer, "bloodied"), 16);
  h.log(`proficiency ${prof}, hp ${Math.floor(max / 2)}/${max}, bloodied: ${bloodied}`);

  // One scimitar hit on the foe (attacks again until one hits): the damage rolls of that hit.
  const hitRolls = async () => {
    for (let n = 0; n < 15; n++) {
      await h.setHp(foe, 200);
      const since = await ctx.lastMessageId();
      const u = await ctx.use({ tokenId: bearer.id, ...SCIMITAR, targetTokenIds: [foe.id], consume: false });
      const r = u?.usageMessageId ? await ctx.settle(u.usageMessageId, { timeoutMs: 45000 }).catch(() => null) : null;
      if (!(r?.targets ?? []).some((t) => t.hit === true)) continue;
      await h.pause(4000);
      const msgs = await ctx.messagesSince(since);
      return msgs.filter((m) => m.type === "damage").flatMap((m) => (m.rolls ?? []).map((x) => String(x.formula).trim()));
    }
    return null;
  };
  const first = await hitRolls();
  const second = first ? await hitRolls() : null;
  h.log(`first hit rolls: ${JSON.stringify(first)}; second hit, same turn: ${JSON.stringify(second)}`);
  h.expect(bloodied && !!first && first.slice(1).includes(String(prof)),
    "check 1: Bloodied, the bearer's first hit of the turn adds a roll equal to its proficiency bonus");
  h.expect(!!second && second.length > 0 && !second.slice(1).includes(String(prof)),
    "check 2: its second hit in the same turn adds nothing more");

  // The foe drops to 0 hit points in the bearer's sight: the engine's window offers the feature, which is taken.
  const asked = await ctx.engine("setting", { key: "reactionPrompts", value: "ask" });
  ctx.restore(() => ctx.engine("setting", { key: "reactionPrompts", value: asked?.before ?? "level" }).catch(() => {}));
  const name = await h.script(`return ${actor}.items.get(${JSON.stringify(itemId)})?.effects.get(${JSON.stringify(FORTUNE_EFFECT)})?.name ?? null;`);
  const placed = await h.fresh(bearer);
  const mark = async () => (await placed()).filter((e) => e.name === name);
  await h.hpThroughActor(foe, 0);
  let offered = null;
  for (const stop = Date.now() + 20000; !offered && Date.now() < stop;) {
    const r = await ctx.call("list-dialogs", { dialogsOnly: true, waitMs: 800 }).catch(() => null);
    for (const d of r?.windows ?? []) {
      const b = (d.buttons ?? []).find((x) => /Killer/i.test(x.label ?? ""));
      if (b) { await ctx.call("answer-dialog", { id: d.id, button: b.action ?? b.label }); offered = (d.buttons ?? []).map((x) => x.label); }
    }
  }
  const marked = await h.until(async () => (await mark()).length === 1, 16);
  h.log(`window: ${JSON.stringify(offered)}, effect name: ${name}, marked: ${marked}`);
  h.expect(!!name && !!offered && marked, "check 3: seeing an enemy drop, the bearer is offered the feature and carries its mark");

  // The next attack, on the other foe: rolled with Advantage, and the mark is spent.
  await h.setHp(other, 200);
  const u = await ctx.use({ tokenId: bearer.id, ...SCIMITAR, targetTokenIds: [other.id], consume: false });
  if (u?.usageMessageId) await ctx.settle(u.usageMessageId, { timeoutMs: 45000 }).catch(() => null);
  await h.pause(3000);
  // The bearer's last attack roll in the chat log, and how it was rolled (1: with Advantage).
  const roll = await h.script(`const m = game.messages.contents
    .filter((x) => x.type === "attack" && x.speaker?.token === ${JSON.stringify(bearer.id)}).at(-1);
    const r = m?.rolls?.[0]; return { formula: r?.formula ?? null, mode: r?.options?.advantageMode ?? null };`);
  h.log(`attack roll after the drop: ${JSON.stringify(roll)}`);
  h.expect(marked && roll?.mode === 1, "check 4: the next attack roll is made with Advantage");
  const spent = await h.until(async () => (await mark()).length === 0, 16);
  h.expect(marked && spent, "check 5: that attack spends the mark");
});
