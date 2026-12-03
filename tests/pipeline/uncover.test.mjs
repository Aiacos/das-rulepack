/** uncover.mjs: an origin matched after a rule was written is listed as uncovered, with one fixed reason. */
import { describe, expect, it } from "vitest";
import { LATE_ORIGIN, uncoverLateOrigins } from "../../tools/pipeline/uncover.mjs";

const item = (origin, match = "matched") => ({ origin, match });
const record = (rule, items) => ({ key: "tst:feat:thing", rule, items });

describe("uncover: origins matched after the rule was written", () => {
  it("lists the new matched origin as uncovered and keeps what the rule already says", () => {
    const next = uncoverLateOrigins(record({ origins: ["plutonium"], uncovered: [{ origin: "official", because: "x" }] },
      [item("plutonium"), item("official"), item("ddb-importer")]));
    expect(next.rule.uncovered).toEqual([{ origin: "official", because: "x" }, { origin: "ddb-importer", because: LATE_ORIGIN }]);
    expect(next.rule.origins).toEqual(["plutonium"]);
  });

  it("changes nothing when every matched origin is named, and never counts an unmatched one", () => {
    expect(uncoverLateOrigins(record({ origins: ["plutonium"] }, [item("plutonium"), item("ddb-importer", "ambiguous"),
      item("official", "absent")]))).toBeNull();
    expect(uncoverLateOrigins(record({ origins: ["plutonium"], uncovered: [{ origin: "ddb-importer", because: "y" }] },
      [item("plutonium"), item("ddb-importer")]))).toBeNull();
  });

  it("leaves a legacy rule and a record without a rule alone", () => {
    expect(uncoverLateOrigins(record({ origins: ["ddb-importer"] }, [item("ddb-importer"), item("plutonium")]), { legacy: true }))
      .toBeNull();
    expect(uncoverLateOrigins({ key: "tst:feat:other", items: [item("plutonium")] })).toBeNull();
  });

  it("the reason is one printable line the schema accepts", () => {
    expect(LATE_ORIGIN).toMatch(/^[\x20-\x7e]{1,200}$/);
  });
});
