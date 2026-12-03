// A book that exists only as an official Foundry package: its entries are read from the package's own documents.
// Synthetic fixtures only: an invented package, invented names, invented texts, invented ids.
import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { readModuleEntries, readModuleMonsters } from "../../tools/pipeline/module-dataset.mjs";
import { htmlText } from "../../tools/pipeline/text.mjs";
import { actorSummaries, grantIndex, itemSummary } from "../../tools/pipeline/dumps.mjs";
import { inventory } from "../../tools/pipeline/inventory.mjs";
import { matchOrigin, matchOwnDocument } from "../../tools/pipeline/match.mjs";
import { validateRecord } from "../../tools/pipeline/registry.mjs";

const PKG = "zz-invented-pkg";
const id = (n) => `Zz${String(n).padStart(14, "0")}`;
const desc = (html) => ({ description: { value: html } });
const src = (over = {}) => ({ source: { book: "XZZ", page: "12", rules: "2024", ...over } });
const item = (n, name, type, system = {}) => ({ _id: id(n), name, type, effects: [], system: { ...src(), ...system } });
const feat = (n, name, value, subtype = "", system = {}) => item(n, name, "feat", { type: { value, subtype }, ...system });
const grant = (level, items) => ({ type: "ItemGrant", level, configuration: { items } });

// The invented package: one file per pack, plus a class document in another package and an actor pack elsewhere.
function writePackage(dir) {
  const files = {
    [`${PKG}.spells.json`]: [
      item(1, "Glimmer Thread", "spell", { level: 2, school: "ill", ...desc("<p>Weave a thread of light.</p>") }),
      item(2, "Borrowed Rime", "spell", { level: 1, school: "evo", ...src({ book: "OTHERBOOK" }), ...desc("<p>Elsewhere.</p>") })
    ],
    [`${PKG}.feats.json`]: [
      feat(10, "Lantern Heart", "feat", "general", { ...src({ page: "" }), ...desc("<p>Glow softly.</p>") }),
      feat(11, "Untyped Thing", "", ""),
      feat(12, "Silver Charm", "supernaturalGift", "charm")
    ],
    [`${PKG}.classes.json`]: [
      { _id: id(20), name: "Path of Moths", type: "subclass", system: {
        identifier: "path-of-moths", classIdentifier: "thimbler",
        advancement: { a: grant(3, [`Compendium.${PKG}.classes.Item.${id(21)}`, { uuid: `Compendium.${PKG}.classes.Item.${id(22)}` }]) }
      } },
      feat(21, "Moth Wings", "class", "", desc("<p>You flutter.</p>")),
      feat(22, "Quiet Feint", "class", "maneuver", desc("<p>A granted maneuver.</p>")),
      feat(23, "Dust Sense", "class", "", { requirements: "Path of Moths 6", ...desc("<p>You sense dust.</p>") }),
      feat(24, "Orphan Knack", "class", "", desc("<p>Nobody grants this.</p>")),
      feat(25, "Lunge of Ash", "class", "maneuver", desc("<p>An option.</p>"))
    ],
    [`${PKG}.origins.json`]: [
      { _id: id(30), name: "Fernkin", type: "race", system: { ...src(), ...desc("<p>Small and green.</p>"),
        advancement: { a: { type: "ItemGrant", level: 0, configuration: { items: { x: `Compendium.${PKG}.origins.Item.${id(31)}` } } } } } },
      feat(31, "Leafskin", "race", "", desc("<p>Bark-hard skin.</p>")),
      feat(32, "Rootstep", "race", "lineage", { requirements: "Fernkin", ...desc("<p>Walk on roots.</p>") }),
      feat(33, "Stray Trait", "race", "", desc("<p>Of no species.</p>")),
      item(34, "Lamplit Courier", "background", desc("<p>You carried lamps.</p>")),
      { _id: id(35), name: "A Folder", type: "Item", sorting: "a" },
      { _id: id(36), name: "A Journal", pages: [] }
    ],
    [`${PKG}.items.json`]: [
      item(40, "Cinder Cup", "equipment", { rarity: "rare", ...desc("<p>Holds cinders.</p>") }),
      item(41, "Pebble Pouch", "loot", { ...src({ page: 7 }) })
    ],
    [`${PKG}.actors.json`]: [
      { _id: id(50), name: "Gloam Hound", type: "npc", system: src({ page: "88" }), items: [
        feat(51, "Snap", "monster", "", { activities: { a: { type: "attack", activation: { type: "action" } } }, ...desc("<p>First.</p>") }),
        feat(52, "Snap", "monster", "", { activities: { a: { type: "attack", activation: { type: "action" } } }, ...desc("<p>Second.</p>") }),
        feat(53, "Murk Aura", "monster", "", desc("<p>A passive aura.</p>")),
        feat(54, "Howl (3 Uses)", "monster", "", { activities: { a: { type: "save", activation: { type: "bonus" } } } }),
        item(55, "Fang Blade", "weapon", { activities: { a: { type: "attack", activation: { type: "action" } } } }),
        item(56, "Spare Collar", "equipment"),
        item(57, "Glimmer Thread", "spell", { level: 2 }),
        feat(58, "Dodge Back", "monster", "", { activities: { a: { type: "utility", activation: { type: "reaction" } } } })
      ] },
      { _id: id(60), name: "Borrowed Beast", type: "npc", system: src({ book: "OTHERBOOK" }), items: [feat(61, "Kick", "monster", "")] },
      { _id: id(62), name: "Fallback Ogre", type: "npc", system: { source: { rules: "2024" } }, items: [feat(63, "Club", "monster", "")] },
      { _id: id(64), name: "Bookless Wisp", type: "npc", system: { source: { rules: "2024" } }, items: [feat(65, "Flicker", "monster", "")] }
    ],
    "zz-other-pkg.classes.json": [{ _id: id(70), name: "Thimbler", type: "class", system: { identifier: "thimbler" } }],
    "zz-other-pkg.actors.json": [{ _id: id(71), name: "Fallback Ogre", type: "npc", system: {}, items: [] }]
  };
  for (const [file, docs] of Object.entries(files)) writeFileSync(join(dir, file), JSON.stringify(docs));
  return files;
}

