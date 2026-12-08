// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./tce-feature-cleric-twilight-2-channel-divinity-twilight-sanctuary.json",
  { with: { type: "json" } })).default;
const ITEM = "Compendium.dnd-tashas-cauldron.tcoe-character-options.Item.tcoetwiTwilightS";
const SANCTUARY = "sY3DQIj6GKEo4KNR";
// The heal activity's bonus reads the cleric level: two levels of the class are lent for the run.
const CLASS = "Compendium.dnd-players-handbook.classes.Item.phbclcCleric0000";
const RADIUS = 30;
const SCENE = `const s = canvas.scene; return { size: s.grid.size, distance: s.grid.distance, units: s.grid.units,
  lights: s.lights.contents.map((l) => l.id), regions: s.regions.contents.map((r) => r.id) };`;

// covers: the sphere is a lasting zone with its dim light; the cleric ending its turn inside gains temporary hit points,
// a foe ending its turn inside gains none.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const cleric = await h.caster();
  const foe = await h.target("mmBanditCaptain0");
  if (!cleric || !foe) { h.expect(false, "the creatures could not be placed"); return; }
  await ctx.ensureItem(cleric, CLASS, { system: { levels: 2 } });
  const itemId = await h.give(cleric, ITEM);
  await h.pause(1500);
  const before = await h.script(SCENE);
  // Whatever the run lays on the scene leaves with it.
  ctx.restore(() => h.script(`const s = canvas.scene; const keepR = ${JSON.stringify(before.regions)};
    const keepL = ${JSON.stringify(before.lights)};
    const r = s.regions.contents.filter((x) => !keepR.includes(x.id)).map((x) => x.id);
    if (r.length) await s.deleteEmbeddedDocuments("Region", r);
    await new Promise((done) => setTimeout(done, 1500));
    const l = s.lights.contents.filter((x) => !keepL.includes(x.id)).map((x) => x.id);
    if (l.length) await s.deleteEmbeddedDocuments("AmbientLight", l);
    return true;`, 20000).catch(() => null));
  // Temporary hit points of both creatures: 0 for the run, put back after.
  const temp = (token) => h.script(`return Number(${h.actorOf(token)}?.system.attributes.hp.temp) || 0;`);
  const setTemp = (token, n) => h.script(`await ${h.actorOf(token)}.update({ "system.attributes.hp.temp": ${Number(n)} }); return true;`);
  for (const token of [cleric, foe]) {
    const was = await temp(token);
    ctx.restore(() => setTemp(token, was).catch(() => null));
    await setTemp(token, 0);
  }
  const feet = (n) => (n / before.distance) * before.size;
  const box = await ctx.box(cleric);
  const area = { shape: "circle", x: box.x + box.width / 2, y: box.y + box.height / 2, radius: feet(RADIUS) };

  if (!(await h.combat(cleric, foe))) return;

  // The sphere laid on the cleric's turn (a utility use: read on the scene, not settled; the Channel Divinity use not spent).
  await ctx.use({ tokenId: cleric.id, itemId, activityId: SANCTUARY, targetTokenIds: [], consume: false, area });
  const zone = () => h.script(`const s = canvas.scene;
    const r = s.regions.contents.find((x) => String(x.getFlag("dnd5e", "item") ?? "").endsWith(${JSON.stringify(`Item.${itemId}`)})
      && !!x.getFlag("dnd5e-combat", "area")?.usage);
    if (!r) return null;
    const l = s.lights.contents.find((x) => x.getFlag("dnd5e-combat", "region") === r.id);
    return { region: r.id, light: l ? { bright: l.config.bright, dim: l.config.dim } : null };`);
  await h.until(async () => !!(await zone())?.light, 16);
  const laid = await zone();
  h.log(`zone: ${JSON.stringify(laid)} (${before.units})`);
  h.expect(!!laid && !!laid.light && laid.light.dim > 0 && !(laid.light.bright > 0),
    "check 1: the sphere stays as a lasting zone and sheds dim light only");
  if (!laid) return;

  // The cleric ends its turn inside the sphere: the item's temporary hit points come.
  const turned = await h.nextTurn();
  const gained = turned && (await h.until(async () => (await temp(cleric)) > 0, 20));
  h.log(`cleric temporary hit points after its turn: ${await temp(cleric)}`);
  h.expect(gained, "check 2: the cleric ending its turn in the sphere gains temporary hit points");

  // The foe ends its turn inside the sphere too: it gains none.
  const foeTurn = await h.nextTurn();
  await h.pause(5000);
  const foeTemp = await temp(foe);
  h.log(`foe temporary hit points after its turn: ${foeTemp}`);
  h.expect(foeTurn && foeTemp === 0, "check 3: a foe ending its turn in the sphere gains no temporary hit points");
});
