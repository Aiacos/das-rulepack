/**
 * fixtures/selectors/<origin>[.<book>].json: what DAS · Core's role selectors must resolve to on real items of each origin,
 * one pair of files per book (shape agreed with the Core's maintainer, 2026-12-01). The files carry ids, types and discriminating data only: this test keeps
 * them in that shape and keeps `expects` honest (an expected id exists on the item, the two origins ask the same selectors).
 */
import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const dir = new URL("../fixtures/selectors/", import.meta.url);
const files = readdirSync(dir).filter(f => f.endsWith(".json")).sort();
const read = f => JSON.parse(readFileSync(new URL(f, dir), "utf8"));
const ID = /^[A-Za-z0-9]{16}$/;
const KEYS = {
  file: ["book", "items", "origin", "originVersion"],
  item: ["activities", "effects", "expects", "identifier", "type"],
  activity: ["attack", "check", "damage", "effects", "id", "save", "sort", "type"],
  effect: ["enchantment", "id", "sort", "statuses"]
};
const keys = o => Object.keys(o).sort();
// Stored data as it is: the official Net's save applies an effect id that is not on the item (the Core repairs it with a data
// fix). The fixture keeps it, so `@save/effect` must not resolve there. Any other dangling reference is a mistake of ours.
const DANGLING = { "official.json": { net: "cMQAYD7OnCQK6Ux9" } };

describe("selector fixtures", () => {
  it("there is one file per origin and per book, named after them", () => {
    expect(files.length).toBeGreaterThanOrEqual(2);
    // The Player's Handbook keeps the two names the Core copied first; every other book adds its name.
    for ( const f of files ) {
      const { origin, book } = read(f);
      expect(f).toBe(book === "players-handbook" ? `${origin}.json` : `${origin}.${book}.json`);
    }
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
      for ( const a of item.activities ) for ( const id of a.effects ) {
        expect(effects.has(id) || DANGLING[f]?.[identifier] === id, `${identifier} ${a.id}`).toBe(true);
      }
      for ( const [selector, id] of Object.entries(item.expects) ) {
        expect(selector).toMatch(/^@[a-z]+(:[a-z0-9-]+)*(\/effect(:[a-z0-9-]+)?)?$/);
        if ( id !== null ) expect((/^@effect|\/effect/.test(selector) ? effects : activities).has(id), `${identifier} ${selector}`).toBe(true);
      }
    }
  });

  it("for one book, every origin has the same items and asks the same selectors of each", () => {
    const books = new Map();
    for ( const file of files.map(read) ) books.set(file.book, [...(books.get(file.book) ?? []), file]);
    for ( const [book, [first, ...others]] of books ) {
      expect(others.length, book).toBeGreaterThanOrEqual(1);
      for ( const other of others ) {
        expect(keys(other.items), book).toEqual(keys(first.items));
        for ( const identifier of keys(first.items) ) {
          expect(keys(other.items[identifier].expects), identifier).toEqual(keys(first.items[identifier].expects));
        }
      }
    }
  });
});
