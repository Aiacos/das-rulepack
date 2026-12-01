/**
 * fixtures/selectors/<origin>.json: what DAS · Core's role selectors must resolve to on real items of each origin (shape
 * agreed with the Core's maintainer, 2026-12-01). The files carry ids, types and discriminating data only: this test keeps
 * them in that shape and keeps `expects` honest (an expected id exists on the item, the two origins ask the same selectors).
 */
import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const dir = new URL("../fixtures/selectors/", import.meta.url);
const files = readdirSync(dir).filter(f => f.endsWith(".json")).sort();
const read = f => JSON.parse(readFileSync(new URL(f, dir), "utf8"));
const ID = /^[A-Za-z0-9]{16}$/;
const KEYS = {
  file: ["items", "origin", "originVersion"],
  item: ["activities", "effects", "expects", "identifier", "type"],
  activity: ["attack", "check", "damage", "effects", "id", "save", "sort", "type"],
  effect: ["enchantment", "id", "sort", "statuses"]
};
const keys = o => Object.keys(o).sort();

describe("selector fixtures", () => {
  it("there is one file per origin, named after it", () => {
    expect(files.length).toBeGreaterThanOrEqual(2);
    for ( const f of files ) expect(read(f).origin).toBe(f.replace(/\.json$/, ""));
  });

  it.each(files)("%s holds ids, types and discriminating data only", f => {
    const file = read(f);
    expect(keys(file)).toEqual(KEYS.file);
    expect(file.originVersion).toMatch(/^\d+\.\d+\.\d+$/);
    for ( const item of Object.values(file.items) ) {
      expect(keys(item)).toEqual(KEYS.item);
      for ( const a of item.activities ) {
        expect(keys(a)).toEqual(KEYS.activity);
        expect(a.id).toMatch(ID);
        expect(a.save === null || keys(a.save).join() === "abilities").toBe(true);
        expect(a.check === null || keys(a.check).join() === "ability").toBe(true);
        expect(a.attack === null || keys(a.attack).join() === "classification,type").toBe(true);
      }
      for ( const e of item.effects ) {
        expect(keys(e)).toEqual(KEYS.effect);
        expect(e.id).toMatch(ID);
      }
    }
  });

  it.each(files)("%s: an activity applies effects of its own item, an expected id is on the item", f => {
    for ( const [identifier, item] of Object.entries(read(f).items) ) {
      const activities = new Set(item.activities.map(a => a.id));
      const effects = new Set(item.effects.map(e => e.id));
      for ( const a of item.activities ) for ( const id of a.effects ) expect(effects.has(id), `${identifier} ${a.id}`).toBe(true);
      for ( const [selector, id] of Object.entries(item.expects) ) {
        expect(selector).toMatch(/^@[a-z]+(:[a-z0-9-]+)*(\/effect(:[a-z0-9-]+)?)?$/);
        if ( id !== null ) expect((/^@effect|\/effect/.test(selector) ? effects : activities).has(id), `${identifier} ${selector}`).toBe(true);
      }
    }
  });

  it("every origin has the same items and asks the same selectors of each", () => {
    const [first, ...others] = files.map(read);
    for ( const other of others ) {
      expect(keys(other.items)).toEqual(keys(first.items));
      for ( const identifier of keys(first.items) ) {
        expect(keys(other.items[identifier].expects), identifier).toEqual(keys(first.items[identifier].expects));
      }
    }
  });
});