let dir;
beforeEach(() => { dir = mkdtempSync(join(tmpdir(), "moddata-")); writePackage(dir); });
afterEach(() => rmSync(dir, { recursive: true, force: true }));
const read = (kind) => readModuleEntries(dir, "XZZ", kind, { year: 2026, packageId: PKG });
const names = (entries) => entries.map((e) => e.name);

describe("htmlText", () => {
  it("drops markup, decodes entities and reduces enrichers to what a reader sees", () => {
    const html = "<p>Deal [[/r 1d6 + 2]] or [[/damage 2d6 fire average]] &amp; [[3d4]].</p><ul><li>See @UUID[Compendium.x.y.Item."
      + "Abc0000000000001]{the Lamp} and @UUID[Compendium.x.y.Item.Abc0000000000002].</li></ul>"
      + "<p>The target is &Reference[condition=blinded] or &Reference[prone]{Knocked Down}; [[/save dex]]{a Dex save}.</p>"
      + "@Embed[Compendium.x.y.JournalEntry.Abc0000000000003]<script>no()</script>";
    const nameOf = (docId) => (docId === "Abc0000000000002" ? "Glass Key" : "");
    expect(htmlText(html, { nameOf })).toBe("Deal 1d6 + 2 or 2d6 fire & 3d4. See the Lamp and Glass Key. "
      + "The target is blinded or Knocked Down; a Dex save.");
  });
  it("gives nothing for a missing description", () => {
    expect(htmlText(undefined)).toBe("");
  });
});

