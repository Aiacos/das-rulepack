import { describe, it, expect, beforeEach } from "vitest";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { PLUTONIUM, registerImporters } from "../scripts/importers.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));

const readJson = path => JSON.parse(readFileSync(resolve(HERE, "..", path), "utf8"));
const { languages } = readJson("module.json");
const lang = code => readJson(languages.find(entry => entry.lang === code).path);

beforeEach(() => { globalThis.game = { i18n: { localize: key => lang("en")[key] ?? key } }; });

describe("importers declared to DAS · Core", () => {
  it.each([
    ["en", "Items imported by Plutonium"],
    ["fr", "Objets importés par Plutonium"]
  ])("declares Plutonium by its flag with the %s diagnostic strings", (code, name) => {
    const strings = lang(code);
    game.i18n.localize = key => strings[key] ?? key;
    const seen = [];
    const id = registerImporters({ diagnostic: { registerImporter: def => { seen.push(def); return `imported-${def.id}`; } } });
    expect(id).toBe("imported-plutonium");
    expect(seen).toEqual([{ id: "plutonium", flag: "plutonium", icon: PLUTONIUM.icon,
      name, hint: strings["DASRULEPACK.Importer.Plutonium.Hint"] }]);
  });

  it("does nothing on an engine without the extension point, and survives a refusal", () => {
    expect(registerImporters({})).toBeNull();
    expect(registerImporters(null)).toBeNull();
    const original = console.error;
    console.error = () => {};
    try { expect(registerImporters({ diagnostic: { registerImporter: () => { throw new Error("refused"); } } })).toBeNull(); }
    finally { console.error = original; }
  });

  it("retains every message and formatting placeholder in the declared translations", () => {
    const source = lang("en");
    const placeholders = text => (text.match(/\{\w+\}/g) ?? []).sort();
    for ( const { lang: code } of languages.filter(entry => entry.lang !== "en") ) {
      const strings = lang(code);
      expect(Object.keys(strings).sort(), code).toEqual(Object.keys(source).sort());
      for ( const [key, text] of Object.entries(source) ) {
        expect(strings[key], `${code}: ${key}`).toMatch(/\S/);
        expect(placeholders(strings[key]), `${code}: ${key}`).toEqual(placeholders(text));
      }
    }
  });
});
