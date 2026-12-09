// The Plutonium origin: a per-book dump written by a data-only import (docs/PIPELINE.md, "The Plutonium origin").
import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  dataFingerprint, dumpsFor, grantIndex, itemSummary, mechanicsFingerprint, officialFilesFor, plutoniumFilesFor, reprintIndex
} from "../../tools/pipeline/dumps.mjs";
import { inventory } from "../../tools/pipeline/inventory.mjs";
import { resolveItem, ResolveError, RESOLVABLE } from "../../tools/pipeline/resolve.mjs";
import { unaccountedOrigins } from "../../tools/pipeline/identifiers.mjs";
import { validateRecord, saveBook } from "../../tools/pipeline/registry.mjs";
import { cacheText } from "../../tools/pipeline/text.mjs";
import { loadDocuments } from "../../tools/pipeline/cli.mjs";
import { enginePath } from "../../tools/pipeline/engine-paths.mjs";

// Synthetic fixtures only: invented names, ids and data.
const ACT = "actPlu0000000001";
const EFF = "effPlu0000000001";
const pluSpell = (over = {}) => ({
  _id: "PluSpell00000001", name: "Glimmer Bolt", type: "spell",
  system: {
    level: 2, school: "evo", source: { rules: "2024" },
    activities: { [ACT]: { type: "save", save: { ability: ["dex"] }, damage: { parts: [{ types: ["fire"] }] } } }
  },
  effects: [{ _id: EFF, name: "Dazzled", statuses: ["blinded"] }, { name: "Afterglow", statuses: ["deafened"] }],
  ...over
});
const pluFeature = (id, name, rulepack, over = {}) => ({
  _id: id, name, type: "feat", system: { source: { rules: "2024" }, activities: {} }, effects: [],
  flags: { rulepack }, ...over
});

let tmp;
beforeEach(() => { tmp = mkdtempSync(join(tmpdir(), "plutonium-")); });
afterEach(() => rmSync(tmp, { recursive: true, force: true }));
const write = (dir, file, docs) => { mkdirSync(dir, { recursive: true }); writeFileSync(join(dir, file), JSON.stringify(docs)); };

describe("the Plutonium dump files", () => {
  it("are listed for the plutonium origin and never taken for official files or reprints", () => {
    const dir = join(tmp, "dumps");
    for (const f of ["pkg-a.spells.json", "ddb.items.json", "dnd5e.spells.json", "plutonium.tst.json", "plutonium.zzt.json"]) {
      write(dir, f, [pluSpell()]);
    }
    expect(dumpsFor(dir, "official")).toEqual(["pkg-a.spells.json"]);
    expect(dumpsFor(dir, "plutonium")).toEqual(["plutonium.tst.json", "plutonium.zzt.json"]);
    expect(dumpsFor(dir, "ddb-importer")).toEqual(["ddb.items.json"]);
    // A package that happens to be named like the importer is still no official package of the book.
    expect(officialFilesFor(dir, [{ id: "plutonium", book: "TST" }], "TST")).toEqual([]);
    // The id the Plutonium dump shares with the official one is no reprint.
    expect(reprintIndex(dir, dumpsFor(dir, "official")).get("PluSpell00000001")).toEqual([
      expect.objectContaining({ package: "pkg-a" })
    ]);
  });

  it("are one file per book, named after the book code in lower case", () => {
    const dir = join(tmp, "dumps");
    for (const f of ["plutonium.tst.json", "plutonium.tst.extra.json", "plutonium.tsta.json", "plutonium.tst.txt"]) {
      write(dir, f, []);
    }
    expect(plutoniumFilesFor(dir, "TST")).toEqual(["plutonium.tst.json"]);
    expect(plutoniumFilesFor(dir, "tst")).toEqual(["plutonium.tst.json"]);
    expect(plutoniumFilesFor(dir, "ZZT")).toEqual([]);
  });
});

