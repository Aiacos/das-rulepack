#!/usr/bin/env node
/**
 * Progress by rulebook and the summary of the rules, written into README.md; the list of rules by book, into docs/RULES.md.
 *
 *   node tools/books-progress.mjs          rewrites the generated blocks of both files
 *   node tools/books-progress.mjs --check  changes nothing; exit code 1 when one of them is stale
 *
 * Sources:
 *  - scripts/rules/index.mjs      the pack's own rules, per book — the source of truth for what this pack covers;
 *  - docs/books.json              entries per official rulebook and what DAS · Core covers (counts only, with their method);
 *  - docs/foundry-modules.json    which books are published as an official Foundry VTT module.
 *
 * Plain Node, no dependency.
 */
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";
import { resolve } from "node:path";
import { RULES } from "../scripts/rules/index.mjs";
import { unaccountedOrigins } from "./pipeline/identifiers.mjs";
import { NOT_BOOKS, loadLegacy, loadQueue } from "./pipeline/registry.mjs";
import { HELD_REASONS, compendiumOf, emissionOf } from "./pipeline/generate.mjs";

const ROOT = resolve(fileURLToPath(import.meta.url), "../..");
const read = file => JSON.parse(readFileSync(resolve(ROOT, file), "utf8"));

export const README = resolve(ROOT, "README.md");
export const RULES_DOC = resolve(ROOT, "docs/RULES.md");
/** docs/ is not in the release zip, and the README is: its links to docs/ are absolute. */
export const DOCS_URL = "https://github.com/Aiacos/das-rulepack/blob/master/docs/";
export const CATALOG = read("docs/books.json");
export const FOUNDRY = read("docs/foundry-modules.json");

/**
 * Kind under which the catalogue counts a rule, or null when it has no such entry. Ruling R45: the rulebook catalogue does
 * not count species traits, so a rule on one is uncounted there; a module measured by itself counts them as `trait`.
 */
export function catalogKind(rule) {
  if ( rule.catalog !== undefined ) return rule.catalog;
  if ( rule.kind !== "species" ) return rule.kind;
  return CATALOG.books.find(book => book.code === rule.book)?.kinds?.trait ? "trait" : null;
}

/** Package id of the official Foundry module of a book, from docs/foundry-modules.json, or null. */
export function foundryPackage(code) {
  return FOUNDRY.packages.find(pkg => pkg.book === code)?.id ?? null;
}

/**
 * Monsters are measured differently from the other kinds (docs/books.json, `monsters`): a monster is one entry, covered when
 * every feature of its stat block is resolved by DAS · Core. None is covered by this pack.
 */
export const MONSTER = "monster";

/**
 * The figures of one book, monsters included.
 *  - total, core: from the catalogue (for monsters: how many there are, how many are resolved).
 *  - pack: rules of this pack for an entry of the catalogue that DAS · Core has no entry for.
 *  - refined: rules of this pack on an entry the catalogue already counts under DAS · Core (`inCore`).
 *  - uncounted: rules of this pack the catalogue has no entry for.
 *  - audit: the pack's count written in docs/books.json.
 *  - monsters, resolved: the monsters of the book and those fully resolved (both 0 when it has none).
 */
export function figures(book) {
  const kinds = Object.values(book.kinds);
  const rules = RULES.filter(rule => rule.book === book.code);
  const counted = rules.filter(rule => catalogKind(rule) !== null);
  return {
    total: kinds.reduce((n, kind) => n + kind.total, 0),
    core: kinds.reduce((n, kind) => n + kind.core, 0),
    pack: counted.filter(rule => !rule.inCore).length,
    refined: counted.filter(rule => rule.inCore).length,
    uncounted: rules.filter(rule => catalogKind(rule) === null),
    audit: kinds.reduce((n, kind) => n + (kind.rulepack ?? kind.pack ?? 0), 0),
    monsters: book.kinds[MONSTER]?.total ?? 0,
    resolved: book.kinds[MONSTER]?.core ?? 0
  };
}

