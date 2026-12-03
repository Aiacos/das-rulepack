// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./xge-spell-investiture-of-wind.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.world.ddb-base-world-ddb-spells.Item.ddbInvesOfWin14I";
const CUBE = "saveInveOfWindII";
const FOE = "mmBanditCaptain0";
const SCIMITAR = { itemId: "w3cX0piuU875Hc2M", activityId: "YOx3cikY6oPu6Ojh" };

// covers: a foe's ranged weapon attack on the caster is rolled normally before the cast, with Disadvantage while the caster
// concentrates on the spell, and normally again once that concentration is gone; its melee weapon attack stays normal.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const caster = await h.caster();
  const foe = await h.target(FOE);
  if (!caster || !foe) { h.expect(false, "the creatures could not be placed"); return; }
  const itemId = await h.give(caster, ITEM, { spell: true });
  await h.setHp(caster, 100);
  await h.setHp(foe, 100);

  // The foe's own ranged weapon (a weapon item whose attack is a ranged one), read on its sheet.
  const ranged = await h.script(`const a = ${h.actorOf(foe)};
    for (const i of a?.items ?? []) {
      if (i.type !== "weapon") continue;
      const act = [...(i.system?.activities ?? [])].find((x) => x.type === "attack" && x.attack?.type?.value === "ranged");
      if (act) return { itemId: i.id, activityId: act.id, name: i.name };
    }
    return null;`);
  if (!ranged) { h.expect(false, "the foe has no ranged weapon attack"); return; }
  h.log(`foe's ranged weapon: ${ranged.name} (${ranged.itemId}/${ranged.activityId})`);

  // A guard on the caster for the run: a large Armor Class bonus, so that the foe's blows (bar a natural 20) never wound it and
  // its concentration is not put at risk by them. It changes no attack roll's mode.
  const guardId = await h.script(`const [e] = await ${h.actorOf(caster)}.createEmbeddedDocuments("ActiveEffect", [{
      name: "rulepack guard", img: "icons/svg/shield.svg", transfer: false, disabled: false,
      system: { changes: [{ key: "system.attributes.ac.bonus", type: "add", value: "+50" }] } }]);
    return e?.id ?? null;`);
  if (guardId) {
    ctx.restore(() => h.script(`await ${h.actorOf(caster)}?.deleteEmbeddedDocuments("ActiveEffect", [${JSON.stringify(guardId)}]);
      return true;`).catch(() => null));
  }

  // The foe stands `cells` squares from the caster, on a free square with no wall in between.
  const placeFoe = async (cells) => {
    const spot = await h.script(`const g = canvas.scene.grid.size; const c = canvas.scene.tokens.get(${JSON.stringify(caster.id)});
      const at = { x: c._source.x, y: c._source.y }; const me = ${JSON.stringify(foe.id)};
      const rest = canvas.scene.tokens.contents.filter((o) => o.id !== me && o.id !== c.id);
      const centre = (p) => ({ x: p.x + g / 2, y: p.y + g / 2 });
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const p = { x: at.x + dx * ${Number(cells)} * g, y: at.y + dy * ${Number(cells)} * g };
        if (p.x < 0 || p.y < 0 || p.x + g > canvas.dimensions.width || p.y + g > canvas.dimensions.height) continue;
        if (rest.some((o) => o._source.x < p.x + g && p.x < o._source.x + (o.width ?? 1) * g
          && o._source.y < p.y + g && p.y < o._source.y + (o.height ?? 1) * g)) continue;
        if (["move", "sight"].some((type) => CONFIG.Canvas.polygonBackends[type]
          .testCollision(centre(at), centre(p), { type, mode: "any" }))) continue;
        return p;
      }
      return null;`);
    if (!spot) return false;
    await ctx.call("move-token", { tokenId: foe.id, x: spot.x, y: spot.y, elevation: 0 }).catch(() => null);
    await h.pause(1200);
    const now = await ctx.position(foe);
    return now.x === spot.x && now.y === spot.y;
  };

  // One attack of the foe on the caster; the mode of its attack roll (1 Advantage, 0 normal, -1 Disadvantage), or null.
  const attackIds = () => h.script(`return game.messages.contents
    .filter((m) => m.type === "attack" && m.speaker?.token === ${JSON.stringify(foe.id)}).map((m) => m.id);`);
  const strike = async (weapon) => {
    await h.setHp(caster, 100);
    const before = new Set(await attackIds());
    await h.use({ caster: foe, itemId: weapon.itemId, activityId: weapon.activityId, targets: [caster], consume: false });
    await h.pause(1500);
    const fresh = (await attackIds()).filter((id) => !before.has(id));
    if (!fresh.length) return null;
    return h.script(`return game.messages.get(${JSON.stringify(fresh.at(-1))})?.rolls?.[0]?.options?.advantageMode ?? null;`);
  };

  // The caster's concentration on the lent spell.
  const concentration = async () => (await h.effectsFrom(caster, itemId))
    .filter((e) => !e.disabled && ((e.statuses ?? []).includes("concentrating") || /concentr/i.test(e.name ?? "")));
  // The cube is laid over the foe's square; the cast begins the caster's concentration on the spell.
  const cast = async () => {
    await h.setHp(foe, 100);
    const done = await h.use({ caster, itemId, activityId: CUBE, targets: [foe], consume: false,
      area: { shape: "rectangle", ...(await ctx.box(foe)) } });
    const regionId = done.used?.regionId ?? null;
    if (regionId) ctx.restore(() => ctx.call("delete-scene-object", { type: "Region", objectId: regionId }).catch(() => {}));
    return h.until(async () => (await concentration()).length > 0, 10);
  };
  // A natural 20 can still wound the caster and end its concentration: the spell is cast again before a check that needs it.
  const concentrating = async () => ((await concentration()).length > 0) || cast();

  if (!(await placeFoe(4))) { h.expect(false, "no free square four squares from the caster for the foe"); return; }

  const before = await strike(ranged);
  h.log(`before the cast: ranged attack mode ${before}`);
  h.expect(before === 0, "check 1: before the cast, the foe's ranged weapon attack on the caster is rolled normally");

  if (!(await cast())) { h.expect(false, "the cast began no concentration on the spell"); return; }
  if (!(await placeFoe(4))) { h.expect(false, "the foe could not be put back at range"); return; }
  const during = await strike(ranged);
  h.log(`while concentrating: ranged attack mode ${during}`);
  h.expect(during === -1, "check 2: while the caster concentrates on the spell, that ranged weapon attack has Disadvantage");

  if (!(await concentrating())) { h.expect(false, "the concentration on the spell could not be restored"); return; }
  if (!(await placeFoe(1))) { h.expect(false, "no free square beside the caster for the foe"); return; }
  const melee = await strike(SCIMITAR);
  h.log(`while concentrating, beside the caster: melee attack mode ${melee}`);
  h.expect(melee === 0, "check 3: the foe's melee weapon attack on the concentrating caster is rolled normally");

  // The concentration is ended: the rule's condition no longer holds.
  const doc = await h.documentOf(caster);
  for (const e of await concentration()) {
    await ctx.call("remove-embedded-effect", { ...doc.target, effectId: e._id ?? e.id }).catch(() => {});
  }
  const ended = await h.until(async () => (await concentration()).length === 0, 10);
  if (!ended) { h.expect(false, "the concentration on the spell could not be ended"); return; }
  if (!(await placeFoe(4))) { h.expect(false, "the foe could not be put back at range"); return; }
  const after = await strike(ranged);
  h.log(`concentration ended: ranged attack mode ${after}`);
  h.expect(after === 0, "check 4: once the concentration has ended, the ranged weapon attack is rolled normally again");
});
