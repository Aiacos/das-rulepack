// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./tce-monster-steel-defender-reaction-deflect-attack.json", { with: { type: "json" } })).default;
// The monster is placed from its compendium actor; the feature is its own embedded item (the id at the end of the item uuid
// Compendium.dnd-tashas-cauldron.tcoe-actors.Actor.tcoeSmithSteelDe.Item.NfC9HJrj1kIymWH2), offered by the engine's window.
const CREATURE = ["Compendium.dnd-tashas-cauldron.tcoe-actors.Actor.tcoeSmithSteelDe", "tcoeSmithSteelDe"];
const ALLY = "mmBerserker00000";
const FOE = "mmBanditCaptain0";
const SCIMITAR = { itemId: "w3cX0piuU875Hc2M", activityId: "YOx3cikY6oPu6Ojh" };
const OFFER = /Deflect Attack/i;
// A free square beside a token, with no wall in between.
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

// covers: a foe beside the defender attacking the defender itself opens no Deflect Attack offer; attacking an ally of the
// defender, it does, and the defender taking it gives that attack roll Disadvantage.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const cast = await h.cast({ defender: CREATURE, ally: ALLY }, { near: "Cible lointaine", disposition: 1 });
  const defender = cast?.defender;
  const ally = cast?.ally;
  const others = defender && ally ? await h.cast({ foe: FOE }, { near: "Lanceur", disposition: -1 }) : null;
  const foe = others?.foe;
  if (!defender || !ally || !foe) { h.expect(false, "the creatures could not be placed"); return; }
  await h.pause(1000);
  // The foe beside the defender, the ally beside the foe.
  const foeAt = await h.script(BESIDE(defender.id, foe.id));
  if (!foeAt) { h.expect(false, "no free square beside the defender"); return; }
  await ctx.call("move-token", { tokenId: foe.id, x: foeAt.x, y: foeAt.y, elevation: 0 });
  await h.pause(1000);
  const allyAt = await h.script(BESIDE(foe.id, ally.id));
  if (!allyAt) { h.expect(false, "no free square beside the foe"); return; }
  await ctx.call("move-token", { tokenId: ally.id, x: allyAt.x, y: allyAt.y, elevation: 0 });
  await h.pause(1000);
  // Everyone is asked for their reaction during the run, then the setting is put back.
  const asked = await ctx.engine("setting", { key: "reactionPrompts", value: "ask" });
  ctx.restore(() => ctx.engine("setting", { key: "reactionPrompts", value: asked?.before ?? "level" }).catch(() => {}));
  // The mode of the last attack roll a token made (1, 0, -1).
  const lastMode = (token) => h.script(`const m = game.messages.contents
    .filter((x) => x.type === "attack" && x.speaker?.token === ${JSON.stringify(token.id)}).at(-1);
    return m?.rolls?.[0]?.options?.advantageMode ?? null;`);

  // One scimitar attack of the foe with reaction windows open: the Deflect Attack offer is taken when `take`, any other window is
  // declined. What was offered, the engine's lines, and the attack roll's mode.
  const attack = async (target, take) => {
    // The official defender's hit points depend on its maker (2 on the bare statblock): one hit would kill it and no reaction
    // could follow. The maximum is raised to 80 for the run; the token is temporary.
    await h.script(`await ${h.actorOf(target)}.update({ "system.attributes.hp.max": 80 }); return true;`);
    await h.script(`await ${h.actorOf(defender)}.update({ "system.attributes.hp.max": 80, "system.attributes.hp.value": 80 }); return true;`);
    await h.setHp(target, 80);
    const mark = (await ctx.engineLog()).length;
    // The scenario tool silences every reaction by default: this use lets them open.
    const running = ctx.use({ tokenId: foe.id, ...SCIMITAR, targetTokenIds: [target.id], consume: false,
      usageConfig: { "dnd5e-combat": { autoReact: false } } }).catch((e) => ({ error: e.message }));
    let offered = false;
    let taken = false;
    for (const stop = Date.now() + 25000; Date.now() < stop;) {
      const r = await ctx.call("list-dialogs", { dialogsOnly: true, waitMs: 800 }).catch(() => null);
      const open = (r?.windows ?? [])[0] ?? null;
      if (open) {
        const offer = (open.buttons ?? []).find((b) => OFFER.test(b.label ?? "")) ?? null;
        if (offer) offered = true;
        const pick = offer && take ? offer.action ?? offer.label : "none";
        await ctx.call("answer-dialog", { id: open.id, button: pick }).catch(() => {});
        if (offer && take) taken = true;
      } else if ((await ctx.engineLog()).slice(mark).some((l) => /: miss|: hit|action resolved/.test(l))) {
        await h.pause(2500);
        const last = await ctx.call("list-dialogs", { dialogsOnly: true, waitMs: 800 }).catch(() => null);
        if (!(last?.windows ?? []).length) break;
      }
    }
    await running;
    await h.pause(2500);
    const lines = (await ctx.engineLog()).slice(mark).map((l) => l.replace(/^dnd5e-combat \| /, "").slice(0, 160));
    return { offered, taken, mode: await lastMode(foe), deflected: lines.some((l) => /reacts before .*Deflect Attack.*\(Disadvantage\)/.test(l)),
      lines: lines.filter((l) => /react|hit|miss/i.test(l)) };
  };

  // The foe attacks the defender itself: no offer.
  const self = await attack(defender, false);
  h.log(`the foe attacks the defender: ${JSON.stringify(self).slice(0, 600)}`);
  h.expect(!self.offered && self.mode === 0, "check 1: an attack on the defender itself opens no Deflect Attack offer");

  // The foe attacks the defender's ally: the offer comes, is taken, and the roll has Disadvantage.
  const other = await attack(ally, true);
  h.log(`the foe attacks the ally: ${JSON.stringify(other).slice(0, 600)}`);
  h.expect(other.taken && other.deflected, "check 2: an attack on an ally beside it offers the defender Deflect Attack, and it is taken");
  h.expect(other.mode === -1, "check 3: that attack roll is made with Disadvantage");
});