/** What does not add up between the pack's rules and the catalogue: one line of text each. */
export function differences() {
  const out = [];
  const codes = new Set(CATALOG.books.map(book => book.code));
  for ( const rule of RULES ) {
    if ( !codes.has(rule.book) ) { out.push(`${rule.identifier}: book ${rule.book} is not in docs/books.json`); continue; }
    const kind = catalogKind(rule);
    const book = CATALOG.books.find(b => b.code === rule.book);
    if ( (kind !== null) && !book.kinds[kind] ) out.push(`${rule.identifier}: docs/books.json counts no "${kind}" in ${rule.book}`);
  }
  for ( const book of CATALOG.books ) {
    const f = figures(book);
    if ( f.pack !== f.audit ) out.push(`${book.code}: this pack has ${f.pack} rule(s), docs/books.json says ${f.audit} (the pack's own rules win)`);
    if ( book.foundry !== foundryPackage(book.code) ) out.push(`${book.code}: "foundry" in docs/books.json is ${book.foundry}, docs/foundry-modules.json says ${foundryPackage(book.code)}`);
  }
  for ( const pkg of FOUNDRY.packages ) {
    if ( pkg.book && !codes.has(pkg.book) ) out.push(`${pkg.id}: book ${pkg.book} is not in docs/books.json`);
    if ( !pkg.book && (pkg.kind !== "adventure") ) out.push(`${pkg.id}: neither a book nor an adventure in docs/foundry-modules.json`);
  }
  return out;
}

/**
 * What the readers and the plays settled, counted on the registry's own records (one per compendium document, each monster
 * feature included), not on the catalogue's entries: the two bases differ, so these figures stand in a table of their own.
 * A record falls in exactly one cell, tested in this order:
 *  - played: the pack's rule for it was played in a running world;
 *  - core: two readers found DAS · Core automates it (verdict `core`);
 *  - noWork: two readers found the item's own data does it (`data`) or that nothing is to automate (`none`);
 *  - open: everything else (a rule wanted and not played yet, a record not read, an unverifiable one).
 * `ready` is played + core + noWork: a book is at 100% when no record of it is open. Readings are static; only `played` is play.
 */
export function readiness(record) {
  if ( record.state === "played" ) return "played";
  if ( record.verdict === "core" ) return "core";
  if ( (record.verdict === "data") || (record.verdict === "none") ) return "noWork";
  return "open";
}

/** The cells of `readiness` counted over a list of records, with their total and the `ready` sum. */
export function readinessOf(records) {
  const out = { total: records.length, played: 0, core: 0, noWork: 0, open: 0 };
  for ( const record of records ) out[readiness(record)]++;
  return { ...out, ready: out.played + out.core + out.noWork };
}

/** Per book of the catalogue that has a registry file: its code and the cells of `readinessOf`. */
export function readinessByBook(dir = resolve(ROOT, "registry")) {
  const out = [];
  for ( const book of CATALOG.books ) {
    let records;
    try { records = JSON.parse(readFileSync(resolve(dir, `${book.code.toLowerCase()}.json`), "utf8")).records; }
    catch { continue; }
    if ( Array.isArray(records) && records.length ) out.push({ book, r: readinessOf(records) });
  }
  return out;
}

/** The "ready in play" table of one group of books, sorted by year, with its total row. */
function readinessTable(rows) {
  const cells = r => [r.total, r.core, r.played, r.noWork, r.open, bar(r.ready, r.total)];
  const lines = ["| Code | Title | Records | DAS · Core | Pack rule played | No work needed | Open | Ready |", "|---|---|---:|---:|---:|---:|---:|---|"];
  for ( const { book, r } of rows.slice().sort((a, b) => byYear(a.book, b.book)) ) lines.push(`| ${[book.code, book.name, ...cells(r)].join(" | ")} |`);
  const total = rows.reduce((t, { r }) => ({ total: t.total + r.total, played: t.played + r.played, core: t.core + r.core, noWork: t.noWork + r.noWork,
    open: t.open + r.open, ready: t.ready + r.ready }), { total: 0, played: 0, core: 0, noWork: 0, open: 0, ready: 0 });
  lines.push(`| **Total** | ${rows.length} books | ${cells(total).slice(0, 5).map(n => `**${n}**`).join(" | ")} | ${bar(total.ready, total.total)} |`);
  return lines;
}

const BAR = 10;

/** A text progress bar for done / total; `html` for a place where Markdown is not read (a `<summary>`). */
export function bar(done, total, { html=false, cells: width=BAR }={}) {
  if ( !total ) return "—";
  const share = Math.min(1, done / total);
  const cells = Math.round(share * width);
  const percent = Math.round(share * 100);
  const label = (done > 0 && percent === 0) ? (html ? "&lt;1%" : "<1%") : `${percent}%`;
  const drawn = `${"█".repeat(cells)}${"░".repeat(width - cells)}`;
  return html ? `<code>${drawn}</code> ${label}` : `\`${drawn}\` ${label}`;
}

