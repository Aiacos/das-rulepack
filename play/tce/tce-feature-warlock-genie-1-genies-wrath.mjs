// hand-written (Ruling R43)
import { handWritten } from "../lib/handwritten.mjs";

const json = (await import("./tce-feature-warlock-genie-1-genies-wrath.json", { with: { type: "json" } })).default;
const ITEM = "Compendium.dnd-tashas-cauldron.tcoe-character-options.Item.tcoeGeniesWrath0";
// A simple melee weapon of the SRD 2024 (dnd5e equipment24), lent to the caster for the run: its damage is bludgeoning.
const CLUB = "Compendium.dnd5e.equipment24.Item.phbwepClub000000";
const FOE = "mmBanditCaptain0";
const PICKED = "fire";
// A page script: a free square beside a token, clear of other tokens, walls and sight blockers, or null.
const BESIDE = (id, me) => `const g = canvas.scene.grid.size; const t = canvas.scene.tokens.get(${JSON.stringify(id)});
  const at = { x: t._source.x, y: t._source.y };
  const rest = canvas.scene.tokens.contents.filter((o) => o.id !== ${JSON.stringify(me)} && o.id !== t.id);
  const centre = (p) => ({ x: p.x + g / 2, y: p.y + g / 2 });
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) {
    const c = { x: at.x + dx * g, y: at.y + dy * g };
    if (rest.some((o) => o._source.x < c.x + g && c.x < o._source.x + (o.width ?? 1) * g
      && o._source.y < c.y + g && c.y < o._source.y + (o.height ?? 1) * g)) continue;
    if (["move", "sight"].some((type) => CONFIG.Canvas.polygonBackends[type]
      .testCollision(centre(at), centre(c), { type, mode: "any" }))) continue;
    return c;
  }
  return null;`;
// A page script: the engine's damage type window for the bonus part (one button per type, the four of the rule) answered
// with PICKED. True when such a window was open.
const ANSWER_TYPE = `for (const app of foundry.applications.instances.values()) {
    if (!app.rendered || !app.element) continue;
    const buttons = [...app.element.querySelectorAll("button[data-action]")];
    const actions = buttons.map((b) => b.dataset.action);
    if (!["bludgeoning", "thunder", "fire", "cold"].every((t) => actions.includes(t))) continue;
    buttons.find((b) => b.dataset.action === ${JSON.stringify(PICKED)})?.click();
    return true;
  }
  return false;`;

// covers: on the warlock's turn a club hit adds fire damage equal to its proficiency bonus (type picked in the window); a
// second hit that turn adds none; a hit during the foe's turn adds none; on the warlock's next turn it comes back.
export default handWritten(json, async (h) => {
  const { ctx } = h;
  const caster = await h.caster();
  const foe = await h.target(FOE);
  if (!caster || !foe) { h.expect(false, "the creatures could not be placed"); return; }
  const actor = h.actorOf(caster);
  await h.give(caster, ITEM);
  const spot = await h.script(BESIDE(caster.id, foe.id));
  if (!spot) { h.expect(false, "no free square beside the caster"); return; }
  await ctx.call("move-token", { tokenId: foe.id, x: spot.x, y: spot.y, elevation: 0 });
  await h.pause(1000);

  const clubId = await ctx.ensureItem(caster, CLUB, { system: { equipped: true, proficient: 1 }, byUuid: true });
  const attackId = await h.script(`return ${actor}?.items.get(${JSON.stringify(clubId)})`
    + `?.system.activities.find((a) => a.type === "attack")?.id ?? null;`);
  if (!attackId) { h.expect(false, "the club has no attack activity"); return; }
  const prof = Number(await h.script(`return ${actor}?.system.attributes.prof ?? null;`));
  h.log(`proficiency bonus: ${prof}`);
  if (!(prof > 0)) { h.expect(false, "the caster's proficiency bonus could not be read"); return; }
  if (!(await h.combat(caster, foe))) return;
  await h.pause(800);

  // The club swung until it hits; the type window answered while the use runs. The fire damage of the hit, summed.
  const strike = async () => {
    for (let n = 0; n < 20; n++) {
      await h.setHp(foe, 100);
      let finished = false;
      const settled = ctx.use({ tokenId: caster.id, itemId: clubId, activityId: attackId, targetTokenIds: [foe.id], consume: false })
        .then(async (u) => ({ u, r: u?.usageMessageId ? await ctx.settle(u.usageMessageId).catch(() => null) : null }))
        .catch((e) => ({ u: { error: String(e?.message ?? e) }, r: null }))
        .finally(() => { finished = true; });
      let asked = false;
      while (!finished) {
        if ((await h.script(ANSWER_TYPE)) === true) asked = true;
        await h.pause(300);
      }
      const { u, r } = await settled;
      if (!u?.usageMessageId) throw new Error(`the use of activity ${attackId} was refused (${u?.reason ?? u?.error ?? "no usage message"})`);
      const t = (r?.targets ?? []).find((x) => String(x?.token ?? "").endsWith(`.Token.${foe.id}`)) ?? null;
      if (t?.hit !== true) continue;
      await h.pause(1500);
      const parts = r?.damageRoll?.damages ?? [];
      const fire = parts.filter((d) => d?.type === PICKED).reduce((s, d) => s + (Number(d.value) || 0), 0);
      return { tries: n + 1, asked, fire, types: parts.map((d) => d?.type) };
    }
    return null;
  };

  const first = await strike();
  h.log(`first hit, own turn: ${JSON.stringify(first)}`);
  h.expect(!!first && first.asked && first.fire === prof,
    `check 1: the first hit on the warlock's turn asks the type and adds ${prof} ${PICKED} damage`);

  const second = await strike();
  h.log(`second hit, same turn: ${JSON.stringify(second)}`);
  h.expect(!!second && second.fire === 0, "check 2: a second hit in the same turn adds no extra damage");

  if (!(await h.nextTurn())) { h.expect(false, "the turn never passed to the foe"); return; }
  const offTurn = await strike();
  h.log(`hit during the foe's turn: ${JSON.stringify(offTurn)}`);
  h.expect(!!offTurn && offTurn.fire === 0 && !offTurn.asked, "check 3: a hit made during another creature's turn adds nothing");

  if (!(await h.casterTurn(caster))) { h.expect(false, "the warlock's turn never came back"); return; }
  const back = await strike();
  h.log(`first hit, next own turn: ${JSON.stringify(back)}`);
  h.expect(!!back && back.fire === prof, `check 4: on the warlock's next turn the first hit adds ${prof} ${PICKED} damage again`);
});
