// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./wow-item-frostmourne.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.dnd-world-warcraft.items.Item.wowFrostmourneKA";
const ATTACK = "0MiEgFqP0FYP0Gsr";
const ALLY = "mmBandit00000000";
const FOE = "mmBanditCaptain0";
const TRIES = 20;
// A class of identifier "paladin" whose advancement holds the "aura" scale, from any Item compendium, or null.
const FIND_PALADIN = `for (const pack of game.packs.filter((p) => p.documentName === "Item")) {
    const index = await pack.getIndex({ fields: ["system.identifier"] });
    for (const e of index.filter((x) => x.type === "class" && x.system?.identifier === "paladin")) {
      const doc = await pack.getDocument(e._id);
      const adv = Object.values(doc?.system?.advancement ?? {}).concat(doc?.system?.advancement?.contents ?? []);
      if (adv.some((a) => a?.type === "ScaleValue" && a?.configuration?.identifier === "aura")) return doc.uuid;
    }
  }
  return null;`;
// A page script: a free square `n` squares from a token (straight or diagonal), inside the scene, clear of other tokens and of
// walls between the two, or null.
const SPOT = (id, me, n) => `const g = canvas.scene.grid.size; const t = canvas.scene.tokens.get(${JSON.stringify(id)});
  const r = canvas.scene.dimensions.sceneRect; const at = { x: t._source.x, y: t._source.y };
  const rest = canvas.scene.tokens.contents.filter((o) => o.id !== ${JSON.stringify(me)} && o.id !== t.id);
  const centre = (p) => ({ x: p.x + g / 2, y: p.y + g / 2 });
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) {
    const c = { x: at.x + dx * ${Number(n)} * g, y: at.y + dy * ${Number(n)} * g };
    if (c.x < r.x || c.y < r.y || c.x + g > r.x + r.width || c.y + g > r.y + r.height) continue;
    if (rest.some((o) => o._source.x < c.x + g && c.x < o._source.x + (o.width ?? 1) * g
      && o._source.y < c.y + g && c.y < o._source.y + (o.height ?? 1) * g)) continue;
    if (["move", "sight"].some((type) => CONFIG.Canvas.polygonBackends[type]
      .testCollision(centre(at), centre(c), { type, mode: "any" }))) continue;
    return c;
  }
  return null;`;

