/** withdraw.mjs (Ruling R53): a drafted rule stuck in the review queue is taken away so the entry can be engineered. */
import { describe, expect, it } from "vitest";
import { isEngineerHandle, withdrawRule } from "../../tools/pipeline/withdraw.mjs";

const rule = { handledIn: "table", adds: "Does a thing.", entry: { light: { bright: 10 } }, origins: ["ddb-importer"] };
const record = (extra = {}) => ({
  key: "tst:spell:glow", name: "Glow", kind: "spell", book: "TST", verdict: "entry", items: [{ origin: "ddb-importer", match: "matched" }],
  rule, evidence: { triaged: { by: "reader-a", at: "2026-01-01T00:00:00.000Z", confidence: 0.9 }, drafted: { by: "drafter-a" } }, ...extra
});
const queue = [{ key: "tst:spell:glow", reason: "light" }, { key: "tst:spell:other", reason: "disagreement" }];

describe("withdraw (Ruling R53)", () => {
  it("takes the rule and its evidence away, keeps the triage, and removes the queue entry only", () => {
    const out = withdrawRule(record(), queue);
    expect(out.record.rule).toBeUndefined();
    expect(out.record.evidence).toEqual({ triaged: record().evidence.triaged });
    expect(out.record.verdict).toBe("entry");
    expect(out.queue).toEqual([{ key: "tst:spell:other", reason: "disagreement" }]);
    expect(out.rule).toEqual(rule);
  });

  it("refuses a record without a rule, a legacy rule, an engineered rule, and a record that is not queued", () => {
    expect(withdrawRule({ ...record(), rule: undefined }, queue).problem).toMatch(/no rule/);
    expect(withdrawRule(record(), queue, { legacy: true }).problem).toMatch(/legacy/);
    expect(withdrawRule(record({ rule: { ...rule, engineered: { by: "engineer-a", at: "x" } } }), queue).problem).toMatch(/engineered/);
    expect(withdrawRule(record(), [queue[1]]).problem).toMatch(/not in review-queue/);
  });

  it("only an engineer's handle signs it", () => {
    expect(isEngineerHandle("engineer-fable")).toBe(true);
    for (const v of ["drafter-a", "reader-a", "engineer-", "Engineer-a", "", null]) expect(isEngineerHandle(v)).toBe(false);
  });
});
