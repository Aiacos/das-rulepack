// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./wow-species-goblin-fury-of-the-small.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.dnd-world-warcraft.origins.Item.wowsptFurySmall0";
const FURY = "6YtFBetbUYWlL1Ud";
const FIRE_BOLT = "Compendium.dnd-players-handbook.spells.Item.phbsplFireBolt00";
const BOLT_ATTACK = "23hcoYMwc0GUIB6V";
const FOE = "mmBanditCaptain0";

// The engine's on-hit window (its optional bonus boxes): every box ticked when `take`, then the strike button pressed.
// Returns the names of the boxes it offered, or null when no such window is open.
const PICK = (take) => `const boxes = [...document.querySelectorAll('.das-hit-options input[name^="bonus-"]')];
  if (!boxes.length) return null;
  const win = boxes[0].closest("dialog, .application");
  const button = win?.querySelector('button[data-action="strike"]');
  if (!button) return null;
  for (const b of boxes) b.checked = ${take ? "true" : "false"};
  const names = boxes.map((b) => b.name);
  button.click();
  return names;`;

// covers: a Medium bearer hitting a Medium foe is offered nothing; made Small, its hit on the same foe is offered the trait,
// which adds the Proficiency Bonus as fire and spends the activity's use; a second hit that turn gets no offer.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const bearer = await h.caster();
  const foe = await h.target(FOE);
  if (!bearer || !foe) { h.expect(false, "the creatures could not be placed"); return; }
  const actor = h.actorOf(bearer);
  const itemId = await h.give(bearer, ITEM);
  const boltId = await h.give(bearer, FIRE_BOLT, { spell: true });
  await h.pause(1000);

  // The bearer's size is set for the run and put back at the end.
  const size = await h.script(`return ${actor}?.system.traits.size ?? "med";`);
  ctx.restore(() => h.script(`await ${actor}.update({ "system.traits.size": ${JSON.stringify(String(size || "med"))} }); return true;`)
    .catch(() => {}));
  const setSize = (s) => h.script(`await ${actor}.update({ "system.traits.size": ${JSON.stringify(s)} }); return true;`);
  const foeSize = await h.script(`return ${h.actorOf(foe)}?.system.traits.size ?? null;`);
  // fix (wow-fix lot 3): `getRollData().prof` is a dnd5e Proficiency object, which comes back from the page as a plain object
  // (Number() of it is NaN, so 0 was logged while the engine added +4). The number is read on the page, from the attribute itself.
  const prof = Number(await h.script(`const a = ${actor};
    return Number(a?.system.attributes.prof ?? a?.getRollData()?.prof?.flat ?? NaN);`)) || 0;
  h.log(`foe size ${foeSize}, bearer proficiency ${prof}`);

  const spent = () => h.script(`return Number(${actor}.items.get(${JSON.stringify(itemId)})?.system.activities
    .get(${JSON.stringify(FURY)})?.uses.spent) || 0;`);
  const refill = () => h.script(`const i = ${actor}.items.get(${JSON.stringify(itemId)});
    await i?.update({ "system.uses.spent": 0 });
    await i?.system.activities.get(${JSON.stringify(FURY)})?.update({ "uses.spent": 0 }); return true;`);
  if (!(await h.combat(bearer, foe))) return;

  // Fire Bolt at the foe until it hits; the on-hit window answered while the use runs (`take`: every box ticked).
  const strike = async (take) => {
    for (let n = 0; n < 20; n++) {
      await h.setHp(foe, 100);
      const mark = (await ctx.engineLog()).length;
      let finished = false;
      const settled = ctx.use({ tokenId: bearer.id, itemId: boltId, activityId: BOLT_ATTACK, targetTokenIds: [foe.id], consume: false })
        .then(async (u) => ({ u, r: u?.usageMessageId ? await ctx.settle(u.usageMessageId).catch(() => null) : null }))
        .catch((e) => ({ u: { error: String(e?.message ?? e) }, r: null }))
        .finally(() => { finished = true; });
      let offered = null;
      while (!finished) {
        if (!offered) offered = (await h.script(PICK(take))) ?? null;
        await h.pause(400);
      }
      const { u, r } = await settled;
      if (!u?.usageMessageId) throw new Error(`the cast of activity ${BOLT_ATTACK} was refused (${u?.reason ?? u?.error ?? "no usage message"})`);
      const t = (r?.targets ?? []).find((x) => String(x?.token ?? "").endsWith(`.Token.${foe.id}`)) ?? null;
      if (t?.hit !== true) continue;
      await h.pause(1500);
      const lines = (await ctx.engineLog()).slice(mark).map((l) => l.replace(/^dnd5e-combat \| /, "").slice(0, 160))
        .filter((l) => /bonus damage/i.test(l));
      return { tries: n + 1, offered, lines };
    }
    return null;
  };
  const furyOffered = (s) => (s?.offered ?? []).some((x) => /fury/i.test(x));
  const furyAdded = (s) => (s?.lines ?? []).some((l) => /fury/i.test(l) && new RegExp(`\\+${prof} fire`).test(l));

  // 1. The bearer Medium, the foe Medium: not bigger, so nothing is offered or added.
  await setSize("med");
  await refill();
  await h.pause(500);
  const even = await strike(true);
  h.log(`same size: ${JSON.stringify(even)?.slice(0, 600)}`);
  h.expect(!!even && !furyOffered(even) && !furyAdded(even), "check 1: against a foe of the same size the trait is not offered");

  // 2. The bearer Small: the foe is bigger, the trait is offered and taken.
  await setSize("sm");
  await refill();
  await h.pause(500);
  const before = await spent();
  const first = await strike(true);
  let after = before;
  await h.until(async () => (after = await spent()) !== before, 12);
  h.log(`bigger foe: ${JSON.stringify(first)?.slice(0, 600)}; activity uses spent ${before} -> ${after}`);
  h.expect(!!first && furyOffered(first) && furyAdded(first) && prof > 0,
    `check 2: against a bigger foe the trait is offered and, taken, adds ${prof} damage of the bolt's own type (fire)`);
  h.expect(after === before + 1, "check 3: taking it spends the activity's use");

  // 3. The same turn, uses refilled: a second hit is offered nothing.
  await refill();
  await h.pause(500);
  const second = await strike(true);
  h.log(`second hit, same turn: ${JSON.stringify(second)?.slice(0, 600)}`);
  h.expect(!!second && !furyOffered(second) && !furyAdded(second), "check 4: a second hit in the same turn gets no offer");
});