describe("itemSummary of a Plutonium document", () => {
  it("takes the identifier dnd5e would write from the name when the document stores none, and keeps a stored one", () => {
    expect(itemSummary(pluSpell(), "plutonium").identifier).toBe("glimmer-bolt");
    const stored = pluSpell({ system: { ...pluSpell().system, identifier: "own-bolt" } });
    expect(itemSummary(stored, "plutonium").identifier).toBe("own-bolt");
    const empty = pluSpell({ system: { ...pluSpell().system, identifier: "" } });
    expect(itemSummary(empty, "plutonium").identifier).toBe("glimmer-bolt");
    // The other origins keep exactly what they store.
    expect(itemSummary(pluSpell(), "official").identifier).toBeNull();
    expect(itemSummary(empty, "ddb-importer").identifier).toBe("");
  });

  it("leaves an effect without an id out of the summary, while both fingerprints still cover it", () => {
    const doc = pluSpell();
    const s = itemSummary(doc, "plutonium");
    expect(s.effects).toEqual([{ id: EFF, name: "Dazzled", statuses: ["blinded"] }]);
    expect(s.data).toBe(dataFingerprint(doc));
    expect(s.mechanics).toBe(mechanicsFingerprint(doc.system, doc.effects));
    // Changing only the id-less effect changes the data and mechanics fingerprints: the gates see it.
    const changed = pluSpell({ effects: [doc.effects[0], { name: "Afterglow", statuses: ["poisoned"] }] });
    const t = itemSummary(changed, "plutonium");
    expect(t.effects).toEqual(s.effects);
    expect(t.data).not.toBe(s.data);
    expect(t.mechanics).not.toBe(s.mechanics);
  });

  it("reads who grants a feature from flags.rulepack, for the plutonium origin only", () => {
    const sub = pluFeature("PluFeat000000001", "Starlit Step", { className: "Warden", subclassShortName: "Dusk", level: 3 });
    expect(itemSummary(sub, "plutonium").grantedBy).toEqual([{ class: "Warden", subclass: ["Dusk"], level: 3 }]);
    const cls = pluFeature("PluFeat000000002", "Steady Hand", { className: "Warden", level: "2" });
    expect(itemSummary(cls, "plutonium").grantedBy).toEqual([{ class: "Warden" }]);
    expect(itemSummary(pluFeature("PluFeat000000003", "Odd", { level: 1 }), "plutonium")).not.toHaveProperty("grantedBy");
    expect(itemSummary(pluFeature("PluFeat000000004", "Odd", undefined), "plutonium")).not.toHaveProperty("grantedBy");
    expect(itemSummary(sub, "official")).not.toHaveProperty("grantedBy");
  });

  it("prefers a granting document of the dump to the flags", () => {
    const sub = pluFeature("PluFeat000000001", "Starlit Step", { className: "Warden", level: 3 });
    const cls = {
      _id: "PluClass00000001", name: "Ranger Of Old", type: "class",
      system: { identifier: "ranger-of-old", advancement: { a: { type: "ItemGrant", level: 5,
        configuration: { items: [{ uuid: "Compendium.x.y.Item.PluFeat000000001" }] } } } }
    };
    expect(itemSummary(sub, "plutonium", grantIndex([cls, sub])).grantedBy).toEqual([{ class: "ranger-of-old", level: 5 }]);
  });
});

