// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./xmm-monster-bandit-crime-lord-bonus-deadly-aim.json", { with: { type: "json" } })).default;
const CREATURE = "Compendium.dnd-monster-manual.actors.Actor.mmBanditCrimeLor";
// The feature on the placed creature (the id at the end of the input's itemUuid) and its only activity.
const ITEM = "mmDeadlyAim00000";
const AIM = "oI8gFVB2khxtZ9Mg";
const FOE = "mmBanditCaptain0";
const ENGINE = "/modules/dnd5e-combat/scripts";

// covers: the bonus-action use leaves a mark on the crime lord that gives its next attack Advantage; unused, the mark ends with
// that turn; used again on a later turn, the attack that follows spends it and a further attack gets nothing from it.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const cast = await h.cast({ creature: CREATURE }, { near: "Lanceur", disposition: -1 });
  const creature = cast?.creature;
  const others = creature ? await h.cast({ foe: FOE }, { near: "Cible", disposition: 1 }) : null;
  const foe = others?.foe;
  if (!creature || !foe) { h.expect(false, "the creatures could not be placed"); return; }
  await h.pause(1000);
  const actor = h.actorOf(creature);

  // The foe stands beside the crime lord, on a free square with no wall in between (any of its attacks reaches it).
  const at = await ctx.position(creature);
  const spot = await h.script(`const g = canvas.scene.grid.size; const at = { x: ${Number(at.x)}, y: ${Number(at.y)} };
    const rest = canvas.scene.tokens.contents.filter((t) => t.id !== ${JSON.stringify(foe.id)});
    const centre = (p) => ({ x: p.x + g / 2, y: p.y + g / 2 });
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) {
      const c = { x: at.x + dx * g, y: at.y + dy * g };
      if (rest.some((o) => o._source.x < c.x + g && c.x < o._source.x + (o.width ?? 1) * g
        && o._source.y < c.y + g && c.y < o._source.y + (o.height ?? 1) * g)) continue;
      if (["move", "sight"].some((type) => CONFIG.Canvas.polygonBackends[type]
        .testCollision(centre(at), centre(c), { type, mode: "any" }))) continue;
      return c;
    }
    return null;`);
  if (!spot) { h.expect(false, "no free square beside the crime lord"); return; }
  await ctx.call("move-token", { tokenId: foe.id, x: spot.x, y: spot.y, elevation: at.elevation ?? 0 });
  await h.pause(800);

  // The crime lord's own melee weapon attack (else its first attack), found on the placed creature.
  const weapon = await h.script(`const a = ${actor}; if (!a) return null;
    const all = a.items.contents.flatMap((i) => (i.system.activities?.contents ?? []).filter((x) => x.type === "attack")
      .map((x) => ({ itemId: i.id, activityId: x.id, melee: x.attack?.type?.value === "melee" })));
    return all.find((x) => x.melee) ?? all[0] ?? null;`);
  const name = await h.script(`return ${actor}?.items.get(${JSON.stringify(ITEM)})?.name ?? null;`);
  if (!weapon || !name) { h.expect(false, "the crime lord's attack or its Deadly Aim was not found"); return; }

  await h.combat(creature, foe);
  await h.pause(800);

  // What the engine declares for the crime lord's next attack on the foe: the names giving Advantage.
  const advantage = () => h.script(`const T = await import("${ENGINE}/adapter/engine/triggers.mjs");
    const me = canvas.scene.tokens.get(${JSON.stringify(creature.id)}); const it = canvas.scene.tokens.get(${JSON.stringify(foe.id)});
    const act = me?.actor?.items.get(${JSON.stringify(weapon.itemId)})?.system.activities.get(${JSON.stringify(weapon.activityId)});
    return T.declaredAttackModifiers(me, it, act).advantage ?? [];`, 15000);
  // The feature's mark: the engine's trace of the item on the crime lord (flag `trace` = the item's uuid; its origin is the
  // activity, which the token's stored effects do not show as `Item.<id>`), read on the live actor. Enabled ones only.
  const mark = async () => (await h.script(`const a = ${actor}; const it = a?.items.get(${JSON.stringify(ITEM)});
    return (a?.effects ?? []).filter((e) => it && e.getFlag("dnd5e-combat", "trace") === it.uuid && !e.disabled).map((e) => e.id);`)) ?? [];
  const aim = async () => {
    const used = await ctx.use({ tokenId: creature.id, itemId: ITEM, activityId: AIM, targetTokenIds: [], consume: false });
    return used?.used !== false && !!used?.usageMessageId;
  };

  // What gives Advantage before any use (the reference: the mark's own name, or any name the engine adds beside these).
  const base = (await advantage()) ?? [];
  const fromMark = (list) => Array.isArray(list) && (list.includes(name) || list.some((n) => !base.includes(n)));

  // 1. The bonus action: the mark lands on the crime lord, and its next attack has Advantage from it.
  const first = await aim();
  const placed = await h.until(async () => (await mark()).length > 0, 16);
  h.log(`first use: ${first}, marks: ${(await mark()).length}`);
  h.expect(first && placed, "check 1: the use leaves the feature's mark on the crime lord");
  const declared = await advantage();
  h.log(`advantage declared: ${JSON.stringify(declared)}`);
  h.expect(fromMark(declared), "check 2: the crime lord's next attack on the foe has Advantage from the mark");

  // 2. No attack made: the mark ends with the crime lord's turn.
  await h.nextTurn();
  const ended = await h.until(async () => (await mark()).length === 0, 16);
  h.expect(ended, "check 3: an unused mark ends with the turn it was placed in");

  // 3. Its next turn: the mark again, then one attack spends it; a further attack gets no Advantage from it.
  await h.casterTurn(creature);
  await h.pause(800);
  const second = await aim();
  const again = await h.until(async () => (await mark()).length > 0, 16);
  const before = await advantage();
  h.expect(second && again && fromMark(before), "check 4: used again on a later turn, the mark gives Advantage again");
  await h.setHp(foe, 200);
  await h.use({ caster: creature, itemId: weapon.itemId, activityId: weapon.activityId, targets: [foe], consume: false });
  const spent = await h.until(async () => (await mark()).length === 0, 16);
  const after = await advantage();
  h.log(`after the attack: marks ${(await mark()).length}, advantage ${JSON.stringify(after)}`);
  h.expect(spent && Array.isArray(after) && !fromMark(after), "check 5: the attack spends the mark; the next attack gets no Advantage from it");
});
