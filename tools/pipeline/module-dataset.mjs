// Reader for a book that exists only as an official Foundry package (docs/books.json `outsideCatalogue.measured`): its
// entries are read from the package's own documents in the dumps (RULEPACK_DUMPS, <package id>.<pack>.json), in the shape
// dataset.mjs readEntries and monsters.mjs readMonsters give, so everything after inventory works unchanged. Each entry also
// carries `docId`, the document it was read from (its official item by construction), and `textSource`, the package.
import { readdirSync } from "node:fs";
import { join } from "node:path";
import { htmlText, textFields } from "./text.mjs";
import { editionOf } from "./edition.mjs";
import { KIND_TABLE } from "./kinds.mjs";
import { dumpsFor, isActorFile, readDump } from "./dumps.mjs";
import { baseFeatureName, keyFeatureName, SECTIONS } from "./monsters.mjs";
import { slug } from "./registry.mjs";

// The class feature subtypes (dnd5e `system.type.subtype` of a `class` feat) that the 5etools dataset lists as optional
// features (`optionalfeature`): a document of one of them that no class or subclass grants is an `option`, not a feature.
export const OPTION_SUBTYPES = Object.freeze([
  "arcaneShot", "artificerInfusion", "eldritchInvocation", "elementalDiscipline", "fightingStyle", "maneuver", "metamagic",
  "pact", "rune"
]);
// The feat types (`system.type.value`) of a class or subclass feature.
const FEATURE_TYPES = ["class", "subclass"];
// The embedded items that are a stat-block feature: a feat (trait, action, ...) and a weapon that attacks. Spells (listed by
// the spellcasting feat), armour, gear and loot are not.
const isStatBlockItem = (item) => item?.type === "feat"
  || (item?.type === "weapon" && Object.keys(item.system?.activities ?? {}).length > 0);

const isObject = (v) => v !== null && typeof v === "object" && !Array.isArray(v);
const filesOf = (dumpsDir, packageId) => readdirSync(dumpsDir).filter((f) => f.endsWith(".json") && f.startsWith(`${packageId}.`))
  .sort();

// The book a document states (`system.source.book`), trimmed; "" when it states none.
const statedBook = (doc) => (typeof doc?.system?.source?.book === "string" ? doc.system.source.book.trim() : "");
// A document of the book: it names the book, or names none. One that names another book is a re-shipped document.
const ofBook = (doc, book) => !statedBook(doc) || statedBook(doc).toUpperCase() === book.toUpperCase();

// `system.source.page` when it is a whole number or a string of digits, else null.
function pageOf(doc) {
  const page = doc?.system?.source?.page;
  if (Number.isInteger(page) && page > 0) return page;
  return typeof page === "string" && /^\d+$/.test(page.trim()) && Number(page) > 0 ? Number(page) : null;
}

// The printing a document states (`system.source.rules`), else the book's (edition.mjs).
const editionFor = (doc, book, year) => {
  const rules = String(doc?.system?.source?.rules ?? "");
  return rules === "2014" || rules === "2024" ? rules : editionOf(book, { year });
};

// The uuids an ItemGrant advancement grants: dnd5e writes them as strings or as `{ uuid }`, in an array or an object.
const grantedUuids = (adv) => {
  const items = adv?.configuration?.items;
  const list = Array.isArray(items) ? items : isObject(items) ? Object.values(items) : [];
  return list.map((i) => (typeof i === "string" ? i : i?.uuid)).filter((u) => typeof u === "string" && u);
};
const idOf = (uuid) => uuid.split(".").pop();

/**
 * The documents of a package in the dumps, read once: `{ docs, nameOf }`, `docs` every document of the package's files in
 * file order (actors included), `nameOf(id)` the name of a document of the package (an embedded item included) or "".
 */
function packageDocs(dumpsDir, packageId) {
  const docs = filesOf(dumpsDir, packageId).flatMap((f) => readDump(join(dumpsDir, f)).filter(isObject));
  const names = new Map();
  for (const doc of docs) {
    if (typeof doc._id === "string" && typeof doc.name === "string") names.set(doc._id, doc.name);
    for (const item of Array.isArray(doc.items) ? doc.items : []) {
      if (typeof item?._id === "string" && typeof item.name === "string" && !names.has(item._id)) names.set(item._id, item.name);
    }
  }
  return { docs, nameOf: (id) => names.get(id) ?? "" };
}

