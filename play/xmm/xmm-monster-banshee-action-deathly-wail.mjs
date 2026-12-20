// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./xmm-monster-banshee-action-deathly-wail.json", { with: { type: "json" } })).default;
// The monster is placed from its compendium actor; the wail is its own embedded item
// (Compendium.dnd-monster-manual.actors.Actor.mmBanshee0000000.Item.PgG2vKHFrfCXVlQZ).
const CREATURE = "Compendium.dnd-monster-manual.actors.Actor.mmBanshee0000000";
const ITEM = "PgG2vKHFrfCXVlQZ";
const ACTIVITY = "mnlRA4ivGOORPiBs";
const UNDEAD = "mmZombie00000000";
const HUMANOID = "mmBanditCaptain0";

// covers: one wail over a zombie, a deafened bandit captain and a hearing one: the zombie and the deafened captain make no
// save and keep their hit points; the hearing captain rolls its save. Without the rule the deafened captain would roll too.
export default handWritten(json, async (h) => {
  const cast = await h.cast({ creature: CREATURE }, { near: "Lanceur", disposition: 1 });
  const banshee = cast?.creature;
  const others = banshee ? await h.cast({ undead: UNDEAD, deaf: HUMANOID, hearing: HUMANOID },
    { near: "Cible", disposition: -1 }) : null;
  const { undead, deaf, hearing } = others ?? {};
  if (!banshee || !undead || !deaf || !hearing) { h.expect(false, "the creatures could not be placed"); return; }
  for (const t of [undead, deaf, hearing]) await h.setHp(t, 60);
  await h.script(`await ${h.actorOf(deaf)}.toggleStatusEffect("deafened", { active: true }); return true;`);
  const isDeaf = await h.until(() => h.hasStatus(deaf, "deafened"), 10);
  if (!isDeaf) { h.expect(false, "the captain could not be deafened"); return; }
  await h.pause(1000);

  // One rectangle holding the three squares stands for the wail's area; nothing is consumed (the wail has one use a day).
  const boxes = [];
  for (const t of [undead, deaf, hearing]) boxes.push(await h.ctx.box(t));
  const x = Math.min(...boxes.map((b) => b.x));
  const y = Math.min(...boxes.map((b) => b.y));
  const area = { shape: "rectangle", x, y, width: Math.max(...boxes.map((b) => b.x + b.width)) - x,
    height: Math.max(...boxes.map((b) => b.y + b.height)) - y };
  const done = await h.use({ caster: banshee, itemId: ITEM, activityId: ACTIVITY, targets: [undead, deaf, hearing],
    consume: false, area });
  await h.pause(2500);

  for (const [token, what, n] of [[undead, "undead", 1], [deaf, "deafened creature", 2]]) {
    const r = done.of(token);
    const hp = await h.hp(token);
    h.log(`${what}: unaffected ${JSON.stringify(r?.unaffected ?? null)}, save ${JSON.stringify(r?.save?.total ?? null)}, hp ${hp}`);
    h.expect(!!r && !!r.unaffected && (r?.save?.total ?? null) === null && hp === 60,
      `check ${n}: the ${what} is left out of the wail (no save, no damage)`);
  }
  const r = done.of(hearing);
  h.log(`hearing creature: outcome ${done.outcome(hearing) ?? "none"}, hp ${await h.hp(hearing)}`);
  h.expect(!!r && !r.unaffected && ["failedSave", "savedSave"].includes(done.outcome(hearing)),
    "check 3: the hearing creature rolls its save against the wail");
});
