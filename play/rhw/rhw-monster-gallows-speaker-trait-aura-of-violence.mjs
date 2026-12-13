// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./rhw-monster-gallows-speaker-trait-aura-of-violence.json", { with: { type: "json" } })).default;
// The monster itself, placed from its compendium uuid (the runner resolves a bare id in two packs only).
const CREATURE = ["Compendium.dnd-ravenloft-horrors-within.actors.Actor.rhwGallowsSpeake", "rhwGallowsSpeake"];
const ITEM = "EAivnKOgUiHdrP1L";
const SAVE = "kmJ6hehQn1rWmWER";
const VICTIM = "mmBanditCaptain0";
const KIN = "mmBanditCaptain0";

// covers: the aura's save is played on a hostile creature at the end of the speaker's turn, never on one of its own side.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const cast = await h.cast({ creature: CREATURE }, { near: "Cible", disposition: -1 });
  const speaker = cast?.creature;
  if (!speaker) { h.expect(false, "the speaker could not be placed"); return; }
  const at = await ctx.position(speaker);
  // A foe of the speaker and a creature of its own side, both placed beside it (well inside 30 feet).
  const foes = await h.cast({ victim: VICTIM }, { near: { x: at.x, y: at.y }, disposition: 1 });
  const kins = await h.cast({ kin: KIN }, { near: { x: at.x, y: at.y }, disposition: -1 });
  const victim = foes?.victim;
  const kin = kins?.kin;
  if (!victim || !kin) { h.expect(false, "the other creatures could not be placed"); return; }
  await h.setHp(victim, 100);
  await h.setHp(kin, 100);
  await h.pause(1000);
  const held = await h.script(`return !!${h.actorOf(speaker)}?.items.get(${JSON.stringify(ITEM)})?.system.activities.get(${JSON.stringify(SAVE)});`);
  h.log(`the speaker holds the aura's save activity: ${held}`);

  // A combat with the speaker first: its turn ends at the next turn change.
  if (!(await h.combat(speaker, victim))) return;
  await h.pause(800);
  const bound = await ctx.lastMessageId();
  await h.nextTurn();
  const tickOf = (m) => m.flags?.["dnd5e-combat"]?.areaTick ?? m.flags?.areaTick ?? null;
  let tick = null;
  for (let k = 0; k < 20 && !tick; k++) {
    await h.pause(500);
    tick = (await ctx.messagesSince(bound)).find((m) => m.type === "usage"
      && tickOf(m)?.event === "emanation" && tickOf(m)?.moment === "ownTurnEnd") ?? null;
  }
  h.log(`end of the speaker's turn: ${tick ? `emanation card ${tick.id}` : "no emanation card"}`);
  h.expect(!!tick, "check 1: the end of the speaker's turn plays its aura");
  if (!tick) return;
  const activity = await h.script(`const a = game.messages.get(${JSON.stringify(tick.id)})?.getAssociatedActivity?.();
    return a ? { id: a.id, item: a.item?.id ?? null } : null;`);
  const res = await ctx.settle(tick.id);
  const of = (t) => (res?.targets ?? []).find((x) => String(x.token ?? "").endsWith(`.Token.${t.id}`)) ?? null;
  const foeRow = of(victim);
  const kinRow = of(kin);
  h.log(`aura: activity ${activity?.id ?? "none"} of item ${activity?.item ?? "none"}, foe save ${foeRow?.save?.total ?? "none"},`
    + ` own side ${kinRow ? "caught" : "left out"}`);
  h.expect(activity?.id === SAVE && activity?.item === ITEM && Number.isFinite(foeRow?.save?.total),
    "check 2: the hostile creature beside the speaker rolls the aura's Wisdom save");
  h.expect(!kinRow, "check 3: a creature of the speaker's own side beside it is not caught by the aura");
});
