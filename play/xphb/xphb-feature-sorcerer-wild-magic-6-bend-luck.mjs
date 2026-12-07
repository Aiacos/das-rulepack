// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./xphb-feature-sorcerer-wild-magic-6-bend-luck.json", { with: { type: "json" } })).default;
const PACK = "Compendium.dnd-players-handbook.classes.Item";
const ITEM = `${PACK}.phbscrBendLuck00`;
// The Sorcery Points the reaction spends (its consumption names this feature by identifier).
const FONT = `${PACK}.phbscrFontOfMagi`;
const FOE = "mmBanditCaptain0";
const SCIMITAR = { itemId: "w3cX0piuU875Hc2M", activityId: "YOx3cikY6oPu6Ojh" };

// covers: a hostile attack hits the sorcerer, the Bend Luck reaction is offered and taken, a d4 is taken off the attack roll
// (the hit judged again) and one Sorcery Point is spent.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const caster = await h.caster();
  const foe = caster ? await h.target(FOE, "Lanceur") : null;
  if (!caster || !foe) { h.expect(false, "the creatures could not be placed"); return; }
  const actor = h.actorOf(caster);
  const itemId = await h.give(caster, ITEM);
  const fontId = await h.give(caster, FONT);
  await h.pause(1000);
  // Five points on the lent Font of Magic, whatever the caster's class levels: the reaction must be payable.
  const refill = () => h.script(`await ${actor}.items.get(${JSON.stringify(fontId)})
    ?.update({ "system.uses.max": "5", "system.uses.spent": 0 }); return true;`);
  const spent = () => h.script(`return ${actor}.items.get(${JSON.stringify(fontId)})?.system.uses.spent ?? null;`);
  await refill();

  // The foe on a free square beside the sorcerer, with no wall in between.
  const beside = await h.script(`const g = canvas.scene.grid.size;
    const t = canvas.scene.tokens.get(${JSON.stringify(caster.id)});
    const at = { x: t._source.x, y: t._source.y }; const me = ${JSON.stringify(foe.id)};
    const rest = canvas.scene.tokens.contents.filter((o) => o.id !== me && o.id !== t.id);
    const centre = (p) => ({ x: p.x + g / 2, y: p.y + g / 2 });
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const c = { x: at.x + dx * g, y: at.y + dy * g };
      if (rest.some((o) => o._source.x < c.x + g && c.x < o._source.x + (o.width ?? 1) * g
        && o._source.y < c.y + g && c.y < o._source.y + (o.height ?? 1) * g)) continue;
      if (["move", "sight"].some((type) => CONFIG.Canvas.polygonBackends[type]
        .testCollision(centre(at), centre(c), { type, mode: "any" }))) continue;
      return c;
    }
    return null;`);
  if (!beside) { h.expect(false, "no free square beside the sorcerer"); return; }
  await ctx.call("move-token", { tokenId: foe.id, x: beside.x, y: beside.y, elevation: 0 });
  await h.pause(1000);
  // Everyone is asked for their reaction during the run, then the setting is put back.
  const asked = await ctx.engine("setting", { key: "reactionPrompts", value: "ask" });
  ctx.restore(() => ctx.engine("setting", { key: "reactionPrompts", value: asked?.before ?? "level" }).catch(() => {}));

  // The foe strikes until a hit opens the sorcerer's window with Bend Luck in it: the offer is taken.
  let seen = null;
  for (let n = 0; n < 30 && !seen; n++) {
    await h.setHp(caster, 80);
    await refill();
    const mark = (await ctx.engineLog()).length;
    // The scenario tool silences every reaction by default: this use lets them open.
    const running = ctx.use({ tokenId: foe.id, ...SCIMITAR, targetTokenIds: [caster.id], consume: false,
      usageConfig: { "dnd5e-combat": { autoReact: false } } }).catch((e) => ({ error: e.message }));
    let taken = false;
    for (const stop = Date.now() + 25000; !taken && Date.now() < stop;) {
      const r = await ctx.call("list-dialogs", { dialogsOnly: true, waitMs: 800 }).catch(() => null);
      const open = (r?.windows ?? [])[0] ?? null;
      if (open) {
        const offer = (open.buttons ?? []).find((b) => /Bend Luck/i.test(b.label ?? "")) ?? null;
        const button = offer ? offer.action ?? offer.label : "none";
        await ctx.call("answer-dialog", { id: open.id, button }).catch(() => {});
        taken = !!offer;
      } else if ((await ctx.engineLog()).slice(mark).some((l) => /: miss|action resolved/.test(l))) {
        await h.pause(2500);
        const last = await ctx.call("list-dialogs", { dialogsOnly: true, waitMs: 800 }).catch(() => null);
        if (!(last?.windows ?? []).length) break;
      }
    }
    await running;
    await h.pause(3000);
    if (!taken) continue;
    const lines = (await ctx.engineLog()).slice(mark).map((l) => l.replace(/^dnd5e-combat \| /, "").slice(0, 160));
    seen = { tries: n + 1, lines: lines.filter((l) => /Bend Luck|AC \d+ -> \d+/i.test(l)), spent: await spent() };
  }
  h.log(`the reaction taken: ${JSON.stringify(seen)?.slice(0, 700)}`);
  const minus = seen?.lines.map((l) => /Bend Luck, -(\d+) to the attack roll/i.exec(l)).find(Boolean) ?? null;
  const raised = seen?.lines.map((l) => /AC (\d+) -> (\d+)/.exec(l)).find(Boolean) ?? null;
  const d = minus ? Number(minus[1]) : 0;
  h.expect(d >= 1 && d <= 4 && !!raised && Number(raised[2]) - Number(raised[1]) === d,
    "check 1: on a hit the sorcerer's Bend Luck takes a d4 off the attack roll and the hit is judged again");
  h.expect(!!seen && seen.spent === 1, "check 2: taking Bend Luck spends one Sorcery Point");
});
