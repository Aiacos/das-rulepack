// Ruling R52: an engineered rule written against the DDB Importer item of a record whose book has no Foundry package, and its
// hand-written scenario that lends the item from the DDB Importer world compendium. Synthetic fixtures only: invented books
// (`TSN` has no package, `TSP` has one), names, words, ids and engine keys.
import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { cacheText } from "../../tools/pipeline/text.mjs";
import { ruleFingerprint, saveBook, stateOf, validateRecord } from "../../tools/pipeline/registry.mjs";
import { gateSchema, packagedBooks, runGates } from "../../tools/pipeline/gates.mjs";
import { emissionOf } from "../../tools/pipeline/generate.mjs";
import { ENGINEERED_DDB_UNCOVERED, ENGINEERED_UNCOVERED, ingestEngineered } from "../../tools/pipeline/engineered.mjs";
import {
  ddbWorldPackIndex, HANDWRITTEN_MARK, handWrittenProblems, scenarioIdOf, worldItemUuid
} from "../../tools/pipeline/scenarios.mjs";

const BODY = "Alpha beta gamma delta epsilon zeta eta theta iota kappa lambda mu nu xi omicron pi rho sigma tau upsilon";
const AT = "2026-01-01T00:00:00.000Z";
const BY = "engineer-1";
const ACT = "Ea11Eb22Ec33Ed44";
const DOC = "Do11Do22Do33Do44";
const DDB_ACT = "Ad11Bd22Cd33Dd44";
const DOC_DDB = "Dd11Dd22Dd33Dd44";
const PL_ACT = "Pa11Pb22Pc33Pd44";
const DOC_PL = "Pl11Pl22Pl33Pl44";
const PACK = "tst-world-spells";
const PACKAGED = packagedBooks([{ id: "tst-pkg", book: "tsp" }, { id: "tst-adventure", book: null }]);
const core = {
  version: "9.9.9", facts: [], identifiers: new Set(), vocabulary: new Set(),
  entryKeys: new Set(["saveDamage", "dataFixes", "glimmerWard", "quuxStride"]),
  validateEntry: () => [],
  getPath: (o, path) => String(path).split(".").reduce((x, k) => (x == null ? undefined : x[k]), o),
  matchesFrom: (current, from) => JSON.stringify(current) === JSON.stringify(from),
  moments: [], statuses: [], creatureTypes: [], moveModes: [], effectEnds: [], damageTypes: []
};

let textDir;
beforeEach(() => { textDir = mkdtempSync(join(tmpdir(), "engineered-ddb-")); });
afterEach(() => rmSync(textDir, { recursive: true, force: true }));

const ITEMS = {
  official: { docId: DOC, act: ACT, sha: "a" },
  "ddb-importer": { docId: DOC_DDB, act: DDB_ACT, sha: "b" },
  plutonium: { docId: DOC_PL, act: PL_ACT, sha: "c" }
};
const item = (origin) => ({ origin, match: "matched", identifier: "wizzle-spark", docId: ITEMS[origin].docId,
  activities: [ITEMS[origin].act], effects: [], data: { sha256: ITEMS[origin].sha.repeat(64) } });
const record = (over = {}) => ({
  key: "tsn:spell:wizzle-spark", name: "Wizzle Spark", kind: "spell", book: "TSN", page: 7, edition: "2014",
  identifier: "wizzle-spark", text: { sha256: cacheText(textDir, BODY), source: "5etools", chars: 10 },
  items: [item("ddb-importer"), item("plutonium")], verdict: "entry", why: "a spark that wizzles",
  evidence: { triaged: { by: "reader-1", at: AT, confidence: 0.9 } }, ...over
});
const result = (over = {}) => ({ key: "tsn:spell:wizzle-spark", entry: { glimmerWard: true, quuxStride: DDB_ACT },
  adds: "The wizzle sparks and the quux stays out.", why: "the engine key does what the entry asks", ...over });
const run = (records, results, opts = {}) => ingestEngineered(records, results,
  { textDir, by: BY, at: AT, core, packagedBooks: PACKAGED, ...opts });