// The text fields of a document: its description as plain words (text.mjs), and the package it was read from.
const textOf = (doc, nameOf, packageId) => ({
  ...textFields(htmlText(doc?.system?.description?.value, { nameOf })), textSource: packageId
});

function base(doc, name, kind, book, year) {
  return { name, kind, book, page: pageOf(doc), edition: editionFor(doc, book, year), srd: false, docId: doc._id };
}

// The name of a class identifier: the class documents of the package first, else those of the other packages of the dumps
// (official and dnd5e, never DDB Importer's). Several different names, or none, name nothing.
const classNames = new Map();
function classNameIn(docs, identifier) {
  const names = new Set(docs.filter((d) => d.type === "class" && (d.system?.identifier ?? slug(d.name)) === identifier)
    .map((d) => d.name).filter((n) => typeof n === "string" && n));
  return names.size === 1 ? [...names][0] : names.size ? null : undefined;
}
function classNameOf(dumpsDir, packageId, docs, identifier) {
  if (typeof identifier !== "string" || !identifier) return null;
  const own = classNameIn(docs, identifier);
  if (own !== undefined) return own;
  const memo = `${dumpsDir}|${packageId}|${identifier}`;
  if (!classNames.has(memo)) {
    // The importers' dumps (DDB Importer, Plutonium) are no package: their class documents name no package's class.
    const files = readdirSync(dumpsDir).filter((f) => f.endsWith(".json") && !f.startsWith("ddb.") && !f.startsWith("plutonium.")
      && !f.startsWith(`${packageId}.`));
    const others = files.flatMap((f) => {
      const list = readDump(join(dumpsDir, f));
      return Array.isArray(list) ? list.filter((d) => d?.type === "class") : [];
    });
    classNames.set(memo, classNameIn(others, identifier) ?? null);
  }
  return classNames.get(memo);
}

/**
 * Who owns the features of a package: `Map<document id, [{ owner, level? }]>` from the ItemGrant advancements of its class
 * and subclass documents ("Class" or "Class/Subclass"), and `named`, the owners a `system.requirements` may name exactly.
 * A subclass whose class cannot be named owns nothing.
 */
function featureOwners(dumpsDir, packageId, docs, book) {
  const grants = new Map();
  const named = new Map();
  for (const doc of docs.filter((d) => ["class", "subclass"].includes(d.type) && ofBook(d, book))) {
    const sys = doc.system ?? {};
    const className = doc.type === "class" ? doc.name
      : classNameOf(dumpsDir, packageId, docs, sys.classIdentifier);
    if (!className) continue;
    const owner = doc.type === "class" ? className : `${className}/${doc.name}`;
    named.set(doc.name.toLowerCase(), owner);
    if (doc.type === "subclass") named.set(className.toLowerCase(), className);
    for (const adv of Object.values(sys.advancement ?? {})) {
      if (adv?.type !== "ItemGrant") continue;
      for (const uuid of grantedUuids(adv)) {
        const id = idOf(uuid);
        grants.set(id, [...(grants.get(id) ?? []), { owner, ...(Number.isInteger(adv.level) ? { level: adv.level } : {}) }]);
      }
    }
  }
  return { grants, named };
}

// The owner and level of a feature document: the one owner whose class or subclass grants it (the lowest level it is granted
// at), else a `system.requirements` that is exactly a class or subclass of the package, optionally followed by a level
// ("Class 3"). Anything else names no owner: `{}`.
function ownerOfFeature(doc, { grants, named }) {
  const granted = grants.get(doc._id) ?? [];
  const owners = new Set(granted.map((g) => g.owner));
  if (owners.size === 1) {
    const levels = granted.map((g) => g.level).filter(Number.isInteger);
    return { owner: [...owners][0], ...(levels.length ? { level: Math.min(...levels) } : {}) };
  }
  if (owners.size > 1) return {};
  const req = typeof doc.system?.requirements === "string" ? doc.system.requirements.trim() : "";
  if (named.has(req.toLowerCase())) return { owner: named.get(req.toLowerCase()) };
  const withLevel = req.match(/^(.*\S)\s+(\d+)$/);
  if (withLevel && named.has(withLevel[1].toLowerCase())) {
    return { owner: named.get(withLevel[1].toLowerCase()), level: Number(withLevel[2]) };
  }
  return {};
}