/** The parts of a book, in the order they are shown, with the name of each. */
export const PARTS = Object.freeze({
  spell: "Spells",
  feature: "Class and subclass features",
  feat: "Feats",
  trait: "Species traits",
  option: "Options (invocations, metamagic, manoeuvres…)",
  item: "Items",
  monster: "Monsters (fully resolved)"
});

/** The figures of one book, part by part: only the parts the book has entries for. */
export function parts(book) {
  const rules = RULES.filter(rule => rule.book === book.code);
  return Object.keys(PARTS).filter(kind => book.kinds[kind]?.total > 0).map(kind => {
    const mine = rules.filter(rule => catalogKind(rule) === kind);
    return { kind, label: PARTS[kind], total: book.kinds[kind].total, core: book.kinds[kind].core,
      pack: mine.filter(rule => !rule.inCore).length, refined: mine.filter(rule => rule.inCore).length };
  });
}

/** The `<details>` of one book: its overall bar, then one row per part. */
function details(book) {
  const f = figures(book);
  const out = [`<details>`, `<summary><b>${book.code}</b> · ${book.name} — ${bar(f.core + f.pack, f.total, { html: true })}</summary>`, "",
    "| Part | Entries | DAS · Core | This pack | Core + pack |", "|---|---:|---:|---:|---|"];
  for ( const part of parts(book) ) {
    out.push(`| ${part.label} | ${part.total} | ${part.core} | ${packCell(part)} | ${bar(part.core + part.pack, part.total)} |`);
    if ( part.kind === MONSTER ) {
      const { features, featuresResolved } = book.kinds[MONSTER];
      out.push(`| ↳ their features | ${features} | ${featuresResolved} | — | ${bar(featuresResolved, features)} |`);
    }
  }
  out.push("", "</details>");
  return out;
}

const byYear = (a, b) => (a.year - b.year) || a.code.localeCompare(b.code);
const packCell = f => f.refined ? `${f.pack} (+${f.refined})` : String(f.pack);
const monstersCell = f => f.monsters ? `${f.resolved} / ${f.monsters}` : "—";
const sum = (rows, key) => rows.reduce((n, row) => n + row.f[key], 0);