const reasons = (out) => out.rejected.map((r) => r.reason).join(" | ");
const gateContext = () => ({ core, documents: {}, textDir, ci: false, legacy: new Map(), owners: ["owner"],
  packagedBooks: PACKAGED });
const gated = () => {
  const out = run([record()], [result()]);
  expect(reasons(out)).toBe("");
  const { updated, failures } = runGates(out.records, gateContext());
  expect(failures).toEqual({});
  return updated[0];
};

describe("ingest --engineered under Ruling R52", () => {
  it("writes the rule for the DDB Importer item of a book with no package, every other origin uncovered", () => {
    const out = run([record()], [result()]);
    expect(out.rejected).toEqual([]);
    const next = out.records[0];
    expect(next.rule).toMatchObject({ handledIn: "table", origins: ["ddb-importer"],
      uncovered: [{ origin: "plutonium", because: ENGINEERED_DDB_UNCOVERED }], engineered: { by: BY, at: AT } });
    expect(next.evidence.drafted).toBeUndefined();
    expect(validateRecord(next)).toEqual([]);
    expect(stateOf(next)).toBe("drafted");
  });

  it("gates it, holds it until a play of its rule, then emits it as an R43 rule is", () => {
    const r = gated();
    expect(stateOf(r)).toBe("gated");
    expect(emissionOf(r)).toEqual({ emitted: false, because: "not-played" });
    const played = { ...r, evidence: { ...r.evidence, played: { at: AT, core: "9.9.9", world: "w", scenario: scenarioIdOf(r),
      client: "gm", rule: ruleFingerprint(r.rule) } } };
    expect(emissionOf(played)).toEqual({ emitted: true, because: "played" });
  });

  it("holds the ids gate to the DDB Importer item", () => {
    expect(reasons(run([record()], [result({ entry: { glimmerWard: true, quuxStride: PL_ACT } })])))
      .toContain(`${PL_ACT} belongs to no origin`);
    expect(reasons(run([record()], [result({ entry: { glimmerWard: true, quuxStride: ACT } })])))
      .toContain(`${ACT} belongs to no origin`);
  });

  it("keeps Ruling R43 when the record has a matched official item", () => {
    const out = run([record({ items: [item("official"), item("ddb-importer")] })],
      [result({ entry: { glimmerWard: true, quuxStride: ACT } })]);
    expect(reasons(out)).toBe("");
    expect(out.records[0].rule).toMatchObject({ origins: ["official"],
      uncovered: [{ origin: "ddb-importer", because: ENGINEERED_UNCOVERED }] });
  });

  it("refuses a record whose book has a Foundry package", () => {
    const r = record({ key: "tsp:spell:wizzle-spark", book: "TSP" });
    const out = run([r], [result({ key: r.key })]);
    expect(out.applied).toEqual([]);
    expect(reasons(out)).toContain("TSP has a Foundry package");
    expect(out.records[0]).toEqual(r);
  });

  it("refuses a data fix", () => {
    const fix = { dataFixes: [{ path: "system.range.value", value: 30, from: 60 }], quuxStride: DDB_ACT };
    expect(reasons(run([record()], [result({ entry: fix })]))).toContain("never on a Ruling R52 rule");
  });

  it("refuses a monster feature", () => {
    const r = record({ key: "tsn:monster:quux:trait:spark", kind: "monster", owner: "Quux" });
    expect(reasons(run([r], [result({ key: r.key })]))).toContain("a monster feature is out of Ruling R52");
  });

  it("refuses a record with neither an official nor a DDB Importer item", () => {
    const r = record({ items: [item("plutonium")] });
    expect(reasons(run([r], [result({ entry: { glimmerWard: true, quuxStride: PL_ACT } })])))
      .toContain("no matched DDB Importer item");
  });
});

