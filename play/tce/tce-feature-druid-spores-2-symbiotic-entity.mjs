// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./tce-feature-druid-spores-2-symbiotic-entity.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.dnd-tashas-cauldron.tcoe-character-options.Item.tcoespoSymbiotic";
const AWAKEN = "lwm35FEYjOwLACnF";
const EFFECT = "y1J6C3h8wmZ7YG67";

// covers: the spores awakened, the feature's effect is on the druid; losing some temporary hit points keeps it, losing the
// last of them ends it.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const druid = await h.caster();
  if (!druid) { h.expect(false, "the caster could not be placed"); return; }
  const actor = h.actorOf(druid);

  // The heal's formula reads the druid level: a druid class of two levels is made for the run (removed at the end).
  const cls = await h.script(`const [it] = await ${actor}.createEmbeddedDocuments("Item", [{ name: "Test Druid (spores)",
    type: "class", system: { identifier: "druid", levels: 2 } }]); return it?.id ?? null;`);
  if (cls) ctx.restore(() => h.script(`await ${actor}.items.get(${JSON.stringify(cls)})?.delete(); return true;`).catch(() => {}));

  const itemId = await h.give(druid, ITEM);
  await h.pause(1000);

  // Temporary hit points: 0 for the run, put back after.
  const temp = () => h.script(`return Number(${actor}?.system.attributes.hp.temp) || 0;`);
  const setTemp = (n) => h.script(`await ${actor}.update({ "system.attributes.hp.temp": ${Number(n)} }); return true;`);
  const was = await temp();
  ctx.restore(() => setTemp(was).catch(() => null));
  await setTemp(0);
  await h.pause(800);

  // The item's own effect name, read from the lent item: the copy the use places carries it.
  const name = await h.script(`return ${actor}.items.get(${JSON.stringify(itemId)})?.effects
    .get(${JSON.stringify(EFFECT)})?.name ?? null;`);
  const placed = await h.fresh(druid);
  const spores = async () => (await placed()).filter((e) => e.name === name);

  // One use on itself, without spending Wild Shape; any roll window is answered with its first button.
  const using = ctx.use({ tokenId: druid.id, itemId, activityId: AWAKEN, targetTokenIds: [], consume: false, rollDamage: true })
    .catch((e) => ({ error: e.message }));
  for (let i = 0; i < 10 && !(await spores()).length; i++) {
    await h.pause(1500);
    const r = await ctx.call("list-dialogs", { waitMs: 500 }).catch(() => null);
    const open = (r?.windows ?? [])[0];
    if (open) {
      h.log(`window during the use: ${JSON.stringify(open).slice(0, 400)}`);
      const b = (open.buttons ?? [])[0];
      await ctx.call("answer-dialog", { id: open.id, button: b?.action ?? b?.label ?? "ok" }).catch(() => {});
    }
  }
  h.log(`the use: ${JSON.stringify(await Promise.race([using, h.pause(200).then(() => "still pending")]))?.slice(0, 500)}`);
  const on = await h.until(async () => (await spores()).length === 1, 16);
  await h.until(async () => (await temp()) > 0, 10);
  const gained = await temp();
  h.log(`effect name: ${name}, effects placed: ${(await spores()).length}, temporary hit points: ${gained}`);
  h.expect(!!name && on && gained > 0, "check 1: the use gives temporary hit points and places the feature's effect on the druid");
  if (!on) return;

  // A known amount for the rest of the run, then part of it lost: the effect stays.
  await setTemp(8);
  await h.pause(800);
  await setTemp(3);
  await h.pause(3000);
  h.expect((await spores()).length === 1, "check 2: losing part of the temporary hit points keeps the effect");

  // The last of them lost: the effect ends.
  await setTemp(0);
  const ended = await h.until(async () => (await spores()).length === 0, 16);
  h.log(`effects left after the temporary hit points ran out: ${(await spores()).length}`);
  h.expect(ended, "check 3: losing the last temporary hit point ends the effect");
});