/** One of the two tables: its books sorted by year, then its total. */
function table(books, { withPackage }) {
  const rows = books.slice().sort(byYear).map(book => ({ book, f: figures(book) }));
  const total = { total: sum(rows, "total"), core: sum(rows, "core"), pack: sum(rows, "pack"), refined: sum(rows, "refined"),
    monsters: sum(rows, "monsters"), resolved: sum(rows, "resolved") };
  const head = ["Code", "Title", "Year", "Group", ...(withPackage ? ["Foundry module"] : []), "Entries", "DAS · Core", "This pack", "Core + pack", "Monsters resolved"];
  const right = ["Entries", "DAS · Core", "This pack", "Monsters resolved"];
  const lines = [`| ${head.join(" | ")} |`, `|${head.map(h => right.includes(h) ? "---:" : "---").join("|")}|`];
  for ( const { book, f } of rows ) {
    lines.push(`| ${[book.code, book.name, book.year, book.group ?? "—", ...(withPackage ? [`\`${book.foundry}\``] : []),
      f.total, f.core, packCell(f), bar(f.core + f.pack, f.total), monstersCell(f)].join(" | ")} |`);
  }
  lines.push(`| ${["**Total**", `${rows.length} books`, "", "", ...(withPackage ? [""] : []),
    `**${total.total}**`, `**${total.core}**`, `**${packCell(total)}**`, bar(total.core + total.pack, total.total),
    `**${monstersCell(total)}**`].join(" | ")} |`);
  return { lines, total, count: rows.length };
}

/** The block between `<!-- auto:books -->` and `<!-- /auto:books -->`. */
export function renderBooks() {
  const published = CATALOG.books.filter(book => foundryPackage(book.code));
  const others = CATALOG.books.filter(book => !foundryPackage(book.code));
  const a = table(published, { withPackage: true });
  const b = table(others, { withPackage: false });
  const all = { total: a.total.total + b.total.total, core: a.total.core + b.total.core, pack: a.total.pack + b.total.pack,
    refined: a.total.refined + b.total.refined, monsters: a.total.monsters + b.total.monsters,
    resolved: a.total.resolved + b.total.resolved };
  const adventures = FOUNDRY.packages.filter(pkg => pkg.kind === "adventure");
  const outside = CATALOG.outsideCatalogue?.measured ?? [];
  const uncounted = CATALOG.books.flatMap(book => figures(book).uncounted);
  const out = [];
  out.push("### Overall", "");
  out.push("| | Books | Entries | DAS · Core | This pack | Core + pack | Monsters resolved |", "|---|---:|---:|---:|---:|---|---:|");
  out.push(`| **All rulebooks** | **${a.count + b.count}** | **${all.total}** | **${all.core}** | **${packCell(all)}** | ${bar(all.core + all.pack, all.total, { cells: 20 })} | **${monstersCell(all)}** |`);
  out.push(`| A. Official Foundry module | ${a.count} | ${a.total.total} | ${a.total.core} | ${packCell(a.total)} | ${bar(a.total.core + a.total.pack, a.total.total, { cells: 20 })} | ${monstersCell(a.total)} |`);
  out.push(`| B. Not on Foundry | ${b.count} | ${b.total.total} | ${b.total.core} | ${packCell(b.total)} | ${bar(b.total.core + b.total.pack, b.total.total, { cells: 20 })} | ${monstersCell(b.total)} |`, "");
  out.push("Entries are spells, class and subclass features, feats, species traits, options, items and monsters. A monster is one entry, counted "
    + "under DAS · Core when it is fully resolved (no feature of its stat block left open); the last column repeats that share, "
    + "which is already in the totals and the bars.", "");
  const ready = readinessByBook();
  // Only the books with an official module: the registry of the others does not carry the engine's coverage as a verdict.
  const readyA = ready.filter(({ book }) => foundryPackage(book.code));
  out.push("### Ready in play, official Foundry modules", "");
  out.push("A book reaches 100% here when none of its records is open: each one is automated by DAS · Core, or carries a rule of this "
    + "pack that was played in a running world, or was read twice and needs no work (the item's own data does it, or there is nothing "
    + "to automate). Counted on the pack's registry, one record per compendium document (each monster feature is a record), so the "
    + "figures differ from the catalogue's entries in the tables below. \"DAS · Core\" and \"No work needed\" are readings of the text and "
    + "the data, not plays; \"Open\" is a rule still wanted, drafted or waiting for a person, or a record not read yet.", "");
  out.push(...readinessTable(readyA), "");
  out.push("### A. Published as an official Foundry VTT module", "");
  out.push("DAS · Core itself automates the official modules it was written against (see the \"DAS · Core\" column), and it accepts "
    + "nothing outside the SRD in its public repositories, so the non-SRD rules of these books still belong in this pack.", "");
  out.push(...a.lines, "");
  if ( outside.length ) {
    out.push(`Not in the rulebook catalogue, measured from the module itself and counted like any other book: `
      + outside.map(extra => `${CATALOG.books.find(b => b.code === extra.code).name} (${extra.code}; version ${extra.version}, ${extra.source}, ${extra.measured})`).join("; ")
      + ".", "");
  }
  if ( adventures.length ) {
    out.push(`${adventures.map(pkg => `${pkg.title} (\`${pkg.id}\`)`).join(", ")}: these ${adventures.length} official packages are adventures, outside the scope of the tables. `
      + `The game system (\`${FOUNDRY.system.id}\`) carries the SRD in its own compendia.`, "");
  }
  out.push("### B. Not published on Foundry — rules still to implement", "");
  out.push("The content of these books reaches the table through importers, with no rules attached: this is where the pack matters most.", "");
  out.push(...b.lines, "");
  out.push("### Each rulebook, part by part", "");
  out.push("One block per rulebook, to open: its spells, class and subclass features, feats, species traits, options, items and monsters, each "
    + "with its own bar. A part the book has no entry for is left out. "
    + "Under the monsters, a second row counts their features one by one.", "");
  out.push("**A. Published as an official Foundry VTT module**", "");
  for ( const book of published.slice().sort(byYear) ) out.push(...details(book), "");
  out.push("**B. Not published on Foundry**", "");
  for ( const book of others.slice().sort(byYear) ) out.push(...details(book), "");
  const notes = [`Counts of ${CATALOG.computed}, monsters of ${CATALOG.monsters.computed} (docs/books.json); packages read on ${FOUNDRY.read} (docs/foundry-modules.json).`];
  if ( all.refined ) notes.push("\"(+n)\": rules of this pack on an entry already counted under DAS · Core (the pack completes the engine's entry, or serves another identifier of the same name); they are not added to the bar.");
  if ( uncounted.length ) notes.push(`Not counted, the catalogue having no such entry: ${uncounted.map(rule => `${rule.name} (${rule.book})`).join(", ")}.`);
  out.push(notes.join(" "));
  return out.join("\n");
}

