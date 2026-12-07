// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./frhof-feat-purple-dragon-commandant.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.dnd-heroes-faerun.options.Item.hofPurpleDragonC";
const FOE = "mmBanditCaptain0";

// A page script: the first item of the token's actor that carries an attack activity (the foe's weapon), or null.
const WEAPON = (tokenId) => `const actor = canvas.scene.tokens.get(${JSON.stringify(tokenId)})?.actor;
  const w = (actor?.items ?? []).find((i) => i.system.activities?.some?.((a) => a.type === "attack"));
  return w ? { id: w.id, name: w.name } : null;`;
// A page script: a copy of that item on the bearer's actor, for the bearer's own attack.
const LEND = (fromId, toId, itemId) => `const from = canvas.scene.tokens.get(${JSON.stringify(fromId)})?.actor;
  const to = canvas.scene.tokens.get(${JSON.stringify(toId)})?.actor;
  const src = from?.items.get(${JSON.stringify(itemId)});
  if (!src || !to) return null;
  const data = src.toObject(); delete data._id;
  const [made] = await to.createEmbeddedDocuments("Item", [data]);
  return made?.id ?? null;`;
const DROP = (toId, itemId) => `const to = canvas.scene.tokens.get(${JSON.stringify(toId)})?.actor;
  await to?.items.get(${JSON.stringify(itemId)})?.delete(); return true;`;
const NAME = (toId, itemId) => `return canvas.scene.tokens.get(${JSON.stringify(toId)})?.actor?.items.get(${JSON.stringify(itemId)})?.name ?? null;`;
const MAX_HP = (toId) => `return canvas.scene.tokens.get(${JSON.stringify(toId)})?.actor?.system.attributes.hp.max ?? null;`;

// covers: at full hit points the bearer's attack has no Advantage from the feat; brought to Bloodied it has; healed back to
// full, it has not again.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const bearer = await h.caster();
  const foe = await h.target(FOE);
  if (!bearer || !foe) { h.expect(false, "the creatures could not be placed"); return; }
  const featId = await h.give(bearer, ITEM);
  await h.pause(800);
  const featName = await h.script(NAME(bearer.id, featId));

  const weapon = await h.script(WEAPON(foe.id));
  if (!weapon) { h.expect(false, `the ${FOE} carries no attack: nothing could be checked`); return; }
  const lent = await h.script(LEND(foe.id, bearer.id, weapon.id));
  if (!lent) { h.expect(false, "the weapon could not be handed to the bearer"); return; }
  ctx.restore(() => h.script(DROP(bearer.id, lent)).catch(() => null));
  await h.pause(800);

  const max = Number(await h.script(MAX_HP(bearer.id)));
  if (!(max >= 4)) { h.expect(false, `the bearer's hit point maximum (${max}) cannot be halved`); return; }
  const fromFeat = (r) => (r?.advantage ?? []).some((x) => x === `content.${featName}`);
  const reasons = () => ctx.engine("attackReasons", { attackerId: bearer.id, targetId: foe.id, itemId: lent });

  // Full hit points: not Bloodied.
  await h.setHp(bearer, max);
  await h.until(async () => !(await h.hasStatus(bearer, "bloodied")), 10);
  const full = await reasons();
  h.log(`full hp (${max}): advantage ${JSON.stringify(full?.advantage ?? null)} ("${featName}")`);
  h.expect(!!featName && !!full && !fromFeat(full), "check 1: at full hit points the attack has no Advantage from the feat");

  // A third of the maximum: dnd5e marks the bearer Bloodied, and the feat gives Advantage.
  await h.setHp(bearer, Math.max(1, Math.floor(max / 3)));
  const bloodied = await h.until(() => h.hasStatus(bearer, "bloodied"), 16);
  const low = await reasons();
  h.log(`bloodied ${bloodied}: advantage ${JSON.stringify(low?.advantage ?? null)}`);
  h.expect(bloodied && fromFeat(low), "check 2: Bloodied, the bearer's attack has Advantage from the feat");

  // Healed back to full: the status goes, and the Advantage with it.
  await h.setHp(bearer, max);
  const cleared = await h.until(async () => !(await h.hasStatus(bearer, "bloodied")), 16);
  const healed = await reasons();
  h.log(`healed, bloodied cleared ${cleared}: advantage ${JSON.stringify(healed?.advantage ?? null)}`);
  h.expect(cleared && !!healed && !fromFeat(healed), "check 3: healed to full, the Advantage from the feat is gone");
});
