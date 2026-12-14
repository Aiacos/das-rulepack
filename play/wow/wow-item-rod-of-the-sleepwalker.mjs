// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./wow-item-rod-of-the-sleepwalker.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.dnd-world-warcraft.items.Item.wowRodoftheSlem1";
// The rod's cast activity (the domination spell, one use a dawn, concentration up to 8 hours).
const CAST = "ZcPOgZzdlv1FXyvX";
// A creature immune to Exhaustion (the Zombie of the Monster Manual 2025), and one that sleeps.
const SLEEPLESS = "mmZombie00000000";
const SLEEPER = "mmBanditCaptain0";

// covers: the casting leaves an Exhaustion-immune Zombie unaffected (the item's rule, reason "content"), and makes a Bandit
// Captain roll its save.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const bearer = await h.caster();
  const others = await h.cast({ sleepless: SLEEPLESS, sleeper: SLEEPER }, { near: "Cible", disposition: -1 });
  const { sleepless, sleeper } = others ?? {};
  if (!bearer || !sleepless || !sleeper) { h.expect(false, "the creatures could not be placed"); return; }
  const actor = h.actorOf(bearer);
  const itemId = await h.give(bearer, ITEM);
  await h.pause(800);
  await h.script(`await ${actor}.items.get(${JSON.stringify(itemId)})?.update({ "system.equipped": true }); return true;`);
  await h.pause(800);

  // The precondition the play rests on: the Zombie is immune to Exhaustion and not to Charmed (so the spell alone would reach it).
  const immunities = await h.script(`const a = ${h.actorOf(sleepless)};
    return Array.from(a?.system?.traits?.ci?.value ?? []);`);
  h.log(`Zombie condition immunities: ${JSON.stringify(immunities)}`);
  h.expect(Array.isArray(immunities) && immunities.includes("exhaustion") && !immunities.includes("charmed"),
    "check 1: the Zombie is immune to Exhaustion and not to Charmed");

  const lastUsage = () => h.script(`return game.messages.contents.filter((m) => m.type === "usage").at(-1)?.id ?? null;`);
  // The rod has one use a dawn: it is given back before each casting, and the concentration of the one before is dropped.
  const ready = () => h.script(`const a = ${actor};
    await a.items.get(${JSON.stringify(itemId)})?.update({ "system.uses.spent": 0 });
    const ids = a.effects.filter((e) => e.statuses?.has?.("concentrating")).map((e) => e.id);
    if (ids.length) await a.deleteEmbeddedDocuments("ActiveEffect", ids); return ids.length;`);
  // One casting at one creature: the resolution of the spell copy's usage card, and the engine's lines written meanwhile.
  const castAt = async (token) => {
    await ready();
    await h.pause(500);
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

  const a = await castAt(sleepless);
  h.log(`Zombie: card ${a.id}, unaffected ${JSON.stringify(a.of?.unaffected ?? null)}, save ${a.of?.save?.total ?? "none"},`
    + ` engine ${JSON.stringify(a.lines)}`);
  const byRule = a.of?.unaffected?.reason === "content" || (!a.of && a.lines.some((l) => /\(content\)/.test(l)));
  h.expect(byRule && !Number.isFinite(a.of?.save?.total) && !(await h.hasStatus(sleepless, "charmed")),
    "check 2: a creature immune to Exhaustion is left unaffected by the casting, by the item's rule");

  const b = await castAt(sleeper);
  h.log(`Bandit Captain: card ${b.id}, unaffected ${JSON.stringify(b.of?.unaffected ?? null)}, save ${b.of?.save?.total ?? "none"}`);
  h.expect(!!b.of && !b.of.unaffected && Number.isFinite(b.of?.save?.total),
    "check 3: a creature that sleeps is affected and rolls its saving throw");
  await ready();
});