describe("inventory against a Plutonium dump", () => {
  const textDir = () => join(tmp, "text");
  const spellEntry = { name: "Glimmer Bolt", book: "TST", page: 10, edition: "2024", srd: false, level: 2, school: "V",
    text: "Invented words." };
  const run = (kind, dataset, dumps, previous = []) =>
    inventory({ book: "TST", kind, dataset, dumps, textDir: textDir(), previous });
  const pluOf = (item) => item.items.find((i) => i.origin === "plutonium");

  it("matches a spell, comparing it with the official item, and gives a valid record", () => {
    const official = { ...itemSummary(pluSpell({ _id: "OffSpell00000001" }), "official"), identifier: "glimmer-bolt" };
    const plu = itemSummary(pluSpell(), "plutonium");
    const [r] = run("spell", [spellEntry], { official: [official], "ddb-importer": [], plutonium: [plu] }).records;
    expect(validateRecord(r)).toEqual([]);
    expect(pluOf(r)).toEqual({
      origin: "plutonium", match: "matched", identifier: "glimmer-bolt", docId: "PluSpell00000001", activities: [ACT],
      effects: [EFF], data: { sha256: plu.data }
    });
    // The record's identifier is the official item's; Plutonium binds no source (its ids are no package's).
    expect(r.identifier).toBe("glimmer-bolt");
    expect(r).not.toHaveProperty("sources");
  });

  it("records the structural differences of the Plutonium item against the official one", () => {
    const official = itemSummary(pluSpell({ _id: "OffSpell00000001" }), "official");
    const other = pluSpell({ system: { ...pluSpell().system, activities: { [ACT]: { type: "attack" } } } });
    const [r] = run("spell", [spellEntry], { official: [official], plutonium: [itemSummary(other, "plutonium")] }).records;
    expect(pluOf(r)).toMatchObject({ match: "matched", differences: expect.arrayContaining(["activityTypes", "saves"]) });
  });

  it("matches a feat on a book that no package maps to, with no official item", () => {
    const feat = { name: "Lantern Heart", book: "TST", page: 3, edition: "2024", srd: false, text: "Invented feat." };
    const doc = { _id: "PluFeat000000009", name: "Lantern Heart", type: "feat", system: { source: { rules: "2024" } } };
    const { records, report } = run("feat", [feat], { official: [], "ddb-importer": [], plutonium: [itemSummary(doc, "plutonium")] });
    expect(records[0].items.map((i) => [i.origin, i.match])).toEqual([["plutonium", "matched"]]);
    expect(pluOf(records[0]).identifier).toBe("lantern-heart");
    expect(records[0].identifier).toBe("lantern-heart");
    expect(report.noOfficial).toEqual([records[0].key]);
  });

  it("tells two same-name subclass features apart by the subclass of flags.rulepack", () => {
    const feature = { name: "Starlit Step", book: "TST", page: 7, edition: "2024", srd: false, owner: "Warden/Dusk", level: 3,
      text: "Invented feature." };
    const dusk = pluFeature("PluFeat000000001", "Starlit Step", { className: "Warden", subclassShortName: "Dusk", level: 3 });
    const dawn = pluFeature("PluFeat000000002", "Starlit Step", { className: "Warden", subclassShortName: "Dawn", level: 3 },
      { system: { source: { rules: "2024" }, activities: {}, uses: { max: "2" } } });
    const plutonium = [dusk, dawn].map((d) => itemSummary(d, "plutonium"));
    const [r] = run("feature", [feature], { official: [], plutonium }).records;
    expect(pluOf(r)).toMatchObject({ match: "matched", docId: "PluFeat000000001", identifier: "starlit-step" });
    // Without the flags, nothing tells them apart: ambiguous, for a person to settle.
    const bare = [dusk, dawn].map((d) => itemSummary({ ...d, flags: {} }, "plutonium"));
    const [s] = run("feature", [feature], { official: [], plutonium: bare }).records;
    expect(pluOf(s)).toMatchObject({ match: "ambiguous" });
    expect(pluOf(s).candidates.map((c) => c.docId)).toEqual(["PluFeat000000001", "PluFeat000000002"]);
  });

  it("stays unchecked without a Plutonium dump, or when the dump has nothing of the name", () => {
    const official = itemSummary(pluSpell({ _id: "OffSpell00000001" }), "official");
    for (const dumps of [{ official: [official] }, { official: [official], plutonium: [] },
      { official: [official], plutonium: [itemSummary(pluSpell({ name: "Other Bolt" }), "plutonium")] }]) {
      const [r] = run("spell", [spellEntry], dumps).records;
      expect(pluOf(r)).toEqual({ origin: "plutonium", match: "unchecked" });
    }
  });

  it("reopens the gates of a rule written before the dump: a data change, and an origin the rule does not account for", () => {
    const official = itemSummary(pluSpell({ _id: "OffSpell00000001" }), "official");
    const [before] = run("spell", [spellEntry], { official: [official] }).records;
    const ruled = { ...before, verdict: "entry", rule: { handledIn: "table", origins: ["official"] },
      evidence: { gates: { at: "2026-01-01" } } };
    expect(unaccountedOrigins(ruled)).toEqual([]);
    const { records, report } = run("spell", [spellEntry], { official: [official], plutonium: [itemSummary(pluSpell(), "plutonium")] },
      [ruled]);
    expect(report.dataChanged).toEqual([ruled.key]);
    expect(records[0].evidence).not.toHaveProperty("gates");
    expect(unaccountedOrigins(records[0])).toEqual(["plutonium"]);
    expect(unaccountedOrigins({ ...records[0], rule: { ...ruled.rule, uncovered: [{ origin: "plutonium", because: "x" }] } }))
      .toEqual([]);
  });

  it("keeps the Plutonium item of a monster feature unchecked, dump or not", () => {
    const entry = { name: "Bite", book: "TST", page: 1, edition: "2024", srd: false, owner: "Invented Beast", section: "action",
      text: "Invented bite." };
    const plutonium = [itemSummary({ _id: "PluBite000000001", name: "Bite", type: "weapon", system: {} }, "plutonium")];
    const [r] = run("monster", [entry], { official: [], plutonium, actors: [], ddbActors: [] }).records;
    expect(pluOf(r)).toEqual({ origin: "plutonium", match: "unchecked" });
  });
});

