// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./xmm-monster-ochre-jelly-reaction-split.json", { with: { type: "json" } })).default;
// The monster is placed from its actor (Compendium.dnd-monster-manual.actors.Actor.mmOchreJelly0000); its own item is
// Compendium.dnd-monster-manual.actors.Actor.mmOchreJelly0000.Item.mmSplit000000000, read on the placed actor by that id.
const ACTOR = "Compendium.dnd-monster-manual.actors.Actor.mmOchreJelly0000";
const ITEM = "mmSplit000000000";
const ACTIVITY = "zoXFSgzmWq8frUjI";

// covers: a hit point drop with no damage type that leaves the jelly at half its maximum opens its reaction window (only the
// Bloodied declaration can open it); a further drop while already at half or less opens none.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const cast = await h.cast({ jelly: ACTOR }, { near: "Cible lointaine", disposition: -1 });
  const jelly = cast?.jelly;
  if (!jelly) { h.expect(false, "the creature could not be placed"); return; }
  await h.pause(1000);
  const actor = h.actorOf(jelly);
  const carries = await h.script(`const i = ${actor}?.items.get(${JSON.stringify(ITEM)});
    return !!i?.system.activities.get(${JSON.stringify(ACTIVITY)});`);
  if (!carries) { h.expect(false, "the placed jelly does not carry its own Split item"); return; }
  const name = String(await h.script(`return ${actor}?.name ?? "";`));
  const max = Number(await h.script(`return ${actor}?.system.attributes.hp.max ?? null;`));
  if (!name || !(max >= 20)) { h.expect(false, `the jelly's name or maximum could not be read (${name}, ${max})`); return; }
  // Full hit points first, through the actor (a rise: no Bloodied moment).
  await h.hpThroughActor(jelly, max);
  await h.pause(1500);

  // The jelly's own reaction window: titled with its name, an option to take and the engine's "do not react" button.
  const windowFor = async (waitMs) => {
    for (const stop = Date.now() + waitMs; Date.now() < stop;) {
      const r = await ctx.call("list-dialogs", { dialogsOnly: true, waitMs: 800 }).catch(() => null);
      const open = (r?.windows ?? []).find((w) => (w.title ?? "").includes(name)
        && (w.buttons ?? []).some((b) => b.action === "none") && (w.buttons ?? []).some((b) => b.action !== "none")) ?? null;
      if (open) return open;
    }
    return null;
  };

  // A plain update of the hit points to half the maximum: no damage the engine resolves, no damage type, so the text layer's
  // lightning-or-slashing declaration cannot fire; only the rule's Bloodied declaration can open a window.
  const half = Math.floor(max / 2);
  await h.hpThroughActor(jelly, half);
  const first = await windowFor(15000);
  h.log(`jelly ${name}, maximum ${max}, at ${half}: window ${JSON.stringify(first ? { title: first.title, buttons: first.buttons } : null)}`);
  h.expect(!!first, "check 1: becoming Bloodied opens the jelly's reaction window with its Split option");
  if (first) await ctx.call("answer-dialog", { id: first.id, button: "none" }).catch(() => {});
  await h.pause(1500);

  // Already Bloodied: a further drop is no new crossing, and no window opens.
  await h.hpThroughActor(jelly, Math.max(1, half - 5));
  const second = await windowFor(6000);
  if (second) await ctx.call("answer-dialog", { id: second.id, button: "none" }).catch(() => {});
  h.expect(!second, "check 2: a further drop while already Bloodied opens no new window");
});
