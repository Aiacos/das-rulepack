import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { autoTriage, ingest, triageContext, QUEUE_THRESHOLD } from "../../tools/pipeline/triage.mjs";
import { cacheText } from "../../tools/pipeline/text.mjs";
import { quotationCheck, RULE_QUOTE_WORDS } from "../../tools/pipeline/gates.mjs";
import { saveBook, validateRecord } from "../../tools/pipeline/registry.mjs";
import { inventory } from "../../tools/pipeline/inventory.mjs";
import { ASSERT } from "./fixtures/assert.mjs";

// Synthetic fixtures only: invented spells.
const BODY = "Alpha beta gamma delta epsilon zeta eta theta iota kappa lambda mu nu xi omicron pi rho sigma";
let textDir;
beforeEach(() => { textDir = mkdtempSync(join(tmpdir(), "triage-")); });
afterEach(() => rmSync(textDir, { recursive: true, force: true }));

const record = (name, over = {}) => {
  const slug = name.toLowerCase().replace(/ /g, "-");
  const sha = cacheText(textDir, over.body ?? `${BODY} ${name}`);
  const { body, ...rest } = over;
  return {
    key: `tst:spell:${slug}`, name, kind: "spell", book: "TST", page: 3, edition: "2024", identifier: slug,
    text: { sha256: sha, source: "5etools", chars: 10 }, items: [], verdict: null, evidence: {}, ...rest
  };
};
// No text and an importer's item only: nothing to verify it against, so unverifiable (a record with no item either is a
// placeholder, one with a matched official item is `data`: Ruling R55, see rulings.test.mjs and review-fixes.test.mjs).
const noText = (name, origin = "ddb-importer") => record(name, {
  text: null, items: [{ origin, match: "matched", identifier: "x", docId: "d", activities: [], effects: [] }]
});
const core = new Set(["in-core"]);
// A stand-in for the engine's entry keys (core.entryKeys).
const ENTRY_KEYS = new Set(["triggers", "aura", "noDamage"]);
const AT = "2026-01-01T00:00:00.000Z";

describe("textChangedAt", () => {
  it("is cleared when ingest writes a verdict", () => {
    const r = record("Old Glow", { verdict: "data", why: "w", textChangedAt: "2026-01-01", evidence: {} });
    const out = ingest([r], [{ key: r.key, verdict: "none", why: "again", confidence: 0.9 }], {
      textDir, by: "agent-1", at: AT, entryKeys: ENTRY_KEYS, overwrite: true,
    });
    expect(out.applied).toEqual([r.key]);
    expect("textChangedAt" in out.records[0]).toBe(false);
  });
});

describe("autoTriage", () => {
  // A record triaged alone: its identifier is used by no other record of its kind.
  const tri = (r, extra = {}) => autoTriage(r, { coreIdentifiers: core, textDir, ...triageContext([r]), ...extra });
  it("returns core when the engine has an entry, whatever the text", () => {
    expect(tri(record("In Core")))
      .toEqual({ verdict: "core", why: "DAS · Core has an entry under this identifier", by: "rule" });
    expect(tri(noText("In Core"))?.verdict).toBe("core");
  });

  it("leaves SRD content that Core lacks to a reader", () => {
    expect(tri(record("Open Spell", { srd: true }))).toBeNull();
    expect(tri(record("Open Spell"), { srd: true })).toBeNull();
  });

  it("returns unverifiable when there is no text, or it is not in the cache", () => {
    expect(tri(noText("Dim Glow")))
      .toMatchObject({ verdict: "unverifiable", by: "rule" });
    const lost = record("Dim Glow", { text: { sha256: "a".repeat(64), source: "5etools", chars: 1 } });
    expect(tri(lost)?.verdict).toBe("unverifiable");
    expect(tri(noText("Open Spell"), { srd: true })?.verdict).toBe("unverifiable");
  });

  it("returns null for anything else and never overwrites a verdict", () => {
    expect(tri(record("Dim Glow"))).toBeNull();
    expect(tri(record("In Core", { verdict: "none" }))).toBeNull();
  });
});

