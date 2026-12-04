import { describe, it, expect } from "vitest";
import { diceForLevel, bladeData, bladeIsFocus, inShadow, isThrown, isBladeIdentifier, sharedEnchantments, turnAdvanced, BLADE_IDENTIFIER }
  from "../scripts/core/shadow-blade.mjs";

describe("Shadow Blade (XGE p.164)", () => {
  it("damage dice follow the slot level: 2d8, 3d8 at 3-4, 4d8 at 5-6, 5d8 at 7+", () => {
    expect([1, 2, 3, 4, 5, 6, 7, 8, 9].map(diceForLevel)).toEqual([2, 2, 3, 3, 4, 4, 5, 5, 5]);
    expect(diceForLevel(undefined)).toBe(2);
  });

  it("the blade is a proficient simple melee weapon: psychic, finesse, light, thrown 20/60", () => {
    const data = bladeData({ level: 5, name: "Shadow Blade", img: "x.webp", moduleId: "das-rulepack", spellUuid: "Actor.a.Item.s",
      activityId: "abcdefghijklmnop" });
    expect(data.name).toBe("Shadow Blade (4d8)");
    expect(data.system.type.value).toBe("simpleM");
    expect(data.system.proficient).toBe(1);
    expect(data.system.equipped).toBe(true);
    expect(data.system.properties).toEqual(expect.arrayContaining(["fin", "lgt", "thr"]));
    expect(data.system.range).toMatchObject({ value: 20, long: 60, units: "ft" });
    expect(data.system.damage.base).toMatchObject({ number: 4, denomination: 8, types: ["psychic"] });
    expect(data.system.identifier).toBe(BLADE_IDENTIFIER);
    const [activity] = Object.values(data.system.activities);
    expect(activity).toMatchObject({ _id: "abcdefghijklmnop", type: "attack", damage: { includeBase: true } });
    expect(data.flags["das-rulepack"].shadowBlade).toEqual({ spell: "Actor.a.Item.s", level: 5, thrown: false });
  });

  it("advantage only when the target is in dim light or darkness", () => {
    expect(["dim", "dark", "magical"].map(inShadow)).toEqual([true, true, true]);
    expect(["bright", null, undefined, ""].map(inShadow)).toEqual([false, false, false, false]);
  });

  it("recognises thrown attack modes", () => {
    expect(["thrown", "thrown-offhand"].map(isThrown)).toEqual([true, true]);
    expect(["oneHanded", "offhand", undefined].map(isThrown)).toEqual([false, false, false]);
  });

  it("recognises its own blade and those conjured by DDB Importer, not the spell or other items", () => {
    expect(["shadow-blade-weapon", "shadow-blade-2d8", "shadow-blade-5d8"].map(isBladeIdentifier)).toEqual([true, true, true]);
    expect(["shadow-blade", "shadow-blade-6d8", "dagger", null].map(isBladeIdentifier)).toEqual([false, false, false, false]);
  });

  it("a blade dissipates when the turn ends, not when the GM steps back a turn", () => {
    expect(turnAdvanced({ round: 1, turn: 2 }, { round: 1, turn: 3 })).toBe(true);
    expect(turnAdvanced({ round: 1, turn: 3 }, { round: 2, turn: 0 })).toBe(true);
    expect(turnAdvanced({ round: 1, turn: 3 }, { round: 1, turn: 2 })).toBe(false);
    expect(turnAdvanced({ round: 2, turn: 0 }, { round: 1, turn: 3 })).toBe(false);
    expect(turnAdvanced({ round: 1, turn: 2 }, { round: 1, turn: 2 })).toBe(false);
  });
});

describe("Shadow Blade: enchantments shared with the caster's other weapons", () => {
  const A = "Actor.aaaaaaaaaaaaaaaa";
  const song = { _id: "e1", type: "enchantment", name: "Bladework", origin: `${A}.ActiveEffect.bbbbbbbbbbbbbbbb`, system: { changes: [1] } };
  const weapon = (id, effects = []) => ({ id, effects });

  it("the blade gets an enchantment an effect of the actor put on every other weapon, with the id it has there", () => {
    const out = sharedEnchantments([weapon("rapier", [song]), weapon("dagger", [{ ...song, _id: "e2" }]), weapon("blade")], "blade", A);
    expect(out).toEqual([{ _id: "e1", type: "enchantment", name: "Bladework", origin: song.origin, system: { changes: [1] } }]);
  });

  it("nothing is copied when one other weapon lacks it, when the blade has it, or when it is disabled", () => {
    expect(sharedEnchantments([weapon("rapier", [song]), weapon("dagger"), weapon("blade")], "blade", A)).toEqual([]);
    expect(sharedEnchantments([weapon("rapier", [song]), weapon("blade", [{ ...song, _id: "e9" }])], "blade", A)).toEqual([]);
    expect(sharedEnchantments([weapon("rapier", [{ ...song, disabled: true }]), weapon("blade")], "blade", A)).toEqual([]);
  });

  it("an enchantment cast on a weapon (its origin is an item's activity) or of another actor is never copied", () => {
    const spell = { ...song, origin: `${A}.Item.cccccccccccccccc.Activity.dddddddddddddddd` };
    const foreign = { ...song, origin: "Actor.zzzzzzzzzzzzzzzz.ActiveEffect.bbbbbbbbbbbbbbbb" };
    expect(sharedEnchantments([weapon("rapier", [spell, foreign]), weapon("blade")], "blade", A)).toEqual([]);
    expect(sharedEnchantments([weapon("rapier", [{ ...song, type: "base" }]), weapon("blade")], "blade", A)).toEqual([]);
  });

  it("without another weapon, without the blade or without an actor there is nothing to share", () => {
    expect(sharedEnchantments([weapon("blade")], "blade", A)).toEqual([]);
    expect(sharedEnchantments([weapon("rapier", [song])], "blade", A)).toEqual([]);
    expect(sharedEnchantments([weapon("rapier", [song]), weapon("blade")], "blade", "")).toEqual([]);
  });
});

describe("Shadow Blade: a spellcasting focus for a caster whose melee weapons are foci", () => {
  it("is one for the 2024 feature, by its identifier and the rules it states", () => {
    expect(bladeIsFocus([{ identifier: "bladesong", rules: "2024" }, { identifier: "training-in-war-and-song", rules: "2024" }])).toBe(true);
  });

  it("is not for the earlier printing of the same feature, for another feature, or for no feature", () => {
    expect(bladeIsFocus([{ identifier: "training-in-war-and-song", rules: "2014" }])).toBe(false);
    expect(bladeIsFocus([{ identifier: "training-in-war-and-song" }])).toBe(false);
    expect(bladeIsFocus([{ identifier: "war-caster", rules: "2024" }])).toBe(false);
    expect(bladeIsFocus([])).toBe(false);
    expect(bladeIsFocus(undefined)).toBe(false);
  });
});
