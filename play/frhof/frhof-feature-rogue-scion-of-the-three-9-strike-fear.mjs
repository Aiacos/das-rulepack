// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./frhof-feature-rogue-scion-of-the-three-9-strike-fear.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.dnd-heroes-faerun.options.Item.hofSotStrikeFear";
const TERRIFY = "p0Sf2KiK0hWXSc6x";
// A simple melee weapon of the SRD 2024 (dnd5e equipment24), lent to the caster for the run.
const CLUB = "Compendium.dnd5e.equipment24.Item.phbwepClub000000";
const FOE = "mmBanditCaptain0";
// A page script: a free square beside a token, clear of other tokens, walls and sight blockers, or null.
const BESIDE = (id, me) => `const g = canvas.scene.grid.size; const t = canvas.scene.tokens.get(${JSON.stringify(id)});
  const at = { x: t._source.x, y: t._source.y };
  const rest = canvas.scene.tokens.contents.filter((o) => o.id !== ${JSON.stringify(me)} && o.id !== t.id);
  const centre = (p) => ({ x: p.x + g / 2, y: p.y + g / 2 });
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) {
    const c = { x: at.x + dx * g, y: at.y + dy * g };
    if (rest.some((o) => o._source.x < c.x + g && c.x < o._source.x + (o.width ?? 1) * g
      && o._source.y < c.y + g && c.y < o._source.y + (o.height ?? 1) * g)) continue;
    if (["move", "sight"].some((type) => CONFIG.Canvas.polygonBackends[type]
      .testCollision(centre(at), centre(c), { type, mode: "any" }))) continue;
    return c;
  }
  return null;`;
// A page script: the advantage mode of each attack roll a token has made so far (1 is Advantage in dnd5e's D20Roll).
const ATTACKS = (tokenId) => `return game.messages.contents
  .filter((x) => x.type === "attack" && x.speaker?.token === ${JSON.stringify(tokenId)})
  .map((m) => m.rolls?.[0]?.options?.advantageMode ?? null);`;

// covers: the feature offers Terrify as a Cunning Strike; with the foe scared by it the rogue's club attack has Advantage
// (it had none before); the foe, sure to succeed, saves again at the end of its turn and the fear ends.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const rogue = await h.caster();
  const foe = await h.target(FOE);
  if (!rogue || !foe) { h.expect(false, "the creatures could not be placed"); return; }
  const actor = h.actorOf(rogue);
  const foeActor = h.actorOf(foe);
  const itemId = await h.give(rogue, ITEM);
  await h.pause(1000);

  // Check 1: the engine reads the Terrify option of this item for the Cunning Strike question.
  const option = await h.script(`const item = ${actor}?.items.get(${JSON.stringify(itemId)});
    return item ? (game.modules.get("dnd5e-combat").api.content.of(item).entry?.cunningStrikes?.terrify ?? null) : null;`);
  h.log(`cunning strike option: ${JSON.stringify(option)}`);
  h.expect(option?.activity === TERRIFY && option?.cost === 1, "check 1: Terrify is a Cunning Strike option costing one die");

  // The foe beside the rogue, a club in the rogue's hand.
  const spot = await h.script(BESIDE(rogue.id, foe.id));
  if (!spot) { h.expect(false, "no free square beside the rogue"); return; }
  await ctx.call("move-token", { tokenId: foe.id, x: spot.x, y: spot.y, elevation: 0 });
  await h.pause(1000);
  const clubId = await ctx.ensureItem(rogue, CLUB, { system: { equipped: true, proficient: 1 }, byUuid: true });
  const attackId = await h.script(`return ${actor}?.items.get(${JSON.stringify(clubId)})`
    + `?.system.activities.find((a) => a.type === "attack")?.id ?? null;`);
  if (!attackId) { h.expect(false, "the club has no attack activity"); return; }
  const swing = async () => {
    await h.setHp(foe, 60);
    const seen = ((await h.script(ATTACKS(rogue.id))) ?? []).length;
    await h.use({ caster: rogue, itemId: clubId, activityId: attackId, targets: [foe], consume: false });
    await h.until(async () => ((await h.script(ATTACKS(rogue.id))) ?? []).length > seen, 10);
    return ((await h.script(ATTACKS(rogue.id))) ?? []).slice(seen)[0] ?? null;
  };

  if (!(await h.combat(rogue, foe))) return;
  await h.pause(800);

  // Check 2: before the fear, the club attack is not made with Advantage.
  const plain = await swing();
  h.log(`attack before Terrify: advantage mode ${plain}`);
  h.expect(plain !== null && plain !== 1, "check 2: before Terrify the attack has no Advantage");

  // Check 3: Terrify used until the foe fails its Wisdom save (the item's data places the frightened effect).
  const use = { caster: rogue, itemId, activityId: TERRIFY, targets: [foe] };
  if (!(await h.useUntil("failedSave", use, foe))) return;
  const scared = async () => (await h.effectsFrom(foe, itemId)).length > 0;
  const on = await h.until(scared, 10);
  h.expect(on && (await h.hasStatus(foe, "frightened")), "check 3: the failed save leaves the foe frightened by the feature");

  // Check 4: against the frightened foe the same attack has Advantage.
  const scaredSwing = await swing();
  h.log(`attack against the frightened foe: advantage mode ${scaredSwing}`);
  h.expect(scaredSwing === 1, "check 4: the rogue attacks the frightened foe with Advantage");

  // Check 5: the foe made sure to pass its Wisdom saves; at the end of its own turn it saves again and the fear ends.
  const was = await h.script(`return ${foeActor}?.system.abilities.wis.bonuses?.save ?? "";`);
  ctx.restore(() => h.script(`await ${foeActor}?.update({ "system.abilities.wis.bonuses.save": ${JSON.stringify(String(was ?? ""))} }); return true;`));
  await h.script(`await ${foeActor}?.update({ "system.abilities.wis.bonuses.save": "+40" }); return true;`);
  await h.pause(800);
  const stillOn = await scared();
  await h.nextTurn();   // the foe's turn
  await h.pause(1500);
  await h.nextTurn();   // the foe's turn ends
  const ended = await h.until(async () => !(await scared()), 30);
  h.log(`fear before the foe's turn: ${stillOn}, ended after it: ${ended}`);
  h.expect(stillOn && ended, "check 5: at the end of its turn the foe saves again and the fear ends");
});