describe("ingest", () => {
  const ok = (key, over = {}) => ({ key, verdict: "none", why: "Pure narration.", confidence: 0.9, ...over });
  const run = (records, results, over = {}) =>
    ingest(records, results, { textDir, by: "agent-1", at: AT, entryKeys: ENTRY_KEYS, ...over });

  it("applies a verdict, why and evidence.triaged to a copy", () => {
    const records = [record("Dim Glow")];
    const out = run(records, [ok("tst:spell:dim-glow", { keys: ["aura"], similar: ["close-one"] })]);
    expect(out.rejected).toEqual([]);
    expect(out.applied).toEqual(["tst:spell:dim-glow"]);
    const [r] = out.records;
    expect(r).toMatchObject({ verdict: "none", why: "Pure narration." });
    expect(r.evidence.triaged).toEqual({ by: "agent-1", at: AT, confidence: 0.9, keys: ["aura"], similar: ["close-one"] });
    expect(validateRecord(r)).toEqual([]);
    expect(records[0].verdict).toBeNull();
  });

  it("bounds the strings a reader can write", () => {
    const records = [record("Dim Glow"), record("Other One")];
    const bad = (over) => run(records, [ok("tst:spell:dim-glow", over)]).rejected;
    expect(bad({ keys: ["triggers.on"] })).toEqual([]);
    expect(bad({ keys: ["1bad"] })).toHaveLength(1);
    expect(bad({ keys: ["has space"] })).toHaveLength(1);
    expect(bad({ keys: ["a".repeat(65)] })).toHaveLength(1);
    expect(bad({ keys: Array(13).fill("aura") })).toHaveLength(1);
    expect(bad({ keys: Array(12).fill("aura") })).toEqual([]);
    expect(bad({ keys: ["noDamage", "triggers.0.do"] })).toEqual([]);
    expect(bad({ keys: ["inventedKey"] })).toHaveLength(1);
    expect(bad({ keys: ["inventedKey.triggers"] })).toHaveLength(1);
    expect(run(records, [ok("tst:spell:dim-glow", { keys: ["aura"] })], { entryKeys: undefined }).rejected).toHaveLength(1);
    expect(run(records, [ok("tst:spell:dim-glow")], { entryKeys: undefined }).rejected).toEqual([]);
    expect(bad({ similar: ["tst:spell:other-one", "some-identifier"] })).toEqual([]);
    expect(bad({ similar: ["Not Kebab"] })).toHaveLength(1);
    expect(bad({ similar: ["tst:spell:missing"] })).toHaveLength(1);
    expect(bad({ similar: ["a".repeat(65)] })).toHaveLength(1);
    expect(bad({ similar: Array(6).fill("some-identifier") })).toHaveLength(1);
    expect(bad({ similar: Array(5).fill("some-identifier") })).toEqual([]);
    for (const by of ["", "-x", "a b", "x".repeat(65), "a/b"]) {
      expect(() => run(records, [ok("tst:spell:dim-glow")], { by })).toThrow(/by must match/);
    }
  });

  it("exempts a record key from the quotation check of similar, not the same words as kebab-case entries", () => {
    const twelve = BODY.split(" ").slice(0, 12).join(" ");
    const spelled = record(twelve);   // its key spells 12 consecutive words of the text of Dim Glow
    expect(spelled.key).toBe(`tst:spell:${twelve.toLowerCase().replaceAll(" ", "-")}`);
    const records = [record("Dim Glow"), spelled];
    expect(run(records, [ok("tst:spell:dim-glow", { similar: [spelled.key] })]).rejected).toEqual([]);
    const words = twelve.toLowerCase().split(" ");
    const kebab = [words.slice(0, 4), words.slice(4, 8), words.slice(8)].map((w) => w.join("-"));
    expect(run(records, [ok("tst:spell:dim-glow", { similar: kebab })]).rejected[0].reason).toMatch(/similar contains a quotation/);
  });

  it("rejects a quotation hidden in kebab-case similar entries, but not record keys", () => {
    const records = [record("Dim Glow"), record("Other One")];
    const hidden = ["alpha-beta-gamma-delta", "epsilon-zeta-eta-theta", "iota-kappa-lambda-mu"];
    const out = run(records, [ok("tst:spell:dim-glow", { similar: hidden })]);
    expect(out.rejected[0].reason).toMatch(/similar contains a quotation/);
    expect(run(records, [ok("tst:spell:dim-glow", { similar: hidden.slice(0, 1) })]).rejected).toEqual([]);
    expect(run(records, [ok("tst:spell:dim-glow", { similar: ["tst:spell:other-one"] })]).rejected).toEqual([]);
  });

  it("rejects a result with an unknown field", () => {
    const out = run([record("Dim Glow")], [ok("tst:spell:dim-glow", { notes: "x" })]);
    expect(out.rejected[0].reason).toMatch(/unknown field "notes"/);
  });

  it("takes why as one line of printable characters only", () => {
    const records = [record("Dim Glow")];
    for (const why of ["Two\nlines.", "Carriage\rreturn.", "Tab\there.", "Bell\u0007.", "Bidi \u202Eoverride.", "Line\u2028sep."]) {
      const out = run(records, [ok("tst:spell:dim-glow", { why })]);
      expect(out.rejected[0]?.reason, JSON.stringify(why)).toMatch(/single line of printable characters/);
    }
    expect(run(records, [ok("tst:spell:dim-glow", { why: "Plain — with ünïcode, and a dash." })]).rejected).toEqual([]);
  });

  it("echoes at most 80 characters of a key or of an unknown field name", () => {
    const long = `tst:spell:${"z".repeat(300)}`;
    const field = "f".repeat(300);
    const out = run([record("Dim Glow")], [ok(long), ok("tst:spell:dim-glow", { [field]: 1 }), { ...ok("x"), key: { a: 1 } }]);
    expect(out.rejected[0].key).toHaveLength(80);
    expect(out.rejected[0].reason.length).toBeLessThan(120);
    expect(out.rejected[1].reason).toBe(`unknown field "${"f".repeat(80)}"`);
    expect(out.rejected[2].key).toBeNull();
  });

  it("rejects the verdict core from a reader", () => {
    const out = run([record("Dim Glow")], [ok("tst:spell:dim-glow", { verdict: "core" })]);
    expect(out.rejected[0].reason).toMatch(/core/);
    expect(out.applied).toEqual([]);
  });

  it("rejects unknown keys, unknown verdicts, bad confidence and a long why", () => {
    const records = [record("Dim Glow")];
    const results = [
      ok("tst:spell:nope"), ok("tst:spell:dim-glow", { verdict: "maybe" }), ok("tst:spell:dim-glow", { confidence: 1.5 }),
      ok("tst:spell:dim-glow", { why: "x".repeat(201) }), ok("tst:spell:dim-glow", { why: "" })
    ];
    const out = run(records, results);
    expect(out.rejected.map((r) => r.key)).toEqual(Array(5).fill(null).map((_, i) => results[i].key));
    expect(out.rejected[0].reason).toMatch(/unknown key/);
    expect(out.rejected[1].reason).toMatch(/unknown verdict/);
    expect(out.rejected[2].reason).toMatch(/confidence/);
    expect(out.rejected[3].reason).toMatch(/200/);
    expect(out.applied).toEqual([]);
    expect(out.records[0].verdict).toBeNull();
  });

  it("accepts 7 consecutive words of the text and rejects 8, ignoring case and spacing", () => {
    const records = [record("Dim Glow")];
    const seven = "alpha beta gamma delta epsilon zeta eta";
    const eight = `${seven} theta`;
    expect(run(records, [ok("tst:spell:dim-glow", { why: seven })]).rejected).toEqual([]);
    const shout = "It says: ALPHA  beta   gamma delta epsilon zeta eta THETA.";
    const bad = run(records, [ok("tst:spell:dim-glow", { why: shout })]);
    expect(bad.rejected[0].reason).toMatch(/quotation of 8 or more/);
    expect(run(records, [ok("tst:spell:dim-glow", { why: eight })]).rejected).toHaveLength(1);
    const later = run(records, [ok("tst:spell:dim-glow", { why: "so xi omicron pi rho sigma dim glow" })]);
    expect(later.rejected).toEqual([]);
  });

  it("uses the gates' quotation check: one limit, the same words", () => {
    const records = [record("Dim Glow")];
    expect(RULE_QUOTE_WORDS).toBe(8);
    // camelCase and digit boundaries count as word breaks in the gates' normaliser
    const glued = "alphaBeta gamma delta epsilon zeta eta theta";
    expect(quotationCheck(BODY)(glued)).toBe(true);
    expect(run(records, [ok("tst:spell:dim-glow", { why: glued })]).rejected).toHaveLength(1);
  });

  it("allows only unverifiable for an entry without text", () => {
    const records = [noText("Dim Glow")];
    const out = run(records, [ok("tst:spell:dim-glow")]);
    expect(out.rejected[0].reason).toMatch(/no text/i);
    const fine = run(records, [ok("tst:spell:dim-glow", { verdict: "unverifiable" })]);
    expect(fine.rejected).toEqual([]);
    expect(fine.records[0].verdict).toBe("unverifiable");
  });

  it("rejects text that is missing from the cache", () => {
    const lost = record("Dim Glow", { text: { sha256: "b".repeat(64), source: "5etools", chars: 1 } });
    expect(run([lost], [ok("tst:spell:dim-glow")]).rejected[0].reason).toMatch(/no text/i);
  });

  it("does not overwrite a verdict unless asked to", () => {
    const records = [record("Dim Glow", { verdict: "data", why: "by a person" })];
    const out = run(records, [ok("tst:spell:dim-glow")]);
    expect(out.rejected[0].reason).toMatch(/already has a verdict/);
    expect(out.records[0].verdict).toBe("data");
    const again = run(records, [ok("tst:spell:dim-glow")], { overwrite: true });
    expect(again.rejected).toEqual([]);
    expect(again.records[0].verdict).toBe("none");
  });

  it("keeps a drafted rule's verdict entry or code, even with overwrite, and rejects what would make it invalid", () => {
    const drafted = (verdict, rule) => record("Dim Glow", { verdict, rule: { adds: "x", origins: ["official"],
        assert: ASSERT, ...rule } });
    const table = drafted("entry", { handledIn: "table", entry: { triggers: [] } });
    for (const verdict of ["unverifiable", "none", "data", "engine"]) {
      const out = run([table], [ok("tst:spell:dim-glow", { verdict })], { overwrite: true });
      expect(out.rejected[0]?.reason, verdict).toBe("record has a rule; its verdict can only be entry or code");
      expect(out.queued).toEqual([]);
      expect(out.records[0].verdict).toBe("entry");
    }
    const code = drafted("code", { handledIn: "code" });
    const out = run([code], [ok("tst:spell:dim-glow", { verdict: "entry" })], { overwrite: true });
    expect(out.rejected[0].reason).toMatch(/would be invalid: rule.entry: required/);
    expect(out.records[0].verdict).toBe("code");
    expect(run([table], [ok("tst:spell:dim-glow", { verdict: "code" })], { overwrite: true }).applied).toHaveLength(1);
  });

  it("queues low confidence and every engine verdict instead of applying them", () => {
    const records = [record("Dim Glow"), record("Cold Snap"), record("Hot Pan")];
    const out = run(records, [
      ok("tst:spell:dim-glow", { confidence: QUEUE_THRESHOLD - 0.01 }),
      ok("tst:spell:cold-snap", { verdict: "engine", confidence: 0.99, why: "Needs a new fact." }),
      ok("tst:spell:hot-pan", { verdict: "code", confidence: QUEUE_THRESHOLD })
    ]);
    expect(out.queued).toEqual([
      {
        key: "tst:spell:dim-glow", verdict: "none", why: "Pure narration.", confidence: 0.69, by: "agent-1",
        reason: "low-confidence"
      },
      { key: "tst:spell:cold-snap", verdict: "engine", why: "Needs a new fact.", confidence: 0.99, by: "agent-1", reason: "engine" }
    ]);
    expect(out.applied).toEqual(["tst:spell:hot-pan"]);
    expect(out.records.map((r) => r.verdict)).toEqual([null, null, "code"]);
  });
});

