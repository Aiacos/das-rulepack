// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./wow-species-troll-bloodied-frenzy.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.dnd-world-warcraft.origins.Item.wowsptBloodieFre";
// The item's own transferred effect (unconditional Advantage on attack rolls in the official data).
const EFFECT = "QtlWSr21GxUoat4k";
const CAPTAIN = "mmBanditCaptain0";
// The captain's scimitar (its item and attack activity on the cast creature), as other played scenarios use it.
const SCIMITAR = { itemId: "w3cX0piuU875Hc2M", activityId: "YOx3cikY6oPu6Ojh" };
// A free square beside a token, with no wall in between, other than the squares already taken.
const BESIDE = (id, me, taken) => `const g = canvas.scene.grid.size; const t = canvas.scene.tokens.get(${JSON.stringify(id)});
  const at = { x: t._source.x, y: t._source.y }; const taken = ${JSON.stringify(taken)};
  const rest = canvas.scene.tokens.contents.filter((o) => o.id !== ${JSON.stringify(me)} && o.id !== t.id);
  const centre = (p) => ({ x: p.x + g / 2, y: p.y + g / 2 });
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const c = { x: at.x + dx * g, y: at.y + dy * g };
    if (taken.some((o) => o.x === c.x && o.y === c.y)) continue;
    if (rest.some((o) => o._source.x < c.x + g && c.x < o._source.x + (o.width ?? 1) * g
      && o._source.y < c.y + g && c.y < o._source.y + (o.height ?? 1) * g)) continue;
    if (["move", "sight"].some((type) => CONFIG.Canvas.polygonBackends[type]
      .testCollision(centre(at), centre(c), { type, mode: "any" }))) continue;
    return c;
  }
  return null;`;
// The bearer's last attack roll message: its id and how it was rolled (0 normal, 1 with Advantage, -1 with Disadvantage).
const LAST_ATTACK = (tokenId) => `const m = game.messages.contents
  .filter((x) => x.type === "attack" && x.speaker?.token === ${JSON.stringify(tokenId)}).at(-1);
  const r = m?.rolls?.[0]; return { id: m?.id ?? null, mode: r?.options?.advantageMode ?? null };`;

// covers: the lent trait's always-on effect is switched off; at full hit points the bearer's attack is a plain roll, and
// once it is Bloodied its attack roll has Advantage.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  // A temporary bearer (a captain on the players' side) and a hostile captain placed beside it.
  const own = await h.cast({ bearer: CAPTAIN }, { near: "Cible lointaine", disposition: 1 });
  const bearer = own?.bearer;
  const others = bearer ? await h.cast({ foe: CAPTAIN }, { near: "Lanceur", disposition: -1 }) : null;
  const foe = others?.foe;
  if (!bearer || !foe) { h.expect(false, "the creatures could not be placed"); return; }
  const actor = h.actorOf(bearer);
  const itemId = await h.give(bearer, ITEM);
  await h.pause(1000);
  const foeAt = await h.script(BESIDE(bearer.id, foe.id, []));
  if (!foeAt) { h.expect(false, "no free square beside the bearer"); return; }
  await ctx.call("move-token", { tokenId: foe.id, x: foeAt.x, y: foeAt.y, elevation: 0 });
  await h.pause(1000);
  if (!(await h.combat(bearer, foe))) return;

  // The data fix runs on the game master's side when the item is created on the actor.
  const disabledOf = () => h.script(`return ${actor}.items.get(${JSON.stringify(itemId)})?.effects.get(${JSON.stringify(EFFECT)})?.disabled ?? null;`);
  const off = await h.until(async () => (await disabledOf()) === true, 16);
  h.expect(off, "check 1: the trait's unconditional Advantage effect is disabled on the lent item");

  // One scimitar attack on the foe; the attack roll it made.
  const attack = async () => {
    const before = await h.script(LAST_ATTACK(bearer.id));
    await h.setHp(foe, 200);
    const u = await ctx.use({ tokenId: bearer.id, ...SCIMITAR, targetTokenIds: [foe.id], consume: false });
    if (u?.usageMessageId) await ctx.settle(u.usageMessageId, { timeoutMs: 45000 }).catch(() => null);
    let roll = null;
    await h.until(async () => {
      roll = await h.script(LAST_ATTACK(bearer.id));
      return !!roll?.id && roll.id !== before?.id;
    }, 20);
    return (roll?.id && roll.id !== before?.id) ? roll : null;
  };

  // At full hit points: not Bloodied, a plain roll.
  const healthyBloodied = await h.hasStatus(bearer, "bloodied");
  const plain = await attack();
  h.log(`healthy: bloodied ${healthyBloodied}, roll ${JSON.stringify(plain)}`);
  h.expect(!healthyBloodied && plain?.mode === 0, "check 2: not Bloodied, the bearer's attack roll has no Advantage");

  // At half its hit points: dnd5e gives it the Bloodied status; the next attack roll has Advantage.
  const max = await h.script(`const hp = ${actor}.system.attributes.hp; return hp.effectiveMax ?? hp.max ?? null;`);
  if (!Number.isInteger(max)) { h.expect(false, "the bearer's hit points could not be read"); return; }
  await h.hpThroughActor(bearer, Math.floor(max / 2));
  const bloodied = await h.until(() => h.hasStatus(bearer, "bloodied"), 16);
  const frenzied = await attack();
  h.log(`bloodied ${bloodied} at ${Math.floor(max / 2)}/${max}, roll ${JSON.stringify(frenzied)}`);
  h.expect(bloodied && frenzied?.mode === 1, "check 3: Bloodied, the bearer's attack roll has Advantage");
});
