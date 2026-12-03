// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./xge-spell-soul-cage.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.world.ddb-base-world-ddb-spells.Item.ddbSoulCage14III";
const BORROW = "addBorrowExperi3";
const CAPTAIN = "mmBanditCaptain0";
// The bandit captain's own scimitar (the attack the glorious-defense scenario plays).
const SCIMITAR = { itemId: "w3cX0piuU875Hc2M", activityId: "YOx3cikY6oPu6Ojh" };
// A free square beside a token, with no wall in between (the glorious-defense scenario's search).
const BESIDE = (id, me) => `const g = canvas.scene.grid.size; const t = canvas.scene.tokens.get(${JSON.stringify(id)});
  const at = { x: t._source.x, y: t._source.y };
  const rest = canvas.scene.tokens.contents.filter((o) => o.id !== ${JSON.stringify(me)} && o.id !== t.id);
  const centre = (p) => ({ x: p.x + g / 2, y: p.y + g / 2 });
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const c = { x: at.x + dx * g, y: at.y + dy * g };
    if (rest.some((o) => o._source.x < c.x + g && c.x < o._source.x + (o.width ?? 1) * g
      && o._source.y < c.y + g && c.y < o._source.y + (o.height ?? 1) * g)) continue;
    if (["move", "sight"].some((type) => CONFIG.Canvas.polygonBackends[type]
      .testCollision(centre(at), centre(c), { type, mode: "any" }))) continue;
    return c;
  }
  return null;`;
// covers: Borrow Experience leaves a mark on the caster that lasts through a foe's turn and drops at the caster's next turn
// start; used again, the mark gives the caster's next attack roll Advantage and is spent by it.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const cast = await h.cast({ bearer: CAPTAIN }, { near: "Lanceur", disposition: 1 });
  const bearer = cast?.bearer ?? null;
  const foe = bearer ? await h.target(CAPTAIN) : null;
  if (!bearer || !foe) { h.expect(false, "the creatures could not be placed"); return; }
  const itemId = await h.give(bearer, ITEM, { spell: true });
  await h.setHp(foe, 100);
  await h.pause(1000);
  // The foe stands beside the bearer, within the scimitar's reach.
  const spot = await h.script(BESIDE(bearer.id, foe.id));
  if (!spot) { h.expect(false, "no free square beside the bearer"); return; }
  await ctx.call("move-token", { tokenId: foe.id, x: spot.x, y: spot.y, elevation: 0 });
  await h.pause(1000);

  // The mark the rule leaves: an enabled effect of the item on the bearer (its origin, or the engine's trace flag).
  const marks = async () => (await h.effects(bearer)).filter((e) => !e.disabled
    && (String(e?.origin ?? "").includes(`Item.${itemId}`) || String(e?.flags?.["dnd5e-combat"]?.trace ?? "").includes(`Item.${itemId}`)));
  const borrow = async () => {
    const used = await ctx.use({ tokenId: bearer.id, itemId, activityId: BORROW, targetTokenIds: [], consume: false });
    if (used?.used === false || !used?.usageMessageId) {
      throw new Error(`the use of activity ${BORROW} was refused (${used?.reason ?? used?.error ?? "no usage message"})`);
    }
    return h.until(async () => (await marks()).length > 0, 12);
  };
  // One scimitar attack on the foe: the reasons for Advantage the engine wrote under the roll.
  const strike = async () => {
    await h.setHp(foe, 100);
    const done = await h.use({ caster: bearer, ...SCIMITAR, targets: [foe], consume: false });
    const attack = (await ctx.messagesSince(done.used.usageMessageId)).find((m) => m.type === "attack");
    const flags = attack?.flags ?? {};
    return { found: !!attack, advantage: (flags["dnd5e-combat"]?.modifiers ?? flags.modifiers ?? {}).advantage ?? [] };
  };
  const fromRule = (reasons) => reasons.some((r) => r?.who === "content" && /soul/i.test(String(r?.key ?? "")));

  if (!(await h.combat(bearer, foe))) return;
  if (!(await h.casterTurn(bearer))) { h.expect(false, "the bearer's turn never came"); return; }

  // The bearer's first turn: an attack before anything is borrowed, then Borrow Experience.
  const plain = await strike();
  h.log(`attack before borrowing: ${JSON.stringify(plain)}`);
  h.expect(plain.found && !fromRule(plain.advantage), "check 1: before Borrow Experience the attack has no Advantage from the spell");
  const marked = await borrow();
  h.log(`marks after the first borrow: ${(await marks()).map((e) => e.name).join(", ") || "none"}`);
  h.expect(marked, "check 2: Borrow Experience leaves a mark of the spell on the caster");

  // The foe's turn: the mark stays; the bearer's next turn starts: it is gone.
  await h.nextTurn();
  await h.pause(1500);
  h.expect((await marks()).length > 0, "check 3: the mark is still there during the foe's turn");
  await h.nextTurn();
  const dropped = await h.until(async () => (await marks()).length === 0, 12);
  h.expect(dropped, "check 4: the mark is gone once the caster's next turn starts");

  // This new turn: Borrow Experience again, then the attack it favours.
  const again = await borrow();
  h.expect(again, "check 5: Borrow Experience on a new turn marks the caster again");
  if (!again) return;
  const favoured = await strike();
  h.log(`attack after borrowing: ${JSON.stringify(favoured)}`);
  h.expect(favoured.found && fromRule(favoured.advantage), "check 6: the next attack roll has Advantage from the spell");
  const spent = await h.until(async () => (await marks()).length === 0, 12);
  h.expect(spent, "check 7: that attack roll uses the mark up");
});