const featType = (doc) => ({ value: doc.system?.type?.value ?? "", subtype: doc.system?.type?.subtype ?? "" });

// The species of the package and their traits: a trait is a `race` feat granted by one race document, or whose requirements
// are exactly the name of one. A trait whose species cannot be named is left out.
function readSpecies(own, book, year, nameOf, packageId) {
  const races = own.filter((d) => d.type === "race");
  const ownerOf = new Map();
  for (const race of races) {
    for (const adv of Object.values(race.system?.advancement ?? {})) {
      if (adv?.type !== "ItemGrant") continue;
      for (const uuid of grantedUuids(adv)) {
        const id = idOf(uuid);
        ownerOf.set(id, ownerOf.has(id) && ownerOf.get(id) !== race.name ? null : race.name);
      }
    }
  }
  const byName = new Map(races.map((r) => [r.name.toLowerCase(), r.name]));
  const traitOwner = (doc) => ownerOf.get(doc._id)
    ?? (ownerOf.has(doc._id) ? undefined : byName.get(String(doc.system?.requirements ?? "").trim().toLowerCase()));
  const species = races.map((r) => ({ ...base(r, r.name, "species", book, year), ...textOf(r, nameOf, packageId) }));
  const traits = own.filter((d) => d.type === "feat" && featType(d).value === "race").flatMap((d) => {
    const owner = traitOwner(d);
    return owner ? [{ ...base(d, d.name, "species", book, year), owner, ...textOf(d, nameOf, packageId) }] : [];
  });
  return [...species, ...traits];
}

const ITEM_TYPES = KIND_TABLE.item.docTypes;

/**
 * Every entry of `bookCode` for one kind, read from the documents of the package `packageId` in `dumpsDir`, as
 * dataset.mjs readEntries gives them (plus `docId` and `textSource`). Only the package's documents that name the book in
 * `system.source.book`, or name none, count; folders, journals, tables, scenes and adventures are no entries.
 * - spell: `spell` documents, with `level` and `school`; feat: `feat` documents of feat type `feat`;
 * - feature: `feat` documents of feat type `class` (or `subclass`), with the owner and level its class or subclass grants it
 *   at (a feature whose owner cannot be named comes back without `owner`); option: the class features of an OPTION_SUBTYPES
 *   subtype that nothing grants;
 * - species: `race` documents and their traits (`race` feats, with `owner`); background: `background` documents;
 * - item: the physical item types, with `rarity`; monster: readModuleMonsters.
 */
export function readModuleEntries(dumpsDir, bookCode, kind, { year, packageId } = {}) {
  if (!Object.hasOwn(KIND_TABLE, kind)) throw new Error(`Kind ${JSON.stringify(kind)} cannot be read from a package`);
  if (!packageId) throw new Error(`Book ${bookCode} has no package to read its entries from`);
  if (kind === "monster") return readModuleMonsters(dumpsDir, bookCode, { year, packageId }).features;
  const { docs, nameOf } = packageDocs(dumpsDir, packageId);
  const own = docs.filter((d) => typeof d._id === "string" && typeof d.name === "string" && !Array.isArray(d.items)
    && ofBook(d, bookCode));
  const entry = (d, extra = {}) => ({ ...base(d, d.name, kind, bookCode, year), ...extra, ...textOf(d, nameOf, packageId) });
  if (kind === "species") return readSpecies(own, bookCode, year, nameOf, packageId);
  if (kind === "spell") {
    return own.filter((d) => d.type === "spell").map((d) => entry(d, { level: d.system?.level, school: d.system?.school }));
  }
  if (kind === "feat") return own.filter((d) => d.type === "feat" && featType(d).value === "feat").map((d) => entry(d));
  if (kind === "background") return own.filter((d) => d.type === "background").map((d) => entry(d));
  if (kind === "item") {
    return own.filter((d) => ITEM_TYPES.includes(d.type)).map((d) => entry(d, {
      ...(typeof d.system?.rarity === "string" && d.system.rarity ? { rarity: d.system.rarity } : {})
    }));
  }
  const owners = featureOwners(dumpsDir, packageId, docs, bookCode);
  const classFeatures = own.filter((d) => d.type === "feat" && FEATURE_TYPES.includes(featType(d).value));
  const isOption = (d) => OPTION_SUBTYPES.includes(featType(d).subtype) && !owners.grants.has(d._id);
  if (kind === "option") return classFeatures.filter(isOption).map((d) => entry(d));
  // kind === "feature"
  return classFeatures.filter((d) => !isOption(d)).map((d) => entry(d, ownerOfFeature(d, owners)));
}