/**
 * Ruling R5, for the rules written before it (legacy): the matched origins they neither name nor list as uncovered, by
 * "<book>|<identifier>", read from registry/. The generated rule does not carry them (its module stays as it was migrated).
 */
export function unaccountedByRule(dir = resolve(ROOT, "registry")) {
  const out = new Map();
  for ( const f of readdirSync(dir).filter(f => f.endsWith(".json") && !NOT_BOOKS.includes(f)) ) {
    for ( const r of JSON.parse(readFileSync(resolve(dir, f), "utf8")).records ?? [] ) {
      const gaps = unaccountedOrigins(r);
      if ( gaps.length ) out.set(`${r.book}|${r.identifier}`, gaps);
    }
  }
  return out;
}

/**
 * The rules played by hand (a person followed a manual scenario's checklist: `evidence.played.manual`), as "<book>|<identifier>",
 * read from registry/: shown as "Played by hand" and counted apart from the plays of the engine's runner.
 */
export function playedByHand(dir = resolve(ROOT, "registry")) {
  const out = new Set();
  for ( const f of readdirSync(dir).filter(f => f.endsWith(".json") && !NOT_BOOKS.includes(f)) ) {
    for ( const r of JSON.parse(readFileSync(resolve(dir, f), "utf8")).records ?? [] ) {
      if ( (r.state === "played") && (r.evidence?.played?.manual === true) ) out.add(`${r.book}|${r.identifier}`);
    }
  }
  return out;
}

/**
 * The rules whose review agreed only through Ruling R24's tolerances (`evidence.reviewed.tolerated`: optional detail, the
 * item's own damage), as "<book>|<identifier>", read from registry/ for records that stand reviewed or played: counted apart
 * from exact agreements.
 */
export function toleratedReviews(dir = resolve(ROOT, "registry")) {
  const out = new Set();
  for ( const f of readdirSync(dir).filter(f => f.endsWith(".json") && !NOT_BOOKS.includes(f)) ) {
    for ( const r of JSON.parse(readFileSync(resolve(dir, f), "utf8")).records ?? [] ) {
      if ( ["reviewed", "played"].includes(r.state) && r.evidence?.reviewed?.tolerated ) out.add(`${r.book}|${r.identifier}`);
    }
  }
  return out;
}

/**
 * Ruling R40: the rules a blind second review settled (`evidence.reviewed.via` "second-review": the first review disagreed
 * or was unsure, a second agreed with the draft), as "<book>|<identifier>", read from registry/ for records that stand
 * reviewed or played: counted apart.
 */
export function secondReviews(dir = resolve(ROOT, "registry")) {
  const out = new Set();
  for ( const f of readdirSync(dir).filter(f => f.endsWith(".json") && !NOT_BOOKS.includes(f)) ) {
    for ( const r of JSON.parse(readFileSync(resolve(dir, f), "utf8")).records ?? [] ) {
      const settled = r.evidence?.reviewed?.via === "second-review";
      if ( ["reviewed", "played"].includes(r.state) && settled ) out.add(`${r.book}|${r.identifier}`);
    }
  }
  return out;
}

/**
 * Ruling R41: the rules a redraft against two blind reviews settled (`evidence.reviewed.via` "redraft-against-reviews": two
 * reviewers read the text alike against an older draft, the new draft agreed with both), as "<book>|<identifier>", read
 * from registry/ for records that stand reviewed or played: counted apart, beside the second reviews.
 */
export function againstReviews(dir = resolve(ROOT, "registry")) {
  const out = new Set();
  for ( const f of readdirSync(dir).filter(f => f.endsWith(".json") && !NOT_BOOKS.includes(f)) ) {
    for ( const r of JSON.parse(readFileSync(resolve(dir, f), "utf8")).records ?? [] ) {
      const settled = r.evidence?.reviewed?.via === "redraft-against-reviews";
      if ( ["reviewed", "played"].includes(r.state) && settled ) out.add(`${r.book}|${r.identifier}`);
    }
  }
  return out;
}

/**
 * Ruling R43: the engineered rules that stand played (proven by one recorded play of a hand-written scenario, never reviewed),
 * as a Map of "<book>|<identifier>" to `{ leavesNote? }`, read from registry/: each is flagged in docs/RULES.md for the owner's
 * eye and counted apart.
 */