describe("readModuleEntries", () => {
  it("reads spells with level, school, page, edition and the package as text source; another book's document is left out", () => {
    expect(read("spell")).toEqual([{
      name: "Glimmer Thread", kind: "spell", book: "XZZ", page: 12, edition: "2024", srd: false, docId: id(1), level: 2,
      school: "ill", text: "Weave a thread of light.", textSource: PKG
    }]);
  });
  it("reads feats of feat type feat only, with a missing page as null", () => {
    const feats = read("feat");
    expect(names(feats)).toEqual(["Lantern Heart"]);
    expect(feats[0]).toMatchObject({ page: null, text: "Glow softly." });
  });
  it("reads features with the owner and level their subclass grants, or that their requirements name", () => {
    const features = read("feature");
    expect(names(features)).toEqual(["Moth Wings", "Quiet Feint", "Dust Sense", "Orphan Knack"]);
    expect(features[0]).toMatchObject({ owner: "Thimbler/Path of Moths", level: 3 });
    // A granted document of an option subtype is the subclass's feature.
    expect(features[1]).toMatchObject({ owner: "Thimbler/Path of Moths", level: 3 });
    expect(features[2]).toMatchObject({ owner: "Thimbler/Path of Moths", level: 6 });
  });
  it("names a class from another package only, never from an importer's dump", () => {
    // A Plutonium class document of the same identifier and another name would make the class name ambiguous.
    writeFileSync(join(dir, "plutonium.xzz.json"), JSON.stringify([
      { _id: id(80), name: "Thimbler Of Old", type: "class", system: { identifier: "thimbler" } }
    ]));
    expect(read("feature")[0]).toMatchObject({ owner: "Thimbler/Path of Moths", level: 3 });
  });
  it("leaves the owner out of a feature whose owner cannot be named", () => {
    const orphan = read("feature").find((f) => f.name === "Orphan Knack");
    expect(orphan).not.toHaveProperty("owner");
    expect(orphan).not.toHaveProperty("level");
  });
  it("reads an ungranted class feature of an optional-feature subtype as an option", () => {
    expect(read("option")).toEqual([expect.objectContaining({ name: "Lunge of Ash", kind: "option", docId: id(25) })]);
  });
  it("reads species and the traits a race grants or its requirements name; a trait of no species is left out", () => {
    const species = read("species");
    expect(species.map((s) => [s.name, s.owner])).toEqual([["Fernkin", undefined], ["Leafskin", "Fernkin"], ["Rootstep", "Fernkin"]]);
    expect(species[0].text).toBe("Small and green.");
  });
  it("reads backgrounds and physical items with their rarity; folders and journals are no entries", () => {
    expect(names(read("background"))).toEqual(["Lamplit Courier"]);
    const items = read("item");
    expect(items.map((i) => [i.name, i.rarity, i.page, i.text])).toEqual([
      ["Cinder Cup", "rare", 12, "Holds cinders."], ["Pebble Pouch", undefined, 7, ""]
    ]);
  });
  it("refuses a book without a package", () => {
    expect(() => readModuleEntries(dir, "XZZ", "spell", {})).toThrow(/no package/);
  });
});

describe("readModuleMonsters", () => {
  it("lists each stat-block feature of the book's actors, with section, base name and repeat number", () => {
    const { features, creatures } = readModuleMonsters(dir, "XZZ", { year: 2026, packageId: PKG });
    expect(creatures).toEqual([
      { name: "Gloam Hound", features: 6, edition: "2024" }, { name: "Bookless Wisp", features: 1, edition: "2024" }
    ]);
    const hound = features.filter((f) => f.owner === "Gloam Hound");
    expect(hound.map((f) => [f.name, f.section, f.occurrence])).toEqual([
      ["Snap", "action", undefined], ["Snap", "action", 2], ["Murk Aura", "trait", undefined], ["Howl", "bonus", undefined],
      ["Fang Blade", "action", undefined], ["Dodge Back", "reaction", undefined]
    ]);
    expect(hound[0]).toMatchObject({
      kind: "monster", book: "XZZ", page: 88, srd: false, text: "First.", creatureIndex: 0, docId: `${id(50)}.${id(51)}`
    });
    expect(hound[3]).toMatchObject({ name: "Howl", keyName: "Howl (3 Uses)" });
  });
  it("leaves out an actor of another book and a bookless actor named like another package's creature", () => {
    const { creatures } = readModuleMonsters(dir, "XZZ", { year: 2026, packageId: PKG });
    expect(creatures.map((c) => c.name)).not.toContain("Borrowed Beast");
    expect(creatures.map((c) => c.name)).not.toContain("Fallback Ogre");
  });
});

describe("grantIndex", () => {
  it("reads a grant whose items are kept as an object, and does not fail on it", () => {
    const race = { _id: id(90), name: "Fernkin", type: "race", system: { advancement: { a: {
      type: "ItemGrant", level: 1, configuration: { items: { x: { uuid: `Compendium.${PKG}.origins.Item.${id(91)}` } } }
    } } } };
    expect(grantIndex([race]).get(id(91))).toEqual([{ race: "Fernkin", level: 1 }]);
  });
});

