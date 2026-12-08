import { describe, it, expect } from "vitest";
import { validateRecord, legacyFingerprint } from "../../tools/pipeline/registry.mjs";
import { recordFromRule, ruleFromRecord } from "../../tools/pipeline/generate.mjs";
import { ENCHANTED_SUFFIX, registeredKey } from "../../tools/pipeline/identifiers.mjs";
import { identifierTwins } from "../../tools/pipeline/gates.mjs";

// Synthetic: an invented infusion whose reaction lives on the item it enchants.
const record = (over = {}) => {
  const r = recordFromRule({ book: "ZZB", identifier: "ember-stitch", name: "Ember Stitch", page: 9, kind: "feature",
    status: "validated", handledIn: "table", adds: "Offers the stitch.",
    entry: { rollBonus: { activity: "@utility:stitch", on: ["concentration"], succeed: true } } });
  Object.assign(r.rule, over);
  return r;
};
const emitted = (r) => ruleFromRecord(r, { legacy: new Map([[r.key, legacyFingerprint(r)]]) });

describe("rule.enchanted: an entry for the items this one enchants", () => {
  it("registeredKey adds the engine's suffix only to a rule that says so", () => {
    expect(ENCHANTED_SUFFIX).toBe("-enchanted");
    expect(registeredKey({ enchanted: true }, "ember-stitch")).toBe("ember-stitch-enchanted");
    expect(registeredKey({}, "ember-stitch")).toBe("ember-stitch");
    expect(registeredKey(undefined, "ember-stitch")).toBe("ember-stitch");
    expect(registeredKey({ enchanted: "yes" }, "ember-stitch")).toBe("ember-stitch");
  });

  it("is emitted under <identifier>-enchanted, aliases too; without the flag, under the identifier", () => {
    expect(emitted(record()).identifier).toBe("ember-stitch");
    const rule = emitted(record({ enchanted: true, alsoAs: [{ identifier: "ember-stitching", origin: "ddb-importer" }] }));
    expect(rule.identifier).toBe("ember-stitch-enchanted");
    expect(rule.alsoAs).toEqual(["ember-stitching-enchanted"]);
    expect("enchanted" in rule).toBe(false);
  });

  it("the schema refuses any value but true", () => {
    const problems = (over) => validateRecord(record(over)).filter((e) => e.includes("rule.enchanted"));
    expect(problems({ enchanted: true })).toEqual([]);
    expect(problems({})).toEqual([]);
    for (const bad of [false, "true", 1, null]) expect(problems({ enchanted: bad }), String(bad)).toHaveLength(1);
  });

  it("the unique gate holds it under the suffixed key: it does not share the feature's own identifier", () => {
    const plain = record();
    const enchanted = { ...record({ enchanted: true }), key: "zzb:feature:ember-stitch-2" };
    const twin = { ...record(), key: "zzb:feature:ember-stitch-2" };
    expect(identifierTwins([plain, twin]).shared.map(([id]) => id)).toEqual(["ember-stitch"]);
    expect(identifierTwins([plain, enchanted]).shared).toEqual([]);
  });
});