export function engineeredRules(dir = resolve(ROOT, "registry")) {
  const out = new Map();
  for ( const f of readdirSync(dir).filter(f => f.endsWith(".json") && !NOT_BOOKS.includes(f)) ) {
    for ( const r of JSON.parse(readFileSync(resolve(dir, f), "utf8")).records ?? [] ) {
      const engineered = r.rule?.engineered;
      if ( (r.state !== "played") || !engineered || (typeof engineered !== "object") ) continue;
      out.set(`${r.book}|${r.identifier}`, typeof engineered.leavesNote === "string" ? { leavesNote: engineered.leavesNote } : {});
    }
  }
  return out;
}

/** Ruling R43: what docs/RULES.md says beside an engineered rule (`info`: its engineeredRules entry), or "". */
export function engineeredNote(info) {
  if ( !info ) return "";
  const left = info.leavesNote ? ` Left to the table: ${info.leavesNote.replace(/\.?$/, ".")}` : "";
  return " Engineered (Ruling R43): proven by one recorded play of a hand-written scenario, not reviewed; for the owner's eye."
    + left;
}

/**
 * Ruling R27: the rules registry/ holds for a person (drafted and gated, not registered with DAS · Core: generate.mjs
 * emissionOf), in registry order, as `{ book, name, kind, page, because }` (`because` a key of HELD_REASONS; `origin` when the
 * rule has one). The pack's modules do not carry them, so they are read here, with legacy.json and review-queue.json.
 */
export function heldRules(dir = resolve(ROOT, "registry")) {
  const legacy = loadLegacy(dir);
  const queue = new Map(loadQueue(dir, "review").map(e => [e.key, e]));
  const out = [];
  for ( const f of readdirSync(dir).filter(f => f.endsWith(".json") && !NOT_BOOKS.includes(f)).sort() ) {
    for ( const { state, ...r } of JSON.parse(readFileSync(resolve(dir, f), "utf8")).records ?? [] ) {
      const emission = emissionOf(r, { legacy, queue });
      if ( !emission || emission.emitted ) continue;
      // A monster feature whose rule names no origin is shown with its creature: two "Flyby" of one page are two rows.
      const origin = r.rule.origin ?? (r.kind === "monster" ? r.owner : undefined);
      const compendium = compendiumOf(r);
      out.push({ book: r.book, name: r.name, ...(origin ? { origin } : {}), kind: r.kind, page: r.page,
        ...(compendium ? { compendium } : {}), because: emission.because });
    }
  }
  return out;
}

/**
 * Where a rule is in its book: its page, or (Ruling R56) the id of its document in the official package's compendia when the
 * package gives no page; a dash when it has neither (a held rule waiting for a person).
 */
export function citation({ page, compendium }) {
  if ( page !== null && page !== undefined ) return `p.${page}`;
  return compendium ? `compendium \`${compendium.id}\`` : "—";
}

/** The held rules of a book as rows of docs/RULES.md, after the table of the rules it ships; [] when it holds none. */
export function heldTable(rows) {
  if ( !rows.length ) return [];
  const out = ["Held for a person (Ruling R27): gated, not registered with DAS · Core until a person settles them.", "",
    "| Held rule | Kind | Page | Status |", "|---|---|---|---|"];
  for ( const row of rows ) {
    const name = row.origin ? `${row.name} (${row.origin})` : row.name;
    out.push(`| ${name} | ${kindLabel(row.kind)} | ${citation(row)} | Held: ${HELD_REASONS[row.because]} |`);
  }
  return [...out, ""];
}

/** The held rules counted by reason, for the closing line: " 3 more held for a person (review disagrees 2, …)." or "". */
export function heldLine(rows) {
  if ( !rows.length ) return "";
  const counts = Object.keys(HELD_REASONS).map(k => [k, rows.filter(r => r.because === k).length]).filter(([, n]) => n);
  return ` ${rows.length} more held for a person, not shipped (${counts.map(([k, n]) => `${HELD_REASONS[k]} ${n}`).join(", ")}).`;
}

/**
 * Ruling R29 (fix round 1): the engine keys a monster rule carries over because binding its item to the rule's identifier
 * would drop them, for its row of docs/RULES.md, or "".
 */
export function carriesNote(rule) {
  const keys = Array.isArray(rule.carries?.keys) ? rule.carries.keys : [];
  if ( !keys.length ) return "";
  return ` Carries over ${keys.length} engine key${keys.length === 1 ? "" : "s"} (${keys.join(", ")}).`;
}