// covers: a level 6 paladin attuned to the blade gives an ally beside it the cold immunity copy, lost far away; a foe that
// makes death saves, hit by the blade at 1 hit point, is dead rather than unconscious.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const paladin = await h.caster();
  const cast = paladin ? await h.cast({ ally: ALLY }, { near: "Cible lointaine", disposition: 1 }) : null;
  const ally = cast?.ally;
  if (!paladin || !ally) { h.expect(false, "the creatures could not be placed"); return; }
  const held = await ctx.engine("setting", { key: "aurasOnlyInCombat", value: false });
  ctx.restore(() => ctx.engine("setting", { key: "aurasOnlyInCombat", value: held?.before ?? false }).catch(() => {}));

  // Six paladin levels (the aura scale is read on the wielder), then the blade, equipped and attuned.
  const paladinClass = await h.script(FIND_PALADIN);
  if (!paladinClass) { h.expect(false, "no paladin class with an aura scale in the world's compendiums"); return; }
  await ctx.ensureItem(paladin, paladinClass, { system: { levels: 6 } });
  const itemId = await h.give(paladin, ITEM);
  const actor = h.actorOf(paladin);
  await h.script(`await ${actor}.items.get(${JSON.stringify(itemId)})?.update({ "system.equipped": true, "system.attuned": true });
    return true;`);
  await h.pause(1200);
  const radius = Number(await h.script(`return ${actor}?.getRollData()?.scale?.paladin?.aura?.value
    ?? ${actor}?.getRollData()?.scale?.paladin?.aura ?? null;`));
  h.log(`paladin class ${paladinClass}, aura scale ${radius}`);
  if (!(radius > 0)) { h.expect(false, "the paladin's aura scale is not set"); return; }

  const allyActor = h.actorOf(ally);
  // fix (wow-fix lot 3): the copy is found by the engine's own aura flag (key = the blade's identifier) or by the origin the engine
  // WROTE (`_source.origin`). The prepared `e.origin` alone missed it: dnd5e 6.1 replaces it in prepared data by `system.origin`,
  // which a copy of the official effect may carry pointing at the compendium item (adapter/engine/facts.mjs:originItemOf, §438).
  const copies = async () => (await h.script(`const mark = ${JSON.stringify(`Item.${itemId}`)};
    return (${allyActor}?.effects.contents ?? [])
      .filter((e) => { const f = e.getFlag("dnd5e-combat", "aura"); if (e.disabled || !f) return false;
        const so = e.system?.origin ?? {};
        return f.key === "frostmourne" || [e.origin, e._source?.origin, so.item, so.activity].some((u) => typeof u === "string" && u.includes(mark)); })
      .map((e) => Array.from(e._source?.system?.changes ?? e._source?.changes ?? e.system?.changes ?? e.changes ?? [])
        .map((c) => ({ key: c.key, value: String(c.value) })));`)) ?? [];
  // What the ally carries, for the log when check 1 fails: every effect with its aura flag and origins.
  const dump = async () => JSON.stringify(await h.script(`return (${allyActor}?.effects.contents ?? []).map((e) => ({ name: e.name,
    disabled: e.disabled, aura: e.getFlag("dnd5e-combat", "aura") ?? null, origin: e.origin ?? null, src: e._source?.origin ?? null,
    sys: e.system?.origin ?? null }));`));
  const moveAlly = async (n) => {
    const spot = await h.script(SPOT(paladin.id, ally.id, n));
    if (!spot) return false;
    await ctx.call("move-token", { tokenId: ally.id, x: spot.x, y: spot.y, elevation: 0 });
    await h.pause(1200);
    return true;
  };

  // Check 1: beside the paladin, the ally carries one copy granting cold immunity.
  if (!(await moveAlly(1))) { h.expect(false, "no free square beside the paladin"); return; }
  const got = await h.until(async () => (await copies()).length === 1, 16);
  const changes = (await copies()).flat();
  h.log(`copies beside: ${JSON.stringify(await copies())}`);
  if (!got) h.log(`ally effects: ${await dump()}`);
  h.expect(got && changes.some((c) => c.key === "system.traits.di.value" && c.value === "cold"),
    "check 1: an ally beside the paladin wielder carries the blade's cold immunity copy");
  // Check 2: moved 8 squares away (beyond the aura), the copy is gone.
  if (!(await moveAlly(8))) { h.expect(false, "no free square 8 squares from the paladin"); return; }
  h.expect(await h.until(async () => (await copies()).length === 0, 16), "check 2: an ally beyond the aura loses the copy");

  // The foe beside the paladin, made a creature that rolls death saves, so that 0 hit points alone would leave it unconscious.
  const foe = await h.target(FOE, "Lanceur");
  if (!foe) return;
  await h.pause(1000);
  const spot = await h.script(SPOT(paladin.id, foe.id, 1));
  if (!spot) { h.expect(false, "no free square beside the paladin for the foe"); return; }
  await ctx.call("move-token", { tokenId: foe.id, x: spot.x, y: spot.y, elevation: 0 });
  const foeActor = h.actorOf(foe);
  await h.script(`await ${foeActor}?.update({ "system.traits.important": true }); return true;`);
  ctx.restore(() => h.script(`await ${foeActor}?.update({ "system.traits.important": false }); return true;`).catch(() => {}));
  await h.pause(800);

  // Attacks with the blade until one hits the foe kept at 1 hit point.
  let hit = false;
  for (let i = 0; i < TRIES && !hit; i++) {
    await h.setHp(foe, 1);
    await h.pause(300);
    const done = await h.use({ caster: paladin, itemId, activityId: ATTACK, targets: [foe], consume: false });
    hit = ["hit", "crit"].includes(done.outcome(foe));
  }
  if (!hit) { h.expect(false, `no hit in ${TRIES} attacks`); return; }
  const dead = await h.until(async () => h.hasStatus(foe, "dead"), 16);
  const unconscious = await h.hasStatus(foe, "unconscious");
  h.log(`foe hp ${await h.hp(foe)}, dead ${dead}, unconscious ${unconscious}`);
  h.expect(dead, "check 3: a foe that rolls death saves, dropped to 0 by the blade, is dead");
});