// The section of a stat block an embedded item belongs to, as its activities say (dumps.mjs reads the same activation types
// for matching): the first of action, bonus, reaction, legendary, mythic it is activated as; else a trait (a passive item, or
// one whose activation says nothing of a section, e.g. special or a turn's start).
function sectionOf(item) {
  const types = Object.values(item.system?.activities ?? {}).map((a) => a?.activation?.type)
    .concat(item.system?.activation?.type);
  return SECTIONS.find((s) => s !== "trait" && types.includes(s)) ?? "trait";
}

// The names of the npc actors of the other official packages (slugs): an actor of the package that names no book and has
// one of these names is a re-shipped creature (a fallback copy of another book's stat block), not the book's.
function otherActorNames(dumpsDir, packageId) {
  const files = dumpsFor(dumpsDir, "official").filter((f) => !f.startsWith(`${packageId}.`) && isActorFile(f));
  return new Set(files.flatMap((f) => readDump(join(dumpsDir, f))).filter((d) => d?.type === "npc").map((d) => slug(d.name)));
}

/**
 * The creatures of the book in the package's npc actors and their stat-block features, as monsters.mjs readMonsters gives
 * them: `{ features, creatures }`, one feature per embedded feat or attacking weapon, `owner` the creature, `section` from the
 * item's activation, the base name and `keyName` by the same rules, `occurrence` numbering a key name repeated within one
 * creature and section (document order), `docId` = `<actor id>.<item id>`. An actor that names another book, or names none
 * and has the name of another official package's actor, is left out.
 */
export function readModuleMonsters(dumpsDir, bookCode, { year, packageId } = {}) {
  if (!packageId) throw new Error(`Book ${bookCode} has no package to read its creatures from`);
  const { docs, nameOf } = packageDocs(dumpsDir, packageId);
  const actors = docs.filter((d) => d.type === "npc" && Array.isArray(d.items) && typeof d.name === "string");
  const elsewhere = actors.some((a) => !statedBook(a)) ? otherActorNames(dumpsDir, packageId) : new Set();
  const own = actors.filter((a) => (statedBook(a) ? ofBook(a, bookCode) : !elsewhere.has(slug(a.name))));
  const features = [];
  const creatures = [];
  for (const [creatureIndex, actor] of own.entries()) {
    const edition = editionFor(actor, bookCode, year);
    const counts = new Map();
    let n = 0;
    for (const item of actor.items.filter((i) => isStatBlockItem(i) && typeof i.name === "string")) {
      const section = sectionOf(item);
      const name = baseFeatureName(item.name);
      const keyName = keyFeatureName(item.name);
      const id = `${section}/${slug(keyName)}`;
      const occurrence = (counts.get(id) ?? 0) + 1;
      counts.set(id, occurrence);
      n += 1;
      const { text, textV1 } = textFields(htmlText(item.system?.description?.value, { nameOf }));
      features.push({
        name, kind: "monster", owner: actor.name, section, book: bookCode, page: pageOf(actor), edition, srd: false, text,
        ...(textV1 ? { textV1 } : {}), creatureIndex, ...(keyName !== name ? { keyName } : {}),
        ...(occurrence > 1 ? { occurrence } : {}), docId: `${actor._id}.${item._id}`, textSource: packageId
      });
    }
    creatures.push({ name: actor.name, features: n, edition });
  }
  return { features, creatures };
}
