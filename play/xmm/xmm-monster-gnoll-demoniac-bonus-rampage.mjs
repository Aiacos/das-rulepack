// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import(
  "./xmm-monster-gnoll-demoniac-bonus-rampage.json", { with: { type: "json" } })).default;
// The gnoll demoniac placed from its compendium actor (Compendium.dnd-monster-manual.actors.Actor.mmGnollDemoniac0), as the played
// monster scenarios do; the feature is its own embedded item (the id at the end of the item uuid), read on the placed actor.
const CREATURE = "mmGnollDemoniac0";
const ITEM = "mmRampage0000000";
const FOE = "mmBanditCaptain0";
const OFFER = /Rampage/i;
// covers: a weapon blow that hurts a foe not Bloodied opens no offer of the feature; one that hurts a foe already Bloodied
// offers it, and taking it spends one daily use, the gnoll demoniac's Bonus Action, and adds half its Speed of movement.

// A page script: the gnoll's Abyssal Strike (else any melee weapon with an attack activity), or null.
const WEAPON = (tokenId) => `const actor = canvas.scene.tokens.get(${JSON.stringify(tokenId)})?.actor;
  const armed = (actor?.items ?? []).filter((i) => (i.type === "weapon") && i.system.activities.some((a) => a.type === "attack"));
  const w = armed.find((i) => /abyssal\\s*strike/i.test(i.name)) ?? armed.find((i) => i.system.activities.some((a) => (a.type === "attack") && (a.attack?.type?.value === "melee"))) ?? null;
  const a = w?.system.activities.find((x) => x.type === "attack");
  return w && a ? { itemId: w.id, activityId: a.id } : null;`;
// A page script: a free square touching a token's footprint (any size), clear of every other token, walls and sight blockers.
const BESIDE = (id, me) => `const g = canvas.scene.grid.size; const t = canvas.scene.tokens.get(${JSON.stringify(id)});
  const at = { x: t._source.x, y: t._source.y }; const n = Math.max(1, Math.round(t.width ?? 1));
  const rest = canvas.scene.tokens.contents.filter((o) => o.id !== ${JSON.stringify(me)});
  const centre = (p) => ({ x: p.x + g / 2, y: p.y + g / 2 });
  const ring = [];
  for (let i = -1; i <= n; i++) for (let j = -1; j <= n; j++) if (i === -1 || j === -1 || i === n || j === n) ring.push([i, j]);
  for (const [dx, dy] of ring) {
    const c = { x: at.x + dx * g, y: at.y + dy * g };
    if (c.x < canvas.scene.dimensions.sceneRect.x || c.y < canvas.scene.dimensions.sceneRect.y) continue;
    if (rest.some((o) => o._source.x < c.x + g && c.x < o._source.x + (o.width ?? 1) * g
      && o._source.y < c.y + g && c.y < o._source.y + (o.height ?? 1) * g)) continue;
    const near = { x: at.x + Math.min(Math.max(dx, 0), n - 1) * g, y: at.y + Math.min(Math.max(dy, 0), n - 1) * g };
    if (["move", "sight"].some((type) => CONFIG.Canvas.polygonBackends[type]
      .testCollision(centre(near), centre(c), { type, mode: "any" }))) continue;
    return c;
  }
  return null;`;