/**
 * Ruling R58: the keys by which a monster rule replaces the engine's own reading of the feature (the engine misreads or
 * only partly reads it: the rule's `adds` says what), for its row of docs/RULES.md, or "".
 */
export function replacesNote(rule) {
  const keys = Array.isArray(rule.replaces) ? rule.replaces : [];
  if ( !keys.length ) return "";
  return ` Replaces the engine's own reading of ${keys.length} key${keys.length === 1 ? "" : "s"} (${keys.join(", ")}).`;
}

/**
 * Ruling R25: what a partial rule leaves to the table, for its row of docs/RULES.md (its `partial` counts by reason), or "".
 */
export function partialNote(rule) {
  const counts = Object.entries(rule.partial ?? {});
  if ( !counts.length ) return "";
  const total = counts.reduce((n, [, c]) => n + c, 0);
  const reasons = counts.map(([reason, n]) => `${reason} ${n}`).join(", ");
  return ` Partial: ${total} expectation${total === 1 ? "" : "s"} left to the table (${reasons}).`;
}

/**
 * The closing line of the rules block: the counts by status, plays by hand, reviews with R24 tolerances, rules settled by a
 * second review (Ruling R40), partial rules (Ruling R25) and engineered rules (Ruling R43, only when there are any) apart.
 */
export function countsLine(rules, { handPlayed = () => false, tolerated = new Set(), second = new Set(), against = new Set(),
  held = [], engineered = new Set() } = {}) {
  const count = status => rules.filter(rule => rule.status === status).length;
  const waiting = count("pending") ? `, ${count("pending")} pending` : "";
  const hand = rules.filter(handPlayed).length;
  const played = `${count("played")} played${hand ? ` (${hand} by hand)` : ""}`;
  const loose = rules.filter(rule => tolerated.has(`${rule.book}|${rule.identifier}`)).length;
  const tolerance = loose ? ` ${loose} of them reviewed with Ruling R24 tolerances (not an exact agreement).` : "";
  const settled = rules.filter(rule => second.has(`${rule.book}|${rule.identifier}`)).length;
  const tieBreak = settled ? ` ${settled} of them settled by a second review (Ruling R40).` : "";
  const redrafted = rules.filter(rule => against.has(`${rule.book}|${rule.identifier}`)).length;
  const twoReviews = redrafted
    ? ` ${redrafted} of them settled by a redraft that agrees with two reviews (Ruling R41).` : "";
  const partial = rules.filter(rule => partialNote(rule)).length;
  const partly = partial ? ` ${partial} of them partial (part of the entry left to the table).` : "";
  const built = rules.filter(rule => engineered.has(`${rule.book}|${rule.identifier}`)).length;
  const byPlay = built ? ` ${built} of them engineered (Ruling R43): proven by a recorded play, not by a review.` : "";
  return `${rules.length} rules: ${played}, ${count("validated")} validated${waiting}.${tolerance}${tieBreak}${twoReviews}`
    + partly + byPlay
    + heldLine(held);
}

const STATUS = { played: "Played", validated: "Validated", pending: "Pending" };
/** The label of each kind of rule (scripts/rules/book.mjs KINDS) in docs/RULES.md. */
export const KIND_LABELS = Object.freeze({ spell: "Spell", feat: "Feat", option: "Option", feature: "Feature",
  species: "Species trait", background: "Background", item: "Item", monster: "Monster feature", sense: "Sense" });
/** The label of a kind; an unknown kind is refused (thrown), never printed as "undefined". */
export function kindLabel(kind) {
  if ( !Object.hasOwn(KIND_LABELS, kind) ) throw new Error(`no label for the kind ${JSON.stringify(kind)} (KIND_LABELS)`);
  return KIND_LABELS[kind];
}

