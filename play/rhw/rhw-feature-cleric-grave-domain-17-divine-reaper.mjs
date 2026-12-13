// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./rhw-feature-cleric-grave-domain-17-divine-reaper.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.dnd-ravenloft-horrors-within.options.Item.rhwCSDivineRea8I";
const KEEPER = "pUr8uamxX6DHwfFE";
const FOE = "mmBanditCaptain0";
const LEVELS = 17;
// The cleric class of an installed compendium, found by its identifier (the Player's Handbook's first).
const FIND_CLERIC = `const packs = game.packs.filter((p) => p.documentName === "Item")
    .sort((a, b) => Number(b.collection.startsWith("dnd-players-handbook")) - Number(a.collection.startsWith("dnd-players-handbook")));
  for (const pack of packs) {
    const index = await pack.getIndex({ fields: ["system.identifier"] });
    const hit = index.find((e) => e.type === "class" && e.system?.identifier === "cleric");
    if (hit) return hit.uuid;
  } return null;`;

// covers: a hostile creature within 60 feet of the cleric drops to 0; the free window offers the heal, taken it heals the
// cleric by twice the cleric level and spends the feature's one use; a second drop offers nothing.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const cleric = await h.caster();
  const foe = await h.target(FOE);
  if (!cleric || !foe) return;
  const actor = h.actorOf(cleric);
  const clericClass = await h.script(FIND_CLERIC);
  if (clericClass) await ctx.ensureItem(cleric, clericClass, { system: { levels: LEVELS } });
  const itemId = await h.give(cleric, ITEM);
  await h.pause(1500);
  const state = () => h.script(`const a = ${actor}; const i = a?.items.get(${JSON.stringify(itemId)});
    const k = i?.system.activities.get(${JSON.stringify(KEEPER)});
    return { name: i?.name ?? null, spent: i?.system.uses.spent ?? null, max: i?.system.uses.max ?? null,
      consumes: (k?.consumption?.targets ?? []).map((t) => t.type + ":" + t.value),
      levels: a?.getRollData()?.classes?.cleric?.levels ?? 0, hp: a?.system.attributes.hp.value ?? null };`);
  const first = await state();
  const feet = await h.script(`const a = canvas.tokens.get(${JSON.stringify(cleric.id)}), b = canvas.tokens.get(${JSON.stringify(foe.id)});
    return canvas.grid.measurePath([a.center, b.center]).distance;`);
  h.log(`cleric class ${clericClass}; item ${JSON.stringify(first)}; distance cleric-foe ${feet} ft`);

  // Everyone is asked for their reaction during the run, then the setting is put back.
  const asked = await ctx.engine("setting", { key: "reactionPrompts", value: "ask" });
  ctx.restore(() => ctx.engine("setting", { key: "reactionPrompts", value: asked?.before ?? "level" }).catch(() => {}));
  await h.setHp(cleric, 1);
  await h.setHp(foe, 30);
  await h.pause(1000);

  const drop = () => h.script(`await canvas.scene.tokens.get(${JSON.stringify(foe.id)}).actor
    .update({ "system.attributes.hp.value": 0 }); return true;`);
  // Watches the windows for `ms`: the one whose button names the feature is answered (`take`: the feature, else "none");
  // any other window (a roll's configuration) is rolled as it stands. Hands back whether the feature was offered.
  const watch = async (take, ms, done = async () => false) => {
    const seen = [];
    let offered = false;
    for (const stop = Date.now() + ms; Date.now() < stop;) {
      const r = await ctx.call("list-dialogs", { dialogsOnly: true, excludeIds: seen, waitMs: 800, details: true }).catch(() => null);
      for (const d of r?.windows ?? []) {
        seen.push(d.id);
        const buttons = d.buttons ?? [];
        const labels = buttons.map((b) => `${b.action}:${b.label}`);
        const feature = buttons.find((b) => first.name && String(b.label ?? "").includes(first.name));
        if (feature) {
          offered = true;
          const button = take ? feature.action ?? feature.label : "none";
          h.log(`window "${d.title ?? ""}" [${labels.join(", ")}] -> ${button}`);
          await ctx.call("answer-dialog", { id: d.id, button }).catch(() => {});
          continue;
        }
        const roll = buttons.find((b) => ["normal", "roll"].includes(b.action));
        h.log(`another window "${d.title ?? ""}" [${labels.join(", ")}]${roll ? ` -> ${roll.action}` : ""}`);
        if (roll) await ctx.call("answer-dialog", { id: d.id, button: roll.action }).catch(() => {});
      }
      if (offered && (await done())) break;
    }
    return offered;
  };

  // First drop: the heal is offered and taken.
  await drop();
  const healed = async () => (await state()).spent === 1 && Number((await state()).hp) > 1;
  const offered = await watch(true, 20000, healed);
  await h.until(healed, 12);
  const after = await state();
  h.log(`after the first drop: ${JSON.stringify(after)}`);
  h.expect(offered, "check 1: a hostile creature dropping to 0 within 60 feet offers the cleric the feature's heal");
  h.expect(after.spent === 1 && Number(after.hp) === 1 + 2 * Number(after.levels),
    "check 2: taken, it heals the cleric by twice the cleric level and spends the feature's one use");

  // Second drop, the use spent: nothing is offered.
  await h.setHp(foe, 30);
  await h.pause(1500);
  await drop();
  const again = await watch(false, 8000);
  h.log(`after the second drop: ${JSON.stringify(await state())}, offered again: ${again}`);
  h.expect(!again, "check 3: with its use spent, a second drop offers the heal no more");
});
