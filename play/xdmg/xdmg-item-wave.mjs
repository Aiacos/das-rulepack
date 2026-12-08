// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./xdmg-item-wave.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.dnd-dungeon-masters-guide.equipment.Item.dmgWave000000000";
// The cast activity that commands a beast (it spends one of the item's charges).
const CAST = "YtGNeczELIMudLQB";
// A Beast with no swimming speed, and a Beast that swims.
const WALKER = "mmWolf0000000000";
const SWIMMER = "mmGiantOctopus00";

// covers: the casting leaves a Wolf unaffected (the item's rule, reason "content"), and makes a Giant Octopus roll its save.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const bearer = await h.caster();
  const others = await h.cast({ walker: WALKER, swimmer: SWIMMER }, { near: "Cible", disposition: -1 });
  const { walker, swimmer } = others ?? {};
  if (!bearer || !walker || !swimmer) { h.expect(false, "the creatures could not be placed"); return; }
  const actor = h.actorOf(bearer);
  const itemId = await h.give(bearer, ITEM);
  await h.pause(800);
  // The weapon held and attuned, as its powers ask.
  await h.script(`await ${actor}.items.get(${JSON.stringify(itemId)})?.update({ "system.equipped": true, "system.attuned": true });
    return true;`);
  await h.pause(800);

  const lastUsage = () => h.script(`return game.messages.contents.filter((m) => m.type === "usage").at(-1)?.id ?? null;`);
  const dropConcentration = () => h.script(`const a = ${actor};
    const ids = a.effects.filter((e) => e.statuses?.has?.("concentrating")).map((e) => e.id);
    if (ids.length) await a.deleteEmbeddedDocuments("ActiveEffect", ids); return ids.length;`);
  // One casting at one creature: the resolution of the spell copy's usage card, and the engine's lines written meanwhile.
  const castAt = async (token) => {
    await dropConcentration();
    const was = await lastUsage();
    const mark = (await ctx.engineLog()).length;
    const used = await ctx.use({ tokenId: bearer.id, itemId, activityId: CAST, targetTokenIds: [token.id] }).catch(() => null);
    let id = used?.usageMessageId ?? null;
    if (!id) {
      await h.until(async () => { const now = await lastUsage(); return !!now && now !== was; }, 16);
      const now = await lastUsage();
      id = now && now !== was ? now : null;
    }
    const resolution = id ? await ctx.settle(id).catch(() => null) : null;
    const of = (resolution?.targets ?? []).find((x) => typeof x?.token === "string" && x.token.endsWith(`.Token.${token.id}`)) ?? null;
    const lines = (await ctx.engineLog()).slice(mark).filter((l) => /unaffected/.test(l)).map((l) => l.slice(0, 110));
    return { id, of, lines };
  };

  const a = await castAt(walker);
  h.log(`Wolf: card ${a.id}, unaffected ${JSON.stringify(a.of?.unaffected ?? null)}, save ${a.of?.save?.total ?? "none"},`
    + ` engine ${JSON.stringify(a.lines)}`);
  const byRule = a.of?.unaffected?.reason === "content" || (!a.of && a.lines.some((l) => /\(content\)/.test(l)));
  h.expect(byRule && !Number.isFinite(a.of?.save?.total) && !(await h.hasStatus(walker, "charmed")),
    "check 1: a Beast with no swimming speed is left unaffected by the casting, by the item's rule");

  const b = await castAt(swimmer);
  h.log(`Giant Octopus: card ${b.id}, unaffected ${JSON.stringify(b.of?.unaffected ?? null)}, save ${b.of?.save?.total ?? "none"}`);
  h.expect(!!b.of && !b.of.unaffected && Number.isFinite(b.of?.save?.total),
    "check 2: a Beast with a swimming speed is affected and rolls its saving throw");
  await dropConcentration();
});