/** The block between `<!-- auto:rules -->` and `<!-- /auto:rules -->`: the pack's rules, book by book. */
export function renderRules() {
  const held = heldRules();
  const books = CATALOG.books.filter(book => [...RULES, ...held].some(rule => rule.book === book.code))
    .sort((a, b) => (Number(!foundryPackage(a.code)) - Number(!foundryPackage(b.code))) || byYear(a, b));
  const out = [];
  const unaccounted = unaccountedByRule();
  const byHand = playedByHand();
  const engineered = engineeredRules();
  const handPlayed = rule => (rule.status === "played") && byHand.has(`${rule.book}|${rule.identifier}`);
  const statusOf = rule => (handPlayed(rule) ? "Played by hand" : STATUS[rule.status]);
  for ( const book of books ) {
    const pkg = foundryPackage(book.code);
    out.push(`### ${book.code} · ${book.name}${/\(\d{4}\)$/.test(book.name) ? "" : ` (${book.year})`}`, "");
    out.push(pkg ? `Published as an official Foundry VTT module (\`${pkg}\`).` : "Not published on Foundry.", "");
    const shipped = RULES.filter(r => r.book === book.code);
    const head = ["| Rule | Kind | Page | What the module adds | Handled in | Status |", "|---|---|---|---|---|---|"];
    if ( shipped.length ) out.push(...head);
    for ( const rule of shipped ) {
      const name = rule.origin ? `${rule.name} (${rule.origin})` : rule.name;
      const pages = [citation(rule), ...(rule.alsoIn ?? []).map(other => `${other.book} p.${other.page}`)].join("; ");
      // Ruling R25: a partial rule says so where it is handled, and what it leaves to the table beside what it adds.
      const partial = partialNote(rule);
      const where = `${(rule.handledIn === "code") ? `code${rule.entry ? " + table" : ""}` : "table"}${partial ? ", partial" : ""}`;
      // Ruling R5: an origin whose item the rule does not reach is said, with why.
      const gaps = [...(rule.uncovered ?? []).map(u => ` Not covered on ${u.origin}: ${u.because}.`),
        ...(unaccounted.get(`${rule.book}|${rule.identifier}`) ?? []).map(o => ` Not checked on ${o} (the rule predates it).`)]
        .join("");
      const adds = `${rule.adds}${gaps}${partial}${carriesNote(rule)}${replacesNote(rule)}`
        + engineeredNote(engineered.get(`${rule.book}|${rule.identifier}`));
      out.push(`| ${name} | ${kindLabel(rule.kind)} | ${pages} | ${adds} | ${where} | ${statusOf(rule)} |`);
    }
    if ( shipped.length ) out.push("");
    out.push(...heldTable(held.filter(row => row.book === book.code)));
  }
  out.push(countsLine(RULES, { handPlayed, tolerated: toleratedReviews(), second: secondReviews(), against: againstReviews(),
    held, engineered: new Set(engineered.keys()) }));
  return out.join("\n");
}

/** The block between `<!-- auto:summary -->` and `<!-- /auto:summary -->` of the README: three lines, and the link. */
export function renderSummary() {
  const count = status => RULES.filter(rule => rule.status === status).length;
  const books = new Set(RULES.map(rule => rule.book)).size;
  return [
    `**${RULES.length} rules** from **${books} rulebooks**: ${count("played")} played in a running world, ${count("validated")} validated by the engine's`,
    `validator but not played${count("pending") ? `, ${count("pending")} pending (written for a key no released DAS · Core knows yet)` : ""}.`,
    `The full list, book by book — what each rule adds, where it is handled, how far it was checked: **[docs/RULES.md](${DOCS_URL}RULES.md)**.`
  ].join("\n");
}

/** Replaces what stands between the two markers of a block. */
function replaceBlock(text, name, body) {
  const open = `<!-- auto:${name} -->`, close = `<!-- /auto:${name} -->`;
  const start = text.indexOf(open), end = text.indexOf(close);
  if ( (start < 0) || (end < start) ) throw new Error(`markers ${open} … ${close} not found`);
  return `${text.slice(0, start + open.length)}\n${body}\n${text.slice(end)}`;
}

/** The generated files: each with the function that brings its blocks up to date. */
export const GENERATED = Object.freeze([
  { file: README, name: "README.md", refresh: text => replaceBlock(replaceBlock(text, "summary", renderSummary()), "books", renderBooks()) },
  { file: RULES_DOC, name: "docs/RULES.md", refresh: text => replaceBlock(text, "rules", renderRules()) }
]);

if ( process.argv[1] && (import.meta.url === pathToFileURL(process.argv[1]).href) ) {
  const check = process.argv.includes("--check");
  for ( const line of differences() ) console.log(`note: ${line}`);
  let stale = 0;
  for ( const { file, name, refresh } of GENERATED ) {
    const before = readFileSync(file, "utf8");
    const after = refresh(before);
    if ( after === before ) console.log(`${name} is up to date.`);
    else if ( check ) { stale++; console.error(`${name} is stale: run \`npm run books\`.`); }
    else { writeFileSync(file, after); console.log(`${name} updated.`); }
  }
  if ( stale ) process.exit(1);
}