describe("resolve: the Plutonium item", () => {
  const feature = { name: "Starlit Step", book: "TST", page: 7, edition: "2024", srd: false, owner: "Warden/Dusk", level: 3,
    text: "Invented feature." };
  const docs = ["PluFeat000000001", "PluFeat000000002"].map((id, n) => pluFeature(id, "Starlit Step", {},
    { system: { source: { rules: "2024" }, activities: {}, uses: { max: String(n + 1) } } }));
  const pool = docs.map((d) => itemSummary(d, "plutonium"));
  const textDir = () => join(tmp, "text");
  const ambiguous = () => inventory({ book: "TST", kind: "feature", dataset: [feature], dumps: { official: [], plutonium: pool },
    textDir: textDir(), previous: [] }).records[0];
  const base = { origin: "plutonium", because: "the dusk one", by: "reader-1", at: "2026-01-02T00:00:00.000Z", pool };

  it("is an origin a person can settle", () => {
    expect(RESOLVABLE).toContain("plutonium");
    const record = ambiguous();
    expect(record.items.find((i) => i.origin === "plutonium").match).toBe("ambiguous");
    const next = resolveItem(record, { ...base, docId: "PluFeat000000002" });
    expect(validateRecord(next)).toEqual([]);
    expect(next.items.find((i) => i.origin === "plutonium")).toMatchObject({
      match: "matched", docId: "PluFeat000000002", resolved: { by: "reader-1", because: "the dusk one" },
      data: { sha256: pool[1].data }
    });
  });

  it("stays settled when inventory runs again, and goes stale when the dump changes the document", () => {
    const settled = resolveItem(ambiguous(), { ...base, docId: "PluFeat000000002" });
    const again = (plutonium) => inventory({ book: "TST", kind: "feature", dataset: [feature], dumps: { official: [], plutonium },
      textDir: textDir(), previous: [settled] });
    const kept = again(pool);
    expect(kept.records[0].items.find((i) => i.origin === "plutonium")).toMatchObject({ docId: "PluFeat000000002",
      resolved: { by: "reader-1" } });
    expect(kept.report.resolutionStale).toEqual([]);
    const changed = again([pool[0], itemSummary({ ...docs[1], system: { ...docs[1].system, level: 9 } }, "plutonium")]);
    expect(changed.report.resolutionStale).toEqual([settled.key]);
    expect(changed.records[0].items.find((i) => i.origin === "plutonium").match).toBe("ambiguous");
  });

  it("settles --absent and keeps it while the same candidates are offered", () => {
    const gone = resolveItem(ambiguous(), { ...base, absent: true });
    expect(gone.items.some((i) => i.origin === "plutonium")).toBe(false);
    expect(gone.resolutions).toEqual([expect.objectContaining({ origin: "plutonium", absent: true,
      candidates: ["PluFeat000000001", "PluFeat000000002"] })]);
    const { records, report } = inventory({ book: "TST", kind: "feature", dataset: [feature],
      dumps: { official: [], plutonium: pool }, textDir: textDir(), previous: [gone] });
    expect(records[0].items.some((i) => i.origin === "plutonium")).toBe(false);
    expect(report.resolutionStale).toEqual([]);
  });

  it("refuses an unchecked item without --force, and any Plutonium item of a monster feature", () => {
    const unchecked = { ...ambiguous(), items: [{ origin: "plutonium", match: "unchecked" }] };
    expect(() => resolveItem(unchecked, { ...base, docId: "PluFeat000000001" })).toThrow(/unchecked, not ambiguous/);
    const monster = { ...ambiguous(), kind: "monster" };
    expect(() => resolveItem(monster, { ...base, absent: true })).toThrow(ResolveError);
    expect(() => resolveItem(monster, { ...base, absent: true })).toThrow(/monster feature/);
  });
});

