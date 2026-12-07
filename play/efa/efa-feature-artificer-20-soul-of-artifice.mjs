// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./efa-feature-artificer-20-soul-of-artifice.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.dnd-forge-artificer.options.Item.efaSoulofArtific";

// covers: at 0 Hit Points the engine asks; yes plays the Cheat Death heal and the artificer stands at 20; a refusal keeps it at 0.
export default handWritten(json, async (h) => {
  const bearer = await h.caster();
  await h.give(bearer, ITEM);
  await h.pause(1000);

  // First fall: the question comes, its first option (rise) is taken.
  await h.setHp(bearer, 0);
  h.expect(await h.answer(0, 30), "check 1: at 0 Hit Points the engine asks the artificer whether to cheat death");
  let hp = 0;
  for (let k = 0; k < 20 && !(hp > 0); k++) { await h.pause(500); hp = await h.hp(bearer); }
  const top = Number(await h.script(`return ${h.actorOf(bearer)}?.system.attributes.hp.max ?? null;`));
  h.log(`hit points after rising: ${hp} (maximum ${top})`);
  h.expect(hp === Math.min(20, top), "check 2: the Cheat Death heal leaves the artificer at 20 Hit Points (its maximum if lower)");

  // Second fall: the question comes again (the hit points rose in between), its second option (stay down) is taken.
  await h.pause(1500);
  await h.setHp(bearer, 0);
  const asked = await h.answer(1, 30);
  await h.pause(4000);
  const after = await h.hp(bearer);
  h.log(`second fall: asked ${asked}, hit points ${after}`);
  h.expect(asked && after === 0, "check 3: asked again on a new fall, a refusal leaves the artificer at 0 Hit Points");
});
