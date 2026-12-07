// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import(
  "./xmm-monster-cyclops-oracle-reaction-portent.json", { with: { type: "json" } })).default;
// The monster is placed from its actor (Compendium.dnd-monster-manual.actors.Actor.mmCyclopsOracle0); its own item is
// Compendium.dnd-monster-manual.actors.Actor.mmCyclopsOracle0.Item.mmPortent0000000, read on the placed actor by that id.
const CREATURE = "mmCyclopsOracle0";
const ITEM = "mmPortent0000000";
const ACTIVITY = "4pPRsHy9QaQvVgqt";
const ALLY = "mmBanditCaptain0";
const FOE = "mmBanditCaptain0";
const SCIMITAR = { itemId: "w3cX0piuU875Hc2M", activityId: "YOx3cikY6oPu6Ojh" };

// covers: an ally of the oracle misses an attack; the oracle is offered its d20, takes it, and the better die is kept.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const cast = await h.cast({ oracle: CREATURE, ally: ALLY }, { near: "Cible lointaine", disposition: -1 });
  const oracle = cast?.oracle;
  const ally = cast?.ally;
  const others = (oracle && ally) ? await h.cast({ foe: FOE }, { near: "Lanceur", disposition: 1 }) : null;
  const foe = others?.foe;
  if (!oracle || !ally || !foe) { h.expect(false, "the creatures could not be placed"); return; }
  await h.pause(1000);
  const carries = await h.script(`const i = ${h.actorOf(oracle)}?.items.get(${JSON.stringify(ITEM)});
    return !!i?.system.activities.get(${JSON.stringify(ACTIVITY)});`);
  if (!carries) { h.expect(false, "the placed oracle does not carry its own Portent item"); return; }
  // The foe on a free square beside the ally, with no wall in between.
  const beside = await h.script(`const g = canvas.scene.grid.size;
    const t = canvas.scene.tokens.get(${JSON.stringify(ally.id)});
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
  if (!beside) { h.expect(false, "no free square beside the ally"); return; }
  await ctx.call("move-token", { tokenId: foe.id, x: beside.x, y: beside.y, elevation: 0 });
  await h.pause(1000);
  const lucky = (since) => h.script(`return game.messages.contents
    .filter((m) => m.timestamp >= ${Number(since) || 0} && m.flags?.["dnd5e-combat"]?.rollBonus?.luck
      && m.speaker?.token === ${JSON.stringify(oracle.id)})
    .map((m) => ({ ...m.flags["dnd5e-combat"].rollBonus.luck, added: m.flags["dnd5e-combat"].rollBonus.added }));`);

  // The ally strikes the foe until one swing misses and the oracle is asked: the oracle's die is taken (the second option).
  // The attack's d20 is random: the swing is repeated, the miss is what is waited for.
  let seen = null;
  for (let n = 0; n < 30 && !seen; n++) {
    await h.setHp(foe, 80);
    const since = await h.script("return Date.now();");
    const mark = (await ctx.engineLog()).length;
    const running = ctx.use({ tokenId: ally.id, ...SCIMITAR, targetTokenIds: [foe.id], consume: false })
      .catch((e) => ({ error: e.message }));
    let offered = null;
    for (const stop = Date.now() + 25000; !offered && Date.now() < stop;) {
      const r = await ctx.call("list-dialogs", { dialogsOnly: true, waitMs: 800 }).catch(() => null);
      const open = (r?.windows ?? []).find((w) => (w.title ?? "").includes(oracle.name)
        && (w.buttons ?? []).length === 2) ?? null;
      if (open) {
        // The engine's question lists "keep" first and "take the die" second.
        const take = open.buttons[1];
        offered = { title: open.title, buttons: open.buttons.map((b) => b.label) };
        await ctx.call("answer-dialog", { id: open.id, button: take.action ?? take.label }).catch(() => {});
      } else if ((await ctx.engineLog()).slice(mark).some((l) => /: (hit|miss)|action resolved/.test(l))) {
        await h.pause(2500);
        const last = await ctx.call("list-dialogs", { dialogsOnly: true, waitMs: 800 }).catch(() => null);
        if (!(last?.windows ?? []).some((w) => (w.title ?? "").includes(oracle.name))) break;
      }
    }
    await running;
    await h.pause(3000);
    if (!offered) continue;
    seen = { tries: n + 1, offered, cards: await lucky(since) };
  }
  h.log(`the oracle's offer and its card: ${JSON.stringify(seen)?.slice(0, 700)}`);
  h.expect(!!seen, "check 1: an ally's missed attack offers the oracle its Portent die");
  const card = seen?.cards?.[0] ?? null;
  h.expect(!!card && Number.isInteger(card.old) && Number.isInteger(card.new) && card.new >= 1 && card.new <= 20,
    "check 2: taken, a fresh d20 is rolled for the oracle against the ally's die");
  h.expect(!!card && card.added === Math.max(0, card.new - card.old),
    "check 3: the better of the two dice stands for the ally's roll");
});