describe("loadDocuments: the gates' documents", () => {
  it("finds a matched Plutonium item's document by id and data, and nothing for other data", () => {
    const dir = join(tmp, "dumps");
    const doc = pluSpell();
    write(dir, "plutonium.tst.json", [doc]);
    const item = (sha) => ({ origin: "plutonium", match: "matched", docId: doc._id, data: { sha256: sha } });
    const found = loadDocuments(dir, [{ key: "tst:spell:glimmer-bolt", items: [item(dataFingerprint(doc))] }]);
    expect(found.plutonium[doc._id]).toEqual(doc);
    expect(found.official).toEqual({});
    const stale = loadDocuments(dir, [{ key: "tst:spell:glimmer-bolt", items: [item("0".repeat(64))] }]);
    expect(stale.plutonium).toEqual({});
  });
});

describe("pipeline CLI: batch draft and the Plutonium origin", () => {
  const withCore = process.env.DAS_CORE && existsSync(enginePath(process.env.DAS_CORE, "core/content.mjs"));
  let registry, out, structure, dumps, text;
  const run = (args) => spawnSync("node", ["tools/pipeline/cli.mjs", ...args], {
    encoding: "utf8", env: {
      PATH: process.env.PATH, RULEPACK_REGISTRY: registry, DAS_CORE: process.env.DAS_CORE, RULEPACK_DUMPS: dumps,
      RULEPACK_TEXT: text
    }
  });
  const record = (book, doc) => {
    const sha = cacheText(text, "Invented words that say nothing of any book.");
    return {
      key: `${book.toLowerCase()}:spell:zq-glimmer-bolt`, name: "Zq Glimmer Bolt", kind: "spell", book, page: 1,
      edition: "2024", identifier: "zq-glimmer-bolt", text: { sha256: sha, source: "5etools", chars: 44 }, verdict: "entry",
      why: "a save each turn", srd: false,
      evidence: { triaged: { by: "reader-1", at: "2026-01-01T00:00:00.000Z", confidence: 0.9, keys: ["saveDamage"], similar: [] } },
      items: [{ ...itemOfDoc(doc) }]
    };
  };
  const itemOfDoc = (doc) => {
    const s = itemSummary(doc, "plutonium");
    return { origin: "plutonium", match: "matched", identifier: s.identifier, docId: s.docId,
      activities: s.activities.map((a) => a.id), effects: s.effects.map((e) => e.id), data: { sha256: s.data } };
  };
  beforeEach(() => {
    registry = join(tmp, "registry");
    out = join(tmp, "out");
    structure = join(tmp, "private");
    dumps = join(tmp, "dumps");
    text = join(tmp, "text");
    mkdirSync(dumps, { recursive: true });
  });

  it.skipIf(!withCore)("cuts a book that no package maps to, its structure showing the Plutonium item", () => {
    const doc = pluSpell({ name: "Zq Glimmer Bolt" });
    write(dumps, "plutonium.zqt.json", [doc]);
    saveBook(registry, { book: "ZQT", records: [record("ZQT", doc)] });
    const r = run(["batch", "draft", "ZQT", "--out", out, "--structure", structure]);
    expect(r.status, r.stderr).toBe(0);
    expect(readdirSync(out).filter((f) => /^zqt-draft-\d+\.json$/.test(f))).toEqual(["zqt-draft-001.json"]);
    const batch = JSON.parse(readFileSync(join(out, "zqt-draft-001.json"), "utf8"));
    expect(batch.entries.map((e) => e.key)).toEqual(["zqt:spell:zq-glimmer-bolt"]);
    expect(batch.entries[0].items).toEqual([expect.objectContaining({ origin: "plutonium", activities: [ACT] })]);
    const file = JSON.parse(readFileSync(join(structure, "zqt-draft-001.structure.json"), "utf8"));
    const entry = file.entries["zqt:spell:zq-glimmer-bolt"];
    expect(Object.keys(entry)).toEqual(["plutonium"]);
    expect(entry.plutonium.activities.map((a) => a.id)).toEqual([ACT]);
  });

  it.skipIf(!withCore)("still refuses a packaged book whose package has no dump file, even with a Plutonium dump", () => {
    const doc = pluSpell({ name: "Zq Glimmer Bolt" });
    write(dumps, "plutonium.xphb.json", [doc]);
    saveBook(registry, { book: "XPHB", records: [record("XPHB", doc)] });
    const r = run(["batch", "draft", "XPHB", "--out", out, "--structure", structure]);
    expect(r.status).toBe(2);
    expect(r.stderr).toMatch(/XPHB: no dump file of its package/);
    expect(existsSync(out)).toBe(false);
    expect(existsSync(structure)).toBe(false);
  });
});
