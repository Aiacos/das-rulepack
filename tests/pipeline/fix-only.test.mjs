// Ruling R50 (the maintainer's answer on issue #243 of dnd5e-combat, 2026-11-30): a companion pack registers nothing under an
// identifier the engine ships rule keys for or handles in code; an engine entry that holds data fixes only does not mean the
// item is done, so rule keys may be added under it, never `dataFixes` or `spellFixes`.
import { describe, expect, it } from "vitest";
import { fixOnlyIdentifiers, FIX_KEYS } from "../../tools/pipeline/core.mjs";
import { engineIdentifiers, fixKeyClashes, gateUnique, ruleIdentifiers } from "../../tools/pipeline/gates.mjs";

const SHIPPED = {
  "old-relic": { dataFixes: [{ path: "system.uses.max", value: "3" }] },
  "twin-fix": { dataFixes: [], spellFixes: [] },
  "ruled-relic": { dataFixes: [], teleport: { distance: 30, units: "ft" } },
  "code-relic": { dataFixes: [] },
  "plain-rule": { noDamage: true },
  "empty-entry": {}
};
const core = (extra = {}) => {
  const identifiers = new Set(Object.keys(SHIPPED));
  return { identifiers, handled: new Set([...identifiers, "in-code-only"]), fixOnly: fixOnlyIdentifiers(SHIPPED),
    runtimeIdentifiers: new Map([["code-relic", []], ["in-code-only", []]]), systemHandled: new Map(), ...extra };
};
const ruled = (identifier, entry, rule = {}) =>
  ({ key: `tst:item:${identifier}`, identifier, edition: "2024", rule: { entry, ...rule } });

describe("R50: the engine identifiers that carry data fixes only", () => {
  it("names the two keys", () => expect(FIX_KEYS).toEqual(["dataFixes", "spellFixes"]));

  it("an entry of data fixes only; one with a rule key, or empty, is not", () => {
    expect([...fixOnlyIdentifiers(SHIPPED)].sort()).toEqual(["code-relic", "old-relic", "twin-fix"]);
  });

  it("an alias joins when every entry of the pair holds data fixes only", () => {
    expect(fixOnlyIdentifiers(SHIPPED, { "relic-of-old": "old-relic" }).has("relic-of-old")).toBe(true);
    const mixed = fixOnlyIdentifiers(SHIPPED, { "old-relic": "plain-rule" });
    expect(mixed.has("old-relic")).toBe(false);
    expect(mixed.has("plain-rule")).toBe(false);
  });
});

describe("R50: what a rule may register without inCore", () => {
  it("a data-fix-only identifier is free; one the engine also handles in code stays held", () => {
    const held = ruleIdentifiers(core());
    expect(held.has("old-relic")).toBe(false);
    expect(held.has("twin-fix")).toBe(false);
    expect(held.has("code-relic")).toBe(true);
    expect(held.has("ruled-relic")).toBe(true);
    expect(held.has("plain-rule")).toBe(true);
    expect(held.has("in-code-only")).toBe(true);
  });

  it("a core that does not say which entries are data fixes holds every identifier, as before", () => {
    const c = core({ fixOnly: undefined });
    expect(ruleIdentifiers(c)).toBe(engineIdentifiers(c));
  });

  it("the unique gate lets a rule in under a data-fix-only identifier, and holds the others", () => {
    expect(gateUnique([ruled("old-relic", { noDamage: true })], { core: core() })).toEqual([]);
    const failuresOf = (identifier) => gateUnique([ruled(identifier, { noDamage: true })], { core: core() }).join("\n");
    expect(failuresOf("ruled-relic")).toMatch(/ruled-relic is a DAS · Core identifier/);
    expect(failuresOf("code-relic")).toMatch(/code-relic is a DAS · Core identifier/);
    expect(failuresOf("in-code-only")).toMatch(/handled by DAS · Core outside its table/);
  });
});

describe("R50: never dataFixes or spellFixes under an engine identifier", () => {
  it("refused under a data-fix-only identifier, with the keys named", () => {
    const failures = gateUnique([ruled("old-relic", { noDamage: true, dataFixes: [] })], { core: core() });
    expect(failures.join("\n")).toMatch(/carries dataFixes under the DAS · Core identifier old-relic/);
  });

  it("refused even with inCore", () => {
    const record = ruled("plain-rule", { spellFixes: [], dataFixes: [] }, { inCore: true });
    expect(gateUnique([record], { core: core() }).join("\n"))
      .toMatch(/carries dataFixes and spellFixes under the DAS · Core identifier plain-rule/);
  });

  it("a rule under an identifier of its own may carry them", () => {
    expect(fixKeyClashes([ruled("pack-own", { dataFixes: [] })], core())).toEqual([]);
    expect(gateUnique([ruled("pack-own", { dataFixes: [] })], { core: core() })).toEqual([]);
  });
});
