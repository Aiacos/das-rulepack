// The engine's item verdict (DAS · Core `core/content/verdict.mjs`, `api.content.verdict`) lists, for a registered table, the
// keys that change nothing over the layers below. The pack already compares each rule with the engine's reading
// (engine-reading.mjs compareWithReading, Ruling R29) and registers only its delta. This test holds the two together: what the
// pack would register is never redundant for the engine. Skipped on an engine that has no verdict yet.
import { describe, it, expect } from "vitest";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { loadCore } from "../../tools/pipeline/core.mjs";
import { compareWithReading, deltaEntry } from "../../tools/pipeline/engine-reading.mjs";
import { enginePath } from "../../tools/pipeline/engine-paths.mjs";

const VERDICT = process.env.DAS_CORE ? enginePath(process.env.DAS_CORE, "core/content/verdict.mjs") : null;
const HAS_VERDICT = Boolean(VERDICT && existsSync(VERDICT));

// The engine's reading of an invented feature, and rules written over it: every strategy of the engine's merge is met
// (`triggers`, a field-by-field object, a whole value).
const reading = {
  triggers: [{ on: "isHit", do: [{ type: "use" }] }],
  teleport: { distance: 30, units: "ft" },
  sniper: true
};
const RULES = {
  "the same as the reading": { triggers: reading.triggers, teleport: { units: "ft", distance: 30 }, sniper: true },
  "new keys only": { blocksHealing: true, noReactions: true },
  "more triggers than the reading": { triggers: [...reading.triggers, { on: "endOfTurn", do: [{ type: "resave" }] }] },
  "one field of a field-by-field key, as read": { teleport: { units: "ft" } },
  "one field of a field-by-field key, changed": { teleport: { distance: 60 } },
  "a mix": { sniper: true, blocksHealing: true, teleport: { distance: 30, units: "ft" } }
};

describe.skipIf(!HAS_VERDICT)("the engine's verdict and the pack's comparison agree", () => {
  const redundantOf = async (rule) => {
    const { verdictFrom } = await import(pathToFileURL(VERDICT).href);
    const verdict = verdictFrom({ identifier: { id: "invented-feature", from: "identifier" },
      layers: [{ layer: "text", entry: reading }, { layer: "registered", source: "das-rulepack", entry: rule }] });
    return verdict.layers.find((l) => l.layer === "registered")?.redundant ?? [];
  };

  for (const [name, rule] of Object.entries(RULES)) {
    it(`${name}: a key the pack calls "same" is redundant for the engine`, async () => {
      const core = await loadCore(process.env.DAS_CORE);
      const comparison = compareWithReading(rule, reading, core);
      const redundant = await redundantOf(rule);
      for (const key of comparison.same) expect(redundant, key).toContain(key);
    });

    it(`${name}: what the pack registers (its delta) has no redundant key`, async () => {
      const core = await loadCore(process.env.DAS_CORE);
      // Its delta alone: a key in `changes` is registered too (Ruling R58), and the engine, wider on field-by-field keys,
      // may call such a key redundant (the last test of this file).
      const delta = deltaEntry(rule, { ...compareWithReading(rule, reading, core), changes: [] });
      if (!Object.keys(delta).length) return;
      expect(await redundantOf(delta)).toEqual([]);
    });
  }

  it("the engine is wider on field-by-field keys: a subset of what it read is redundant, the pack calls it a change", async () => {
    const core = await loadCore(process.env.DAS_CORE);
    const rule = RULES["one field of a field-by-field key, as read"];
    expect(compareWithReading(rule, reading, core).changes).toEqual(["teleport"]);
    expect(await redundantOf(rule)).toEqual(["teleport"]);
  });
});
