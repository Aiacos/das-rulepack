// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./frhof-spell-elminsters-effulgent-spheres.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.dnd-heroes-faerun.options.Item.hofElminstersEff";
const CAST = "dKHRCjJ8LBPCCF72";
const ABSORB = "DgArj81LsdVxGk2q";
const BLAST = "waTx1EQN0rVbAgQs";
const ORBIT = "A9xO0s6vBbdsnF8i";
const FIRE = "no9gAtdli0aOOueV";
const SPHERES = ["Dqub3USZoPPxwiLE", "jool4VGnsBOI3AyP", "no9gAtdli0aOOueV", "BFluXbNH5nXNnzId", "R2rdmvqYSGl1cHhD"];

// covers: cast, the orbiting effect is on the caster; absorbing energy asks which sphere and places only the fire one (fire
// resistance, no acid, cold or lightning); with the orbiting effect gone, the blast meets the needs-effect warning.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const caster = await h.caster();
  const foe = await h.target("mmBanditCaptain0");
  if (!caster || !foe) { h.expect(false, "the creatures could not be placed"); return; }
  const actor = h.actorOf(caster);
  const itemId = await h.give(caster, ITEM, { spell: true });
  await h.pause(1000);
  const item = `${actor}.items.get(${JSON.stringify(itemId)})`;
  const names = await h.script(`const it = ${item}; return Object.fromEntries(${JSON.stringify([ORBIT, ...SPHERES])}
    .map((id) => [id, it?.effects.get(id)?.name ?? null]));`);
  const sphereNames = SPHERES.map((id) => names?.[id]).filter(Boolean);
  const resistances = () => h.script(`return [...(${actor}.system.traits.dr.value ?? [])];`);

  // Check 1: the cast (a utility with nothing to resolve) places the orbiting effect on the caster.
  const placed = await h.fresh(caster);
  await ctx.use({ tokenId: caster.id, itemId, activityId: CAST, targetTokenIds: [], consume: false });
  const orbit = async () => (await placed()).filter((e) => e.name === names?.[ORBIT]);
  const on = await h.until(async () => (await orbit()).length === 1, 16);
  h.log(`orbit effect "${names?.[ORBIT]}": ${on}`);
  h.expect(!!names?.[ORBIT] && on, "check 1: the cast places the orbiting spheres effect on the caster");
  if (!on) return;
  // Spheres to spend, whatever the cast's own count did.
  await h.script(`await ${item}.update({ "system.uses.spent": 0 }); return true;`);

  // Absorb Energy on the caster; the engine's question (which sphere) is answered with the fire sphere.
  const before = await resistances();
  const spheresPlaced = await h.fresh(caster);
  let asking = false;
  let answered = false;
  const answering = (async () => {
    while (asking && !answered) answered = await h.answerLabel(names?.[FIRE], 2);
  })();
  // A scenario's use is silent (the engine would take the first option itself): the choice travels with the use, as the engine's own
  // window would send it.
  await ctx.use({ tokenId: caster.id, itemId, activityId: ABSORB, targetTokenIds: [caster.id], consume: false,
    usageConfig: { "dnd5e-combat": { choice: FIRE } } });
  answered = true;
  const spheres = async () => (await spheresPlaced()).filter((e) => sphereNames.includes(e.name));
  await h.until(async () => (await spheres()).length > 0, 16);
  await h.pause(1500);
  asking = false;
  await answering;
  const got = await spheres();
  h.log(`answered: ${answered}; sphere effects placed: ${got.map((e) => e.name).join(", ") || "none"}`);
  h.expect(answered && got.length === 1 && got[0].name === names?.[FIRE],
    "check 2: absorbing energy with one sphere chosen places only that one");

  // Check 3: the caster resists fire, and gained no other resistance of the spheres.
  const after = await resistances();
  const gained = after.filter((t) => !before.includes(t));
  h.log(`resistances before: ${before.join(", ") || "none"}; gained: ${gained.join(", ") || "none"}`);
  h.expect(after.includes("fire") && !gained.some((t) => ["acid", "cold", "lightning", "thunder"].includes(t)),
    "check 3: only the fire resistance is gained");

  // Check 4: the orbiting effect removed (the spell over), the blast used as a player would meets the needs-effect warning.
  const ids = (await orbit()).map((e) => e._id ?? e.id);
  await h.script(`await ${actor}.deleteEmbeddedDocuments("ActiveEffect", ${JSON.stringify(ids)}); return true;`);
  await h.pause(1000);
  const closeLegality = () => h.script(`for (const app of [...foundry.applications.instances.values()]) {
      if (app.rendered && app.options?.classes?.includes("dnd5e-combat-legality")) await app.close(); }
    return true;`);
  await h.script(`canvas.tokens.setTargets([${JSON.stringify(foe.id)}]); return true;`);
  await h.playerUse({ caster, itemId, activityId: BLAST });
  const warned = await h.warned("needsEffect");
  await h.pause(1500);
  await closeLegality();
  h.log(`blast after the orbit ended: warned ${warned}`);
  h.expect(warned, "check 4: with the orbiting effect gone, the blast is stopped by the needs-effect warning");
});