describe("the gates on a Ruling R52 rule", () => {
  it("fail it once its book is given a package, or on any origin list other than one of the two", () => {
    const r = gated();
    expect(gateSchema(r, gateContext())).toEqual([]);
    expect(gateSchema(r, { ...gateContext(), packagedBooks: new Set(["TSN"]) }).join(" ")).toContain("Foundry package");
    const { uncovered, ...rest } = r.rule;
    const both = { ...r, rule: { ...rest, origins: ["ddb-importer", "plutonium"] } };
    expect(gateSchema(both, gateContext()).join(" ")).toContain("Ruling R52");
  });
});

describe("the hand-written scenario of a Ruling R52 rule", () => {
  const UUID = worldItemUuid(PACK, DOC_DDB);
  const json = (r) => ({ scenario: scenarioIdOf(r), key: r.key, rule: ruleFingerprint(r.rule), handWritten: true, checks: 1,
    covers: "one quux fails the save and takes the spark" });
  const moduleNaming = (uuid) => `${HANDWRITTEN_MARK}\nconst ITEM = "${uuid}";\nexport default {};\n`;
  const packOf = ddbWorldPackIndex([[`ddb.${PACK}.json`, [{ _id: DOC_DDB }]], ["tst-pkg.spells.json", [{ _id: DOC }]]]);

  it("maps a DDB Importer dump to its world compendium", () => {
    expect(packOf(DOC_DDB)).toBe(PACK);
    expect(packOf(DOC)).toBeNull();
    expect(UUID).toBe(`Compendium.world.${PACK}.Item.${DOC_DDB}`);
  });

  it("accepts the item lent from the world compendium, and refuses any other naming", () => {
    const r = gated();
    expect(handWrittenProblems(json(r), { record: r, module: moduleNaming(UUID), ddbPackOf: packOf })).toEqual([]);
    expect(handWrittenProblems(json(r), { record: r, module: moduleNaming(UUID) })).toEqual([]);
    const wrongPack = worldItemUuid("tst-world-feats", DOC_DDB);
    expect(handWrittenProblems(json(r), { record: r, module: moduleNaming(wrongPack), ddbPackOf: packOf }).join(" "))
      .toContain(UUID);
    expect(handWrittenProblems(json(r), { record: r, module: moduleNaming(`Compendium.tst-pkg.spells.Item.${DOC_DDB}`) })
      .join(" ")).toContain("from the world compendium");
    expect(handWrittenProblems(json(r), { record: r, module: moduleNaming(`Compendium.world.${PACK}.Item.short`) }).join(" "))
      .toContain("is not Compendium.world.<pack>.Item.<16-character id>");
  });

  it("npm run scenarios --check reads the world pack from the DDB Importer dumps", () => {
    const tmp = mkdtempSync(join(tmpdir(), "engineered-ddb-cli-"));
    try {
      const registry = join(tmp, "registry");
      const playDir = join(tmp, "play");
      const dumps = join(tmp, "dumps");
      mkdirSync(dumps);
      writeFileSync(join(dumps, `ddb.${PACK}.json`), JSON.stringify([{ _id: DOC_DDB, name: "Wizzle Spark", type: "spell" }]));
      const env = { PATH: process.env.PATH, RULEPACK_REGISTRY: registry, RULEPACK_PLAY: playDir, RULEPACK_DUMPS: dumps };
      const r = gated();
      saveBook(registry, { book: "TSN", records: [r] });
      mkdirSync(join(playDir, "tsn"), { recursive: true });
      const slug = scenarioIdOf(r).split("/")[1];
      writeFileSync(join(playDir, "tsn", `${slug}.json`), `${JSON.stringify(json(r), null, 2)}\n`);
      const check = (uuid) => {
        writeFileSync(join(playDir, "tsn", `${slug}.mjs`), moduleNaming(uuid));
        return spawnSync("node", ["tools/pipeline/cli.mjs", "scenarios", "TSN", "--check"], { encoding: "utf8", env });
      };
      const ok = check(UUID);
      expect(ok.status, ok.stdout + ok.stderr).toBe(0);
      const bad = check(worldItemUuid("tst-world-feats", DOC_DDB));
      expect(bad.status).toBe(1);
      expect(bad.stdout).toContain(UUID);
    } finally {
      rmSync(tmp, { recursive: true, force: true });
    }
  });
});