export default handWritten(json, async (h) => {
  const { ctx } = h;
  const cast = await h.cast({ creature: CREATURE }, { near: "Lanceur", disposition: 1 });
  const creature = cast?.creature;
  const others = creature ? await h.cast({ foe: FOE }, { near: "Cible", disposition: -1 }) : null;
  const foe = others?.foe;
  if (!creature || !foe) { h.expect(false, "the creatures could not be placed"); return; }
  await h.pause(1000);
  const spot = await h.script(BESIDE(creature.id, foe.id));
  const weapon = await h.script(WEAPON(creature.id));
  if (!spot || !weapon) { h.expect(false, `no free square beside the gnoll demoniac (${!!spot}) or no melee weapon (${!!weapon})`); return; }
  await ctx.call("move-token", { tokenId: foe.id, x: spot.x, y: spot.y, elevation: 0 });
  await h.pause(1000);
  const max = Number(await h.script(`return ${h.actorOf(foe)}?.system.attributes.hp.max ?? null;`));
  const walk = Number(await h.script(`return ${h.actorOf(creature)}?.system.attributes.movement.walk ?? null;`));
  const spent = () => h.script(`return ${h.actorOf(creature)}?.items.get(${JSON.stringify(ITEM)})?.system.uses.spent ?? null;`);
  // Everyone is asked for their reaction during the run, then the setting is put back.
  const asked = await ctx.engine("setting", { key: "reactionPrompts", value: "ask" });
  ctx.restore(() => ctx.engine("setting", { key: "reactionPrompts", value: asked?.before ?? "level" }).catch(() => {}));
  // A combat with the gnoll demoniac first: it strikes on its own turn.
  await h.combat(creature, foe);
  await h.pause(800);

  // One blow on the foe at `hp` hit points, reactions let open: the feature's offer taken when it comes, "none" to any other.
  const struck = async (hp) => {
    await h.setHp(foe, hp);
    await h.pause(800);
    const mark = (await ctx.engineLog()).length;
    let offered = false;
    const running = ctx.use({ tokenId: creature.id, ...weapon, targetTokenIds: [foe.id], consume: false,
      usageConfig: { "dnd5e-combat": { autoReact: false } } }).catch((e) => ({ error: e.message }));
    for (const stop = Date.now() + 25000; Date.now() < stop;) {
      const r = await ctx.call("list-dialogs", { dialogsOnly: true, waitMs: 800 }).catch(() => null);
      const open = (r?.windows ?? [])[0] ?? null;
      if (open) {
        const offer = (open.buttons ?? []).find((b) => OFFER.test(b.label ?? "")) ?? null;
        if (offer) offered = true;
        await ctx.call("answer-dialog", { id: open.id, button: offer ? offer.action ?? offer.label : "none" }).catch(() => {});
      } else if ((await ctx.engineLog()).slice(mark).some((l) => /: miss|action resolved/.test(l))) {
        await h.pause(2500);
        const last = await ctx.call("list-dialogs", { dialogsOnly: true, waitMs: 800 }).catch(() => null);
        if (!(last?.windows ?? []).length) break;
      }
    }
    await running;
    await h.pause(2500);
    return { offered, lost: hp - (await h.hp(foe)) };
  };

  // A foe at full hit points: a blow that lands opens no offer of the feature.
  let healthy = null;
  for (let n = 0; n < 14 && !healthy; n++) {
    const done = await struck(max);
    if (done.lost > 0 || done.offered) healthy = { ...done, tries: n + 1 };
  }
  h.log(`foe at ${max} hit points: ${JSON.stringify(healthy)}, Rampage spent ${await spent()}`);
  h.expect(!!healthy && healthy.lost > 0 && !healthy.offered && (await spent()) === 0,
    "check 1: a blow on a foe that was not Bloodied opens no Rampage offer");

  // A foe already Bloodied (half its hit points): a blow that lands offers the feature, which is taken.
  const half = Math.floor(max / 2);
  await h.setHp(foe, half);
  const marked = await h.until(async () => { const v = await h.hp(foe); return v > 0 && v <= max / 2; }, 12);
  h.expect(marked, `check 2: the foe at ${half} of ${max} hit points carries Bloodied before the blow`);
  if (!marked) return;
  const before = await ctx.engine("budget", { tokenId: creature.id });
  let wounded = null;
  for (let n = 0; n < 14 && !wounded; n++) {
    const done = await struck(half);
    if (done.lost > 0 || done.offered) wounded = { ...done, tries: n + 1 };
  }
  await h.pause(1500);
  const after = await ctx.engine("budget", { tokenId: creature.id });
  const used = await spent();
  const moved = (Number(after?.bonusMove) || 0) - (Number(before?.bonusMove) || 0);
  h.log(`foe Bloodied: ${JSON.stringify(wounded)}, Rampage spent ${used}, bonus ${before?.bonus} -> ${after?.bonus},`
    + ` extra movement +${moved} (walk ${walk})`);
  h.expect(!!wounded?.offered, "check 3: a blow that hurts a foe already Bloodied offers Rampage");
  h.expect(used === 1, "check 4: taking the offer spends one of Rampage's daily uses");
  h.expect(before?.bonus === 1 && after?.bonus === 0 && moved > 0 && (!Number.isFinite(walk) || moved === walk / 2),
    "check 5: Rampage takes the gnoll demoniac's Bonus Action and adds half its Speed of movement");
});