describe("matching an entry read from the package", () => {
  const officialOf = (files) => {
    const docs = files.flatMap((f) => JSON.parse(readFileSync(join(dir, f), "utf8"))).filter((d) => !Array.isArray(d.items));
    const grants = grantIndex(docs);
    return docs.map((d) => itemSummary(d, "official", grants));
  };
  it("matches the document it was read from, where same-name documents would be ambiguous", () => {
    const [entry] = read("feat");
    const official = officialOf([`${PKG}.feats.json`]);
    const twin = { ...official[0], docId: "Twin000000000001", data: "other", mechanics: "other" };
    expect(matchOrigin(entry, [...official, twin]).match).toBe("ambiguous");
    expect(matchOwnDocument(entry, [...official, twin])).toMatchObject({ match: "matched", item: { docId: id(10) } });
    // Another document of the id, of another type or name, is not it.
    const other = { ...official[0], name: "Something Else", data: "x" };
    expect(matchOwnDocument(entry, [other, official[0]])).toMatchObject({ match: "matched", item: { name: "Lantern Heart" } });
  });
  it("inventory records the own document of every entry, the ownerless feature skipped", () => {
    const dumps = { official: officialOf([`${PKG}.classes.json`]), "ddb-importer": [] };
    const textDir = mkdtempSync(join(dir, "text-"));
    const { records, report } = inventory({ book: "XZZ", kind: "feature", dataset: read("feature"), dumps, textDir, previous: [] });
    expect(report.skipped).toBe(1);
    expect(records.map((r) => r.key)).toEqual([
      "xzz:feature:thimbler/path-of-moths/3/moth-wings", "xzz:feature:thimbler/path-of-moths/3/quiet-feint",
      "xzz:feature:thimbler/path-of-moths/6/dust-sense"
    ]);
    for (const r of records) {
      expect(validateRecord(r)).toEqual([]);
      expect(r.text.source).toBe(PKG);
      expect(r.items[0]).toMatchObject({ origin: "official", match: "matched" });
    }
    expect(records[0].items[0].docId).toBe(id(21));
  });
  it("gives each of two same-named features of one section its own embedded item, not a duplicate", () => {
    const { features, creatures } = readModuleMonsters(dir, "XZZ", { year: 2026, packageId: PKG });
    const actors = actorSummaries(JSON.parse(readFileSync(join(dir, `${PKG}.actors.json`), "utf8")), "official");
    const textDir = mkdtempSync(join(dir, "text-"));
    const { records } = inventory({
      book: "XZZ", kind: "monster", dataset: features, creatures, textDir, previous: [],
      dumps: { official: [], "ddb-importer": [], actors, ddbActors: [], ddbBooks: {} }
    });
    const snaps = records.filter((r) => r.name === "Snap");
    expect(snaps.map((r) => r.key)).toEqual(["xzz:monster:gloam-hound/action/snap", "xzz:monster:gloam-hound/action/snap#2"]);
    expect(snaps.map((r) => r.items[0])).toEqual([
      expect.objectContaining({ match: "matched", docId: `${id(50)}.${id(51)}` }),
      expect.objectContaining({ match: "matched", docId: `${id(50)}.${id(52)}` })
    ]);
  });
});

describe("inventory command on a book outside the catalogue", () => {
  // RHW is listed in docs/books.json `outsideCatalogue.measured`; its package files here are invented.
  const RHW = "dnd-ravenloft-horrors-within";
  it("reads the package's documents and needs no dataset", () => {
    const dumps = join(dir, "dumps");
    mkdirSync(dumps);
    const spell = { ...item(80, "Invented Hush", "spell", { level: 1, school: "abj", ...desc("<p>An invented spell.</p>") }) };
    spell.system.source.book = "RHW";
    writeFileSync(join(dumps, `${RHW}.options.json`), JSON.stringify([spell]));
    const env = {
      PATH: process.env.PATH, RULEPACK_REGISTRY: join(dir, "registry"), RULEPACK_DUMPS: dumps, RULEPACK_TEXT: join(dir, "text")
    };
    const run = spawnSync("node", [resolve("tools/pipeline/cli.mjs"), "inventory", "rhw", "spell"], { encoding: "utf8", env });
    expect(run.status, run.stderr).toBe(0);
    expect(JSON.parse(run.stdout)).toMatchObject({ added: 1 });
    const { records } = JSON.parse(readFileSync(join(dir, "registry", "rhw.json"), "utf8"));
    expect(records).toEqual([expect.objectContaining({
      key: "rhw:spell:invented-hush", page: 12, text: expect.objectContaining({ source: RHW }),
      items: [expect.objectContaining({ origin: "official", match: "matched", docId: id(80) }),
        { origin: "plutonium", match: "unchecked" }]
    })]);
  });
  it("still needs the dataset for a catalogue book", () => {
    const env = { PATH: process.env.PATH, RULEPACK_REGISTRY: join(dir, "registry"), RULEPACK_DUMPS: dir, RULEPACK_TEXT: dir };
    const run = spawnSync("node", [resolve("tools/pipeline/cli.mjs"), "inventory", "XPHB", "spell"], { encoding: "utf8", env });
    expect(run.stderr).toMatch(/RULEPACK_DATASET is not set/);
  });
});
