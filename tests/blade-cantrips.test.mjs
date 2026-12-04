import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { BLADE_CANTRIPS, hitDice, hitFormula, leapFormula, gapFeet, withinLeap, hitTargets }
  from "../scripts/core/blade-cantrips.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));

const grid = { size: 100, distance: 5 };
const at = (i, j, width=1, height=1) => ({ x: i * 100, y: j * 100, width, height });

describe("Green-Flame Blade (TCE p.107)", () => {
  it("extra dice on a hit: none before 5th level, then 1d8, 2d8 at 11th, 3d8 at 17th", () => {
    expect([1, 4, 5, 10, 11, 16, 17, 20].map(hitDice)).toEqual([0, 0, 1, 1, 2, 2, 3, 3]);
    expect([1, 5, 11, 17].map(hitFormula)).toEqual([null, "1d8", "2d8", "3d8"]);
  });

  it("the leaping fire is the spellcasting modifier, plus the dice from 5th level", () => {
    expect(leapFormula(1, 3)).toBe("3");
    expect(leapFormula(5, 3)).toBe("1d8 + 3");
    expect(leapFormula(11, 5)).toBe("2d8 + 5");
    expect(leapFormula(5, 0)).toBe("1d8");
    expect(leapFormula(5, -1)).toBe("1d8 - 1");
    expect(leapFormula(1, -1)).toBe("0");   // never negative damage
  });

  it("Green-Flame Blade alone, its fire typed; Booming Blade is DAS · Core's since 0.298.0 (Ruling R50)", () => {
    expect(Object.keys(BLADE_CANTRIPS)).toEqual(["green-flame-blade"]);
    expect(BLADE_CANTRIPS["green-flame-blade"].type).toBe("fire");
    expect(Object.hasOwn(BLADE_CANTRIPS, "booming-blade")).toBe(false);
  });

  it("the glue leaves Booming Blade to the engine: no sheathing effect, no movement or turn hook", () => {
    const source = readFileSync(resolve(HERE, "../scripts/blade-cantrips.mjs"), "utf8");
    expect(source).not.toMatch(/["']booming-blade["']/);
    expect(source).not.toMatch(/flags\?\.\[MODULE_ID\]\?\.booming|booming:/);
    for (const hook of ["updateToken", "combatTurnChange", "updateWorldTime"]) {
      expect(source, hook).not.toMatch(new RegExp(`Hooks\\.on\\("${hook}"`));
    }
  });

  it("the fire leaps only to a creature within 5 feet of the target", () => {
    expect(gapFeet(at(2, 2), at(3, 2), grid)).toBe(0);
    expect(gapFeet(at(2, 2), at(4, 2), grid)).toBe(5);
    expect(withinLeap(at(2, 2), at(3, 3), grid)).toBe(true);    // diagonal neighbour
    expect(withinLeap(at(2, 2), at(4, 2), grid)).toBe(false);   // one empty square between
    expect(withinLeap(at(2, 2, 2, 2), at(4, 3), grid)).toBe(true);    // next to a Large creature
    expect(withinLeap(at(2, 2, 2, 2), at(5, 3), grid)).toBe(false);
  });

  it("reads the hit targets from a settled attack only", () => {
    const targets = [{ token: "Scene.s.Token.a", hit: true }, { token: "Scene.s.Token.b", hit: false },
      { token: "Scene.s.Token.c", hit: true, unaffected: { reason: "immune" } }];
    expect(hitTargets({ step: "done", plan: { attack: true }, targets })).toEqual(["Scene.s.Token.a"]);
    expect(hitTargets({ step: "missed", plan: { attack: true }, targets: [{ token: "x", hit: false }] })).toEqual([]);
    expect(hitTargets({ step: "awaitingRolls", plan: { attack: true }, targets })).toBe(null);
    expect(hitTargets({ step: "awaitingAttack", plan: { attack: true }, targets })).toBe(null);
    expect(hitTargets({ step: "done", plan: { attack: false }, targets })).toBe(null);
    expect(hitTargets(undefined)).toBe(null);
  });
});

describe("translations", () => {
  const read = lang => JSON.parse(readFileSync(resolve(HERE, `../lang/${lang}.json`), "utf8"));
  it("English and Italian have the same keys and placeholders", () => {
    const en = read("en"), it_ = read("it");
    expect(Object.keys(it_).sort()).toEqual(Object.keys(en).sort());
    for ( const key of Object.keys(en) ) {
      const holes = text => (text.match(/\{[a-z]+\}/g) ?? []).sort();
      expect(holes(it_[key]), key).toEqual(holes(en[key]));
    }
  });
  it("the deprecated teleport option is not read", () => {
    const source = readFileSync(resolve(HERE, "../scripts/blade-cantrips.mjs"), "utf8");
    expect(source).not.toMatch(/options\?*\.teleport/);
  });
  it("every key used in the scripts exists", () => {
    const en = read("en");
    for ( const file of ["shadow-blade.mjs", "blade-cantrips.mjs"] ) {
      const source = readFileSync(resolve(HERE, "../scripts", file), "utf8");
      for ( const [, key] of source.matchAll(/loc\("([A-Za-z.]+)"/g) ) expect(en[`DASRULEPACK.${key}`], `${file}: ${key}`).toBeTruthy();
      for ( const [, key] of source.matchAll(/"(DASRULEPACK\.[A-Za-z.]+)"/g) ) expect(en[key], `${file}: ${key}`).toBeTruthy();
    }
  });
});