describe("srd on inventory records", () => {
  const entry = (srd) => ({ name: "Glimmer Bolt", book: "TST", page: 1, edition: "2024", srd, text: "Invented." });
  const inv = (srd, previous = []) =>
    inventory({ book: "TST", kind: "spell", dataset: [entry(srd)], dumps: {}, textDir, previous });

  it("copies the dataset flag and refreshes it on a re-run", () => {
    const first = inv(true).records;
    expect(first[0].srd).toBe(true);
    expect(validateRecord(first[0])).toEqual([]);
    expect(inv(false, first).records[0].srd).toBe(false);
  });

  it("rejects a non-boolean srd", () => {
    expect(validateRecord({ ...inv(true).records[0], srd: "yes" })).toContain("srd: must be a boolean");
  });
});

describe("pipeline CLI: triage and ingest on temporary folders", () => {
  let tmp, registry, env;
  const run = (args, over = {}) =>
    spawnSync("node", ["tools/pipeline/cli.mjs", ...args], { encoding: "utf8", env: { ...env, ...over } });
  const readBook = () => JSON.parse(readFileSync(join(registry, "tst.json"), "utf8"));
  const resultsFile = (body) => { const f = join(tmp, "results.json"); writeFileSync(f, JSON.stringify(body)); return f; };

  beforeEach(() => {
    tmp = mkdtempSync(join(tmpdir(), "triage-cli-"));
    registry = join(tmp, "registry");
    const coreDir = process.env.DAS_CORE;
    env = {
      PATH: process.env.PATH, RULEPACK_TEXT: textDir, RULEPACK_REGISTRY: registry, ...(coreDir ? { DAS_CORE: coreDir } : {})
    };
    saveBook(registry, { book: "TST", records: [record("Dim Glow"), noText("Gone Dark"), record("Cold Snap")] });
  });
  afterEach(() => rmSync(tmp, { recursive: true, force: true }));

  it("triage --no-text judges the textless records only, and turns the rules' own unverifiable into data (R55)", () => {
    const stale = { ...noText("Plain Blade", "official"), kind: "item", verdict: "unverifiable", why: "the rulebook entry has no text of its own",
      evidence: { triaged: { by: "rule", at: AT } } };
    const read = { ...stale, name: "Read Blade", key: stale.key.replace("plain-blade", "read-blade"),
      evidence: { triaged: { by: "reader-t1", at: AT, confidence: 0.9 } } };
    saveBook(registry, { book: "TST", records: [record("Dim Glow"), stale, read] });
    const out = run(["triage", "TST", "--no-text"]);
    expect(out.status, out.stderr).toBe(0);
    const [withText, redone, kept] = readBook().records;
    expect(withText.verdict ?? null).toBeNull();
    expect(redone).toMatchObject({ verdict: "data", evidence: { triaged: { by: "rule" } } });
    expect(redone.evidence.triaged.at).not.toBe(AT);
    expect(kept).toMatchObject({ verdict: "unverifiable", evidence: { triaged: { by: "reader-t1" } } });
    expect(run(["triage", "TST", "--no-text", "--redo-rule"]).status).toBe(2);
  });

  it("triage and ingest need their environment variables", () => {
    expect(run(["triage", "TST"], { DAS_CORE: "" }).status).toBe(2);
    expect(run(["triage", "TST"], { DAS_CORE: "" }).stderr).toContain("DAS_CORE");
    expect(run(["triage"]).status).toBe(2);
    const r = run(["ingest", resultsFile({})], { RULEPACK_TEXT: "" });
    expect(r.status).toBe(2);
    expect(r.stderr).toContain("RULEPACK_TEXT");
    const noCore = run(["ingest", resultsFile({})], { DAS_CORE: "" });
    expect(noCore.status).toBe(2);
    expect(noCore.stderr).toContain("DAS_CORE");
  });

  it.skipIf(!process.env.DAS_CORE)("triage applies the rules, saves and prints the counts", () => {
    const r = run(["triage", "TST"]);
    expect(r.status).toBe(0);
    expect(r.stdout).toMatch(/unverifiable: 1/);
    expect(r.stdout).toMatch(/left: 2/);
    const book = readBook();
    const gone = book.records.find((x) => x.key === "tst:spell:gone-dark");
    expect(gone).toMatchObject({ verdict: "unverifiable", state: "triaged" });
    expect(gone.evidence.triaged).toMatchObject({ by: "rule" });
    expect(book.records.find((x) => x.key === "tst:spell:dim-glow").verdict).toBeNull();
  });

  // ingest reads the engine's entry keys: it needs DAS_CORE.
  const withCore = it.skipIf(!process.env.DAS_CORE && !process.env.CI);

  withCore("ingest applies, queues, merges the queue and exits 1 on a rejection", () => {
    const file = resultsFile({
      batch: "tst-triage-001", by: "agent-1", results: [
        { key: "tst:spell:dim-glow", verdict: "none", why: "Narration.", confidence: 0.9 },
        { key: "tst:spell:cold-snap", verdict: "engine", why: "Needs a fact.", confidence: 0.9 },
        { key: "tst:spell:nope", verdict: "none", why: "x", confidence: 0.9 }
      ]
    });
    const r = run(["ingest", file]);
    expect(r.status).toBe(1);
    expect(JSON.parse(r.stdout)).toMatchObject({ applied: 1, queued: 1, rejected: [{ key: "tst:spell:nope" }] });
    expect(readBook().records.find((x) => x.key === "tst:spell:dim-glow")).toMatchObject({ verdict: "none", state: "triaged" });
    const queue = () => JSON.parse(readFileSync(join(registry, "queue.json"), "utf8"));
    expect(queue().map((q) => q.key)).toEqual(["tst:spell:cold-snap"]);

    const second = resultsFile({
      batch: "tst-triage-002", by: "agent-2", results: [
        { key: "tst:spell:cold-snap", verdict: "engine", why: "Still needs a fact.", confidence: 0.8 }
      ]
    });
    expect(run(["ingest", second]).status).toBe(0);
    expect(queue()).toHaveLength(1);
    expect(queue()[0]).toMatchObject({ by: "agent-2", why: "Still needs a fact." });

    const third = resultsFile({
      batch: "tst-triage-003", by: "agent-3",
      results: [{ key: "tst:spell:cold-snap", verdict: "none", why: "Narration.", confidence: 0.9 }]
    });
    expect(run(["ingest", third]).status).toBe(0);
    expect(queue()).toEqual([]);
  });

  withCore("ingest refuses a file with an unknown field, any overwrite field or a bad by, and applies nothing", () => {
    const result = { key: "tst:spell:dim-glow", verdict: "none", why: "Narration.", confidence: 0.9 };
    for (const extra of [{ note: "x" }, { overwrite: "yes" }, { overwrite: true }, { overwrite: false }, { by: "bad name" }]) {
      const r = run(["ingest", resultsFile({ batch: "b", by: "agent-1", results: [result], ...extra })]);
      expect(r.status, JSON.stringify(extra)).toBe(2);
    }
    const r = run(["ingest", resultsFile({ batch: "b", by: "agent-1", results: [result], overwrite: true })]);
    expect(r.stderr).toMatch(/--overwrite/);
    const long = run(["ingest", resultsFile({ batch: "b", by: "agent-1", results: [], ["x".repeat(500)]: 1 })]);
    expect(long.stderr).toContain(`"${"x".repeat(80)}"`);
    expect(long.stderr).not.toContain("x".repeat(81));
    expect(readBook().records.every((x) => x.verdict === null)).toBe(true);
  });

  withCore("ingest replaces a verdict only with --overwrite on the command line", () => {
    const result = (verdict) => ({ key: "tst:spell:dim-glow", verdict, why: "Narration.", confidence: 0.9 });
    expect(run(["ingest", resultsFile({ batch: "b", by: "agent-1", results: [result("none")] })]).status).toBe(0);
    const again = resultsFile({ batch: "b", by: "agent-1", results: [result("data")] });
    expect(run(["ingest", again]).status).toBe(1);
    expect(readBook().records.find((x) => x.key === "tst:spell:dim-glow").verdict).toBe("none");
    expect(run(["ingest", again, "--overwrite"]).status).toBe(0);
    expect(readBook().records.find((x) => x.key === "tst:spell:dim-glow").verdict).toBe("data");
    expect(run(["ingest", "--overwrite"]).status).toBe(2);
  });

  withCore("ingest takes every verdict a reader may return without crashing, and writes the books and the queue", () => {
    const names = ["Ab Data", "Ab None", "Ab Entry", "Ab Code", "Ab Engine", "Ab Unverifiable"];
    saveBook(registry, { book: "TST", records: names.map((n) => record(n)) });
    const verdicts = ["data", "none", "entry", "code", "engine", "unverifiable"];
    const results = names.map((n, i) => ({
      key: `tst:spell:${n.toLowerCase().replace(/ /g, "-")}`, verdict: verdicts[i], why: "A reason in my own words.",
      confidence: 0.9, ...(verdicts[i] === "entry" ? { keys: ["triggers"] } : {})
    }));
    const r = run(["ingest", resultsFile({ batch: "tst-triage-001", by: "agent-1", results })]);
    expect(r.status, r.stderr).toBe(0);
    expect(r.stderr).toBe("");
    expect(JSON.parse(r.stdout)).toMatchObject({ applied: 5, queued: 1, rejected: [] });
    const byKey = new Map(readBook().records.map((x) => [x.key, x]));
    for (const res of results.filter((x) => x.verdict !== "engine")) {
      expect(byKey.get(res.key)).toMatchObject({ verdict: res.verdict, state: "triaged" });
    }
    const queue = JSON.parse(readFileSync(join(registry, "queue.json"), "utf8"));
    expect(queue.map((q) => [q.key, q.reason])).toEqual([["tst:spell:ab-engine", "engine"]]);
  });

  withCore("ingest rejects keys that are not the engine's entry keys", () => {
    const result = (keys) => ({ key: "tst:spell:dim-glow", verdict: "entry", why: "Fits a trigger.", confidence: 0.9, keys });
    const bad = run(["ingest", resultsFile({ batch: "b", by: "agent-1", results: [result(["inventedKeyOfMine"])] })]);
    expect(bad.status).toBe(1);
    expect(JSON.parse(bad.stdout).rejected[0].reason).toMatch(/entry keys of the engine/);
    const good = run(["ingest", resultsFile({ batch: "b", by: "agent-1", results: [result(["triggers.0.on", "aura"])] })]);
    expect(good.status, good.stdout).toBe(0);
  });

  it("ingest refuses a results file of the wrong shape", () => {
    expect(run(["ingest", resultsFile({ batch: "b", results: [] })]).status).toBe(2);
    expect(run(["ingest"]).status).toBe(2);
    expect(existsSync(join(registry, "queue.json"))).toBe(false);
  });
});
