// Generated from registry/xge.json by npm run build:rules — do not edit.
/**
 * Xanathar's Guide to Everything (2017).
 *
 * The activity and effect ids are those of the items imported by DDB Importer (its ids are stable from one import to the next);
 * an item from another source keeps the general rules of the engine, and the parts of a rule that name an id do nothing on it.
 */
import { book } from "../book.mjs";

export const BOOK = "XGE";

export const RULES = book(BOOK, [
  // Shadow Blade (XGE p.164): casting the spell again while concentrating calls the blade back, for a bonus action
  // and no slot. The blade itself: scripts/shadow-blade.mjs.
  {
    "identifier": "shadow-blade",
    "name": "Shadow Blade",
    "page": 164,
    "kind": "spell",
    "status": "played",
    "handledIn": "code",
    "adds": "The blade is in the caster's hand as soon as the spell is cast (created on the spot, or adopted when the item's own data conjures it), sized by the slot (2d8 / 3d8 / 4d8 / 5d8), and leaves with the concentration. Advantage against a target in dim light or darkness. A thrown blade dissipates at the end of the turn; casting the spell again while concentrating brings it back without a slot.",
    "code": "scripts/shadow-blade.mjs",
    "entry": {
      "recast": true,
      "recastCost": "bonus"
    }
  },

  // Frostbite (XGE p.156, EE): the effect "Frostbitten" ends at the end of its bearer's turn; while it is on, the
  // bearer's first weapon attack is rolled with disadvantage and uses the effect up.
  {
    "identifier": "frostbite",
    "name": "Frostbite",
    "page": 156,
    "kind": "spell",
    "status": "played",
    "handledIn": "table",
    "adds": "Disadvantage on the target's next weapon attack before the end of its next turn, then the effect is spent.",
    "entry": {
      "effectEnds": {
        "ZNq8opE3LPDQFXup": "bearerTurnEnd"
      },
      "triggers": [
        {
          "on": "preAttackRoll",
          "via": "effect",
          "if": {
            "source.hasEffect": "frostbite",
            "activity.isWeapon": true
          },
          "do": [
            {
              "type": "disadvantage"
            },
            {
              "type": "consume",
              "side": "source"
            }
          ]
        }
      ]
    }
  },

  // Zephyr Strike (XGE p.171): no opportunity attacks against the caster's movement while the spell's effect is
  // on.
  {
    "identifier": "zephyr-strike",
    "name": "Zephyr Strike",
    "page": 171,
    "kind": "spell",
    "status": "validated",
    "handledIn": "table",
    "adds": "The caster's movement provokes no opportunity attacks while the spell lasts.",
    "entry": {
      "noOpportunity": "whileEffect"
    }
  },

  // Psychic Scream (XGE p.163): the stunning effect lets its bearer repeat the save at the end of each of its
  // turns.
  {
    "identifier": "psychic-scream",
    "name": "Psychic Scream",
    "page": 163,
    "kind": "spell",
    "status": "played",
    "handledIn": "table",
    "adds": "A stunned target repeats the save at the end of each of its turns.",
    "entry": {
      "triggers": [
        {
          "on": "endOfTurn",
          "via": "effect",
          "fromEffect": "DkdkPXVGU9anSsuT",
          "do": [
            {
              "type": "resave"
            }
          ]
        }
      ]
    }
  },

  // Holy Weapon (XGE p.157), the burst that ends the spell: the blinding effect lets its bearer repeat the save at
  // the end of each of its turns.
  {
    "identifier": "holy-weapon",
    "name": "Holy Weapon",
    "page": 157,
    "kind": "spell",
    "status": "validated",
    "handledIn": "table",
    "adds": "A creature blinded by the burst repeats the save at the end of each of its turns.",
    "entry": {
      "triggers": [
        {
          "on": "endOfTurn",
          "via": "effect",
          "fromEffect": "AVAqMpoVU6J5tDTM",
          "do": [
            {
              "type": "resave"
            }
          ]
        }
      ]
    }
  },

  // Earth Tremor (XGE p.155): a successful save takes no damage; the item's data gives half.
  {
    "identifier": "earth-tremor",
    "name": "Earth Tremor",
    "page": 155,
    "kind": "spell",
    "status": "played",
    "handledIn": "table",
    "adds": "No damage on a successful save (the imported data gives half).",
    "entry": {
      "saveDamage": {
        "saveEarthTremorI": "none"
      }
    }
  },

  // Pyrotechnics (XGE p.163), fireworks: the blinding effect ends at the end of the caster's next turn.
  {
    "identifier": "pyrotechnics",
    "name": "Pyrotechnics",
    "page": 163,
    "kind": "spell",
    "status": "validated",
    "handledIn": "table",
    "adds": "Blinded by the fireworks ends at the end of the caster's next turn.",
    "entry": {
      "effectEnds": {
        "ZjHJQ7woRp98O6cT": "casterTurnEnd"
      }
    }
  },

  // Snare (XGE p.165): the restraining effect lets its bearer repeat the save at the end of each of its turns.
  {
    "identifier": "snare",
    "name": "Snare",
    "page": 165,
    "kind": "spell",
    "status": "validated",
    "handledIn": "table",
    "adds": "A restrained creature repeats the save at the end of each of its turns.",
    "entry": {
      "triggers": [
        {
          "on": "endOfTurn",
          "via": "effect",
          "fromEffect": "e9NG1SwNcR4UZAXY",
          "do": [
            {
              "type": "resave"
            }
          ]
        }
      ]
    }
  },

  // Watery Sphere (XGE p.170): the restraining effect lets its bearer repeat the save at the end of each of its
  // turns.
  {
    "identifier": "watery-sphere",
    "name": "Watery Sphere",
    "page": 170,
    "kind": "spell",
    "status": "validated",
    "handledIn": "table",
    "adds": "A restrained creature repeats the save at the end of each of its turns.",
    "entry": {
      "triggers": [
        {
          "on": "endOfTurn",
          "via": "effect",
          "fromEffect": "b4gGKWLyZdmGqgrO",
          "do": [
            {
              "type": "resave"
            }
          ]
        }
      ]
    }
  },

  // Power Word Pain (XGE p.163): the effect lets its bearer repeat the save at the end of each of its turns.
  {
    "identifier": "power-word-pain",
    "name": "Power Word Pain",
    "page": 163,
    "kind": "spell",
    "status": "validated",
    "handledIn": "table",
    "adds": "The target repeats the Constitution save at the end of each of its turns.",
    "entry": {
      "triggers": [
        {
          "on": "endOfTurn",
          "via": "effect",
          "fromEffect": "zZ96n2pATqQe1y8v",
          "do": [
            {
              "type": "resave"
            }
          ]
        }
      ]
    }
  },

  // Wall of Light (XGE p.170): the blinding effect lets its bearer repeat the save at the end of each of its
  // turns.
  {
    "identifier": "wall-of-light",
    "name": "Wall of Light",
    "page": 170,
    "kind": "spell",
    "status": "validated",
    "handledIn": "table",
    "adds": "A blinded creature repeats the save at the end of each of its turns.",
    "entry": {
      "triggers": [
        {
          "on": "endOfTurn",
          "via": "effect",
          "fromEffect": "VGU8pflgbBnWKJ7E",
          "do": [
            {
              "type": "resave"
            }
          ]
        }
      ]
    }
  },

  // A sense, declared with the engine's generic `sense` block (DAS · Core, `module/scripts/core/senses.mjs`). It was first
  // proposed to DAS · Core (dnd5e-combat pull request 128) and belongs here: the engine's public repositories carry nothing from
  // non-SRD books. It needs a DAS · Core that knows the `sense` key (pull requests 119 and 122 of dnd5e-combat, not in a release
  // at the time of writing). On an older engine the entry is rejected when the pack registers (the engine logs it); the other
  // rules are registered all the same.
  // Ghostly Gaze (eldritch invocation, XGE p.56): declared as a sight that walls do not stop, with a range of 30
  // ft, carried by the effect the invocation places on its user. It needs working eyes (`needs`): off while the
  // user is Blinded, and an Invisible creature stays unseen. Whatever else the effect grants is left to the
  // effect.
  {
    "identifier": "ghostly-gaze",
    "name": "Ghostly Gaze",
    "page": 56,
    "kind": "sense",
    "status": "played",
    "handledIn": "table",
    "origin": "Eldritch Invocation",
    "catalog": "option",
    "adds": "A sight that walls do not stop within 30 ft, carried by the effect the invocation places on its user; off while the user is Blinded.",
    "entry": {
      "sense": {
        "kind": "sight",
        "range": 30,
        "units": "ft",
        "via": "effect",
        "walls": false,
        "needs": "sight"
      }
    }
  },

  {
    "identifier": "bountiful-luck",
    "name": "Bountiful Luck",
    "page": 73,
    "kind": "feat",
    "status": "played",
    "handledIn": "table",
    "adds": "When a seen ally within 30 ft gets a natural 1 on a save or a check of known DC, the bearer is offered its reaction to reroll that d20; the new die stands.",
    "entry": {
      "rollBonus": {
        "activity": "utilityBouLufNe0",
        "on": [
          "save",
          "check"
        ],
        "reroll": {
          "natural": 1
        },
        "others": {
          "range": 30,
          "units": "ft",
          "allies": true
        }
      }
    },
    "uncovered": [
      {
        "origin": "plutonium",
        "because": "engineered against the DDB Importer item only (Ruling R52)"
      }
    ]
  },

  {
    "identifier": "dragon-fear",
    "name": "Dragon Fear",
    "page": 74,
    "kind": "feat",
    "status": "played",
    "handledIn": "table",
    "adds": "A creature carrying the roar's Frightened effect repeats the Wisdom save each time it takes damage; a success removes the effect.",
    "entry": {
      "triggers": [
        {
          "on": "isDamaged",
          "via": "effect",
          "do": [
            {
              "type": "resave"
            }
          ]
        }
      ]
    },
    "uncovered": [
      {
        "origin": "plutonium",
        "because": "engineered against the DDB Importer item only (Ruling R52)"
      }
    ]
  },

  {
    "identifier": "dragon-hide",
    "name": "Dragon Hide",
    "page": 74,
    "kind": "feat",
    "status": "played",
    "handledIn": "table",
    "adds": "The feat's AC-formula effect is kept active only while the bearer wears no light, medium or heavy armor; a shield does not switch it off.",
    "entry": {
      "effectWhile": {
        "BCcuDY3Q6lTBVs0H": {
          "if": {
            "notArmor": [
              "light",
              "medium",
              "heavy"
            ]
          }
        }
      }
    },
    "uncovered": [
      {
        "origin": "plutonium",
        "because": "engineered against the DDB Importer item only (Ruling R52)"
      }
    ]
  },

  {
    "identifier": "dwarven-fortitude",
    "name": "Dwarven Fortitude",
    "page": 74,
    "kind": "feat",
    "status": "played",
    "handledIn": "table",
    "adds": "In combat, the feat's Hit Die healing activity costs the turn's action and takes the Dodge action, so the heal and the Dodging state come together.",
    "entry": {
      "basicActions": {
        "utilityDwaFofNe0": "dodge"
      },
      "usageLimits": {
        "utilityDwaFofNe0": {
          "cost": "action"
        }
      }
    },
    "uncovered": [
      {
        "origin": "plutonium",
        "because": "engineered against the DDB Importer item only (Ruling R52)"
      }
    ]
  },

  {
    "identifier": "flames-of-phlegethos",
    "name": "Flames of Phlegethos",
    "page": 74,
    "kind": "feat",
    "status": "played",
    "handledIn": "table",
    "adds": "While the wreathing effect is on its bearer, a creature that lands a melee hit from the next square takes the feat's 1d4 fire damage activity.",
    "entry": {
      "triggers": [
        {
          "on": "isHit",
          "via": "effect",
          "fromEffect": "XWAkLSQzaW0GeraT",
          "if": {
            "activity.isMelee": true,
            "target.within": {
              "distance": 5,
              "units": "ft"
            }
          },
          "do": [
            {
              "type": "damage",
              "to": "source",
              "activity": "addFlamesDamage1"
            }
          ]
        }
      ]
    },
    "uncovered": [
      {
        "origin": "plutonium",
        "because": "engineered against the DDB Importer item only (Ruling R52)"
      }
    ]
  },

  {
    "identifier": "second-chance",
    "name": "Second Chance",
    "page": 75,
    "kind": "feat",
    "status": "played",
    "handledIn": "table",
    "adds": "When the bearer is hit by an attacker it sees, it is offered the feat's reaction; taken, the attacker rerolls and the new roll is judged.",
    "entry": {
      "triggers": [
        {
          "on": "isHit",
          "if": {
            "target.seesSource": true
          },
          "do": [
            {
              "type": "use",
              "activity": "utilitySecChfNe0"
            },
            {
              "type": "reroll"
            }
          ]
        }
      ]
    },
    "uncovered": [
      {
        "origin": "plutonium",
        "because": "engineered against the DDB Importer item only (Ruling R52)"
      }
    ]
  },

  {
    "identifier": "ancestral-protectors",
    "name": "Ancestral Protectors",
    "page": 9,
    "kind": "feature",
    "status": "played",
    "handledIn": "table",
    "origin": "Ancestral Guardian 3",
    "adds": "While raging, a hit offers to mark the creature once per turn; until the barbarian's next turn it attacks others than the barbarian at Disadvantage.",
    "entry": {
      "hitRider": {
        "effect": "TWiCCMvM4ubegaI1",
        "oncePerTurn": true,
        "whileActive": true
      },
      "duringRage": {
        "enable": [
          "TWiCCMvM4ubegaI1"
        ]
      },
      "effectEnds": {
        "TWiCCMvM4ubegaI1": "casterTurnStart"
      },
      "triggers": [
        {
          "on": "preAttackRoll",
          "via": "effect",
          "fromEffect": "TWiCCMvM4ubegaI1",
          "if": {
            "source.hasEffect": "ancestral-protectors",
            "not": {
              "any": [
                {
                  "source.hasEffectFromTarget": "ancestral-protectors"
                },
                {
                  "source.hasFeature": "ancestral-protectors"
                }
              ]
            }
          },
          "do": [
            {
              "type": "disadvantage"
            }
          ]
        }
      ]
    },
    "uncovered": [
      {
        "origin": "plutonium",
        "because": "engineered against the DDB Importer item only (Ruling R52)"
      }
    ]
  },

  {
    "identifier": "masters-flourish",
    "name": "Master's Flourish",
    "page": 15,
    "kind": "feature",
    "status": "played",
    "handledIn": "table",
    "origin": "Swords 14",
    "adds": "After a weapon hit the engine offers a free d6 flourish die in the weapon's damage type, sharing the once-per-turn mark of the Blade Flourish options.",
    "entry": {
      "hitRider": {
        "formula": "1d6",
        "weaponDamage": true,
        "oncePerTurn": "blade-flourish",
        "weapons": [
          "simpleM",
          "simpleR",
          "martialM",
          "martialR",
          "improv"
        ]
      }
    },
    "uncovered": [
      {
        "origin": "plutonium",
        "because": "engineered against the DDB Importer item only (Ruling R52)"
      }
    ]
  },

  {
    "identifier": "blade-flourish",
    "name": "Blade Flourish",
    "page": 15,
    "kind": "feature",
    "status": "played",
    "handledIn": "table",
    "origin": "Swords 3",
    "adds": "After a weapon hit the engine offers the three flourish options; the one taken spends a Bardic Inspiration use and adds its die in the weapon's damage type, one per turn.",
    "entry": {
      "hitRider": [
        {
          "name": "damageDefFlclNe0",
          "damage": "damageDefFlclNe0",
          "pays": "bardic-inspiration",
          "weaponDamage": true,
          "oncePerTurn": "blade-flourish",
          "weapons": [
            "simpleM",
            "simpleR",
            "martialM",
            "martialR",
            "improv"
          ]
        },
        {
          "name": "damageSlaFlclNe1",
          "damage": "damageSlaFlclNe1",
          "pays": "bardic-inspiration",
          "weaponDamage": true,
          "oncePerTurn": "blade-flourish",
          "weapons": [
            "simpleM",
            "simpleR",
            "martialM",
            "martialR",
            "improv"
          ]
        },
        {
          "name": "damageMobFlclNe2",
          "damage": "damageMobFlclNe2",
          "pays": "bardic-inspiration",
          "weaponDamage": true,
          "oncePerTurn": "blade-flourish",
          "weapons": [
            "simpleM",
            "simpleR",
            "martialM",
            "martialR",
            "improv"
          ]
        }
      ]
    },
    "uncovered": [
      {
        "origin": "plutonium",
        "because": "engineered against the DDB Importer item only (Ruling R52)"
      }
    ]
  },

  {
    "identifier": "shadow-lore",
    "name": "Shadow Lore",
    "page": 16,
    "kind": "feature",
    "status": "validated",
    "handledIn": "table",
    "origin": "Whispers 14",
    "adds": "A failed save leaves the target charmed by the bard.",
    "entry": {
      "triggers": [
        {
          "on": "failedSave",
          "do": [
            {
              "type": "status",
              "status": "charmed"
            }
          ]
        }
      ]
    },
    "uncovered": [
      {
        "origin": "plutonium",
        "because": "its only activity is a utility one with no save, so no failed save to hang the charm on"
      }
    ],
    "partial": {
      "no-key": 2,
      "out-of-combat": 1
    }
  },

  {
    "identifier": "saint-of-forge-and-fire",
    "name": "Saint of Forge and Fire",
    "page": 18,
    "kind": "feature",
    "status": "played",
    "handledIn": "table",
    "origin": "Forge 17",
    "adds": "The engine switches the item's physical resistance effect on only while the cleric wears heavy armor, and off otherwise; fire immunity stays the item's own.",
    "entry": {
      "effectWhile": {
        "6MaZyWrmuEMWaFq0": {
          "if": {
            "armor": [
              "heavy"
            ]
          }
        }
      }
    },
    "uncovered": [
      {
        "origin": "plutonium",
        "because": "engineered against the DDB Importer item only (Ruling R52)"
      }
    ]
  },

  {
    "identifier": "soul-of-the-forge",
    "name": "Soul of the Forge",
    "page": 18,
    "kind": "feature",
    "status": "played",
    "handledIn": "table",
    "origin": "Forge 6",
    "adds": "Fire resistance is kept on the bearer at all times, while the item's +1 AC effect is switched on only when the worn body armor is heavy.",
    "entry": {
      "grantsResistances": [
        "fire"
      ],
      "effectWhile": {
        "xkarP1mVJhCfc30t": {
          "if": {
            "armor": [
              "heavy"
            ]
          },
          "changes": [
            {
              "key": "system.attributes.ac.bonus",
              "type": "add",
              "value": "1"
            }
          ]
        }
      }
    },
    "uncovered": [
      {
        "origin": "plutonium",
        "because": "engineered against the DDB Importer item only (Ruling R52)"
      }
    ]
  },

  {
    "identifier": "hidden-paths",
    "name": "Hidden Paths",
    "page": 22,
    "kind": "feature",
    "status": "validated",
    "handledIn": "table",
    "origin": "Dreams 10",
    "adds": "Teleports the druid up to 60 feet to a space it can see.",
    "entry": {
      "teleport": {
        "distance": 60,
        "units": "ft",
        "activity": "dnd5eactivity000"
      }
    },
    "uncovered": [
      {
        "origin": "ddb-importer",
        "because": "matched after the rule was written: the rule was not read against this origin"
      }
    ],
    "partial": {
      "no-key": 1,
      "use-limit": 1
    }
  },

  {
    "identifier": "ever-ready-shot",
    "name": "Ever-Ready Shot",
    "page": 28,
    "kind": "feature",
    "status": "played",
    "handledIn": "table",
    "origin": "Arcane Archer 15",
    "adds": "The item's Regain 1 Use activity is stopped by the engine's warning while the Arcane Shot pool still holds a use.",
    "entry": {
      "usageLimits": {
        "utilityEvShclass": {
          "whenEmpty": "arcane-shot"
        }
      }
    },
    "uncovered": [
      {
        "origin": "plutonium",
        "because": "engineered against the DDB Importer item only (Ruling R52)"
      }
    ]
  },

  {
    "identifier": "arcane-shot",
    "name": "Arcane Shot",
    "page": 28,
    "kind": "feature",
    "status": "played",
    "handledIn": "table",
    "origin": "Arcane Archer 3",
    "adds": "In combat the item's Arcane Shot activity is allowed once on each of the archer's turns; a second use that turn is stopped by the engine's warning.",
    "entry": {
      "usageLimits": {
        "utilityArShclNe0": {
          "oncePerTurn": true
        }
      }
    },
    "uncovered": [
      {
        "origin": "plutonium",
        "because": "engineered against the DDB Importer item only (Ruling R52)"
      }
    ]
  },

  {
    "identifier": "magic-arrow",
    "name": "Magic Arrow",
    "page": 28,
    "kind": "feature",
    "status": "played",
    "handledIn": "table",
    "origin": "Arcane Archer 7",
    "adds": "The archer picks one of their own weapons for the item's magical enchantment, the use costs no action, and the enchantment is removed right after the next attack with that weapon, hit or miss.",
    "entry": {
      "enchantTarget": "ownWeapon",
      "oneAttack": true,
      "usageLimits": {
        "enchantMaArclass": {
          "cost": "free"
        }
      }
    },
    "uncovered": [
      {
        "origin": "plutonium",
        "because": "engineered against the DDB Importer item only (Ruling R52)"
      }
    ]
  },

  {
    "identifier": "hold-the-line",
    "name": "Hold the Line",
    "page": 30,
    "kind": "feature",
    "status": "played",
    "handledIn": "table",
    "origin": "Cavalier 10",
    "adds": "When the cavalier's reaction attack hits a creature, the item's Held effect (speed multiplied by zero, ending with that creature's turn) is placed on it.",
    "entry": {
      "haltOnReaction": {
        "effect": "wOpw7Ou9kmdK2sTn"
      }
    },
    "uncovered": [
      {
        "origin": "plutonium",
        "because": "engineered against the DDB Importer item only (Ruling R52)"
      }
    ]
  },

  {
    "identifier": "ferocious-charger",
    "name": "Ferocious Charger",
    "page": 30,
    "kind": "feature",
    "status": "played",
    "handledIn": "table",
    "origin": "Cavalier 15",
    "adds": "On an attack hit the engine offers the feature once per turn; taken, the target rolls the item's Strength save and is knocked Prone when it fails.",
    "entry": {
      "hitRider": {
        "save": "saveFeroChaclass",
        "oncePerTurn": true
      },
      "triggers": [
        {
          "on": "failedSave",
          "do": [
            {
              "type": "status",
              "status": "prone"
            }
          ]
        }
      ]
    },
    "uncovered": [
      {
        "origin": "plutonium",
        "because": "engineered against the DDB Importer item only (Ruling R52)"
      }
    ]
  },

  {
    "identifier": "unwavering-mark",
    "name": "Unwavering Mark",
    "page": 30,
    "kind": "feature",
    "status": "played",
    "handledIn": "table",
    "origin": "Cavalier 3",
    "adds": "The mark the feature places on a creature is removed as soon as the fighter who placed it becomes Incapacitated, unconscious or dead.",
    "entry": {
      "endsWhen": {
        "incapacitated": "caster"
      }
    },
    "uncovered": [
      {
        "origin": "plutonium",
        "because": "engineered against the DDB Importer item only (Ruling R52)"
      }
    ]
  },

  {
    "identifier": "warding-maneuver",
    "name": "Warding Maneuver",
    "page": 30,
    "kind": "feature",
    "status": "played",
    "handledIn": "table",
    "origin": "Cavalier 7",
    "adds": "Reaction window when the bearer, or a seen creature beside it, is hit: one use spent, a d8 added to the AC against that blow, and half damage if it still lands.",
    "entry": {
      "triggers": [
        {
          "on": "isHit",
          "do": [
            {
              "type": "use",
              "activity": "utilityWaMaclass",
              "target": "self"
            },
            {
              "type": "penalty",
              "formula": "1d8"
            },
            {
              "type": "halve"
            }
          ]
        },
        {
          "on": "allyIsHit",
          "if": {
            "target.nearSelf": {
              "distance": 5,
              "units": "ft"
            },
            "target.isSelf": false,
            "self.seesTarget": true,
            "any": [
              {
                "self.hasShield": true
              },
              {
                "self.wieldsWeapon": true
              }
            ]
          },
          "do": [
            {
              "type": "use",
              "activity": "utilityWaMaclass",
              "target": "target"
            },
            {
              "type": "penalty",
              "formula": "1d8"
            },
            {
              "type": "halve"
            }
          ]
        }
      ]
    },
    "uncovered": [
      {
        "origin": "plutonium",
        "because": "engineered against the DDB Importer item only (Ruling R52)"
      }
    ]
  },

  {
    "identifier": "tireless-spirit",
    "name": "Tireless Spirit",
    "page": 31,
    "kind": "feature",
    "status": "played",
    "handledIn": "table",
    "origin": "Samurai 10",
    "adds": "At the bearer's first Initiative of a combat, Fighting Spirit with no use left gets one use back.",
    "entry": {
      "regainOnInitiative": {
        "item": "fighting-spirit",
        "upTo": 1
      }
    },
    "uncovered": [
      {
        "origin": "plutonium",
        "because": "engineered against the DDB Importer item only (Ruling R52)"
      }
    ]
  },

  {
    "identifier": "drunken-technique",
    "name": "Drunken Technique",
    "page": 33,
    "kind": "feature",
    "status": "validated",
    "handledIn": "table",
    "origin": "Drunken Master 3",
    "adds": "While the technique's effect is on the monk this turn, its movement provokes no opportunity attacks.",
    "entry": {
      "noOpportunity": "whileEffect",
      "effectEnds": {
        "bzxRSCeOgFs1bRZZ": "currentTurnEnd"
      }
    },
    "uncovered": [
      {
        "origin": "plutonium",
        "because": "the Plutonium item has no activity and no effect to carry the disengage"
      }
    ],
    "partial": {
      "table-ruling": 1
    }
  },

  {
    "identifier": "sharpen-the-blade",
    "name": "Sharpen the Blade",
    "page": 34,
    "kind": "feature",
    "status": "played",
    "handledIn": "table",
    "origin": "Kensei 11",
    "adds": "A new use of the feature ends the weapon enchantment its earlier use laid, so only one weapon holds the bonus at a time.",
    "entry": {
      "endsWhen": {
        "reused": true
      }
    },
    "uncovered": [
      {
        "origin": "plutonium",
        "because": "engineered against the DDB Importer item only (Ruling R52)"
      }
    ]
  },

  {
    "identifier": "one-with-the-blade",
    "name": "One with the Blade",
    "page": 34,
    "kind": "feature",
    "status": "played",
    "handledIn": "table",
    "origin": "Kensei 6",
    "adds": "A simple or martial weapon hit offers Deft Strike once per turn: one Ki use spent, the Martial Arts die for the monk's level added in the weapon's damage type.",
    "entry": {
      "hitRider": {
        "pays": "ki",
        "formula": "1d(4 + 2 * min(1, floor(@classes.monk.levels / 5)) + 2 * min(1, floor(@classes.monk.levels / 11)) + 2 * min(1, floor(@classes.monk.levels / 17)))",
        "weaponDamage": true,
        "oncePerTurn": true,
        "weapons": [
          "simpleM",
          "simpleR",
          "martialM",
          "martialR"
        ]
      }
    },
    "uncovered": [
      {
        "origin": "plutonium",
        "because": "engineered against the DDB Importer item only (Ruling R52)"
      }
    ]
  },

  {
    "identifier": "scornful-rebuke",
    "name": "Scornful Rebuke",
    "page": 37,
    "kind": "feature",
    "status": "validated",
    "handledIn": "table",
    "origin": "Conquest 15",
    "adds": "Any creature that hits the paladin with an attack takes the feature's psychic damage.",
    "entry": {
      "triggers": [
        {
          "on": "isHit",
          "do": [
            {
              "type": "damage",
              "to": "source",
              "activity": "damageScoReclass"
            }
          ]
        }
      ]
    },
    "uncovered": [
      {
        "origin": "plutonium",
        "because": "the Plutonium item has no activity that deals the damage"
      }
    ],
    "partial": {
      "no-key": 1
    }
  },

  {
    "identifier": "protective-spirit",
    "name": "Protective Spirit",
    "page": 38,
    "kind": "feature",
    "status": "played",
    "handledIn": "table",
    "origin": "Redemption 15",
    "adds": "At the close of each of its own combat turns, a bloodied paladin not incapacitated has the item's heal rolled on itself automatically.",
    "entry": {
      "triggers": [
        {
          "on": "endOfTurn",
          "if": {
            "all": [
              {
                "target.bloodied": true
              },
              {
                "not": {
                  "target.hasStatus": [
                    "incapacitated",
                    "paralyzed",
                    "petrified",
                    "stunned",
                    "unconscious"
                  ]
                }
              }
            ]
          },
          "do": [
            {
              "type": "damage",
              "to": "self",
              "activity": "healProtSpiclass"
            }
          ]
        }
      ]
    },
    "uncovered": [
      {
        "origin": "plutonium",
        "because": "engineered against the DDB Importer item only (Ruling R52)"
      }
    ]
  },

  {
    "identifier": "aura-of-the-guardian",
    "name": "Aura of the Guardian",
    "page": 38,
    "kind": "feature",
    "status": "played",
    "handledIn": "table",
    "origin": "Redemption 7",
    "adds": "Reaction window when a non-hostile creature within 10 ft is about to take damage: the paladin takes that damage in its place.",
    "entry": {
      "triggers": [
        {
          "on": "allyIsDamaged",
          "if": {
            "target.nearSelf": {
              "distance": 10,
              "units": "ft"
            }
          },
          "do": [
            {
              "type": "use",
              "activity": "utilityAOTGclass"
            },
            {
              "type": "interpose"
            }
          ]
        }
      ]
    },
    "uncovered": [
      {
        "origin": "plutonium",
        "because": "engineered against the DDB Importer item only (Ruling R52)"
      }
    ]
  },

  {
    "identifier": "distant-strike",
    "name": "Distant Strike",
    "page": 42,
    "kind": "feature",
    "status": "played",
    "handledIn": "table",
    "origin": "Horizon Walker 11",
    "adds": "Using the feature's activity opens a self-teleport of up to 10 feet to a free space in sight.",
    "entry": {
      "teleport": {
        "distance": 10,
        "units": "ft",
        "activity": "utilityDiStclNe0"
      }
    },
    "uncovered": [
      {
        "origin": "plutonium",
        "because": "engineered against the DDB Importer item only (Ruling R52)"
      }
    ]
  },

  {
    "identifier": "spectral-defense",
    "name": "Spectral Defense",
    "page": 42,
    "kind": "feature",
    "status": "played",
    "handledIn": "table",
    "origin": "Horizon Walker 15",
    "adds": "When an attack hits the ranger, its reaction is offered; taken, the damage of that one attack is halved.",
    "entry": {
      "triggers": [
        {
          "on": "isHit",
          "do": [
            {
              "type": "use",
              "activity": "utilitySpDeclNe0"
            },
            {
              "type": "halve"
            }
          ]
        }
      ]
    },
    "uncovered": [
      {
        "origin": "plutonium",
        "because": "engineered against the DDB Importer item only (Ruling R52)"
      }
    ]
  },

  {
    "identifier": "planar-warrior",
    "name": "Planar Warrior",
    "page": 42,
    "kind": "feature",
    "status": "played",
    "handledIn": "table",
    "origin": "Horizon Walker 3",
    "adds": "The first weapon hit each turn on a creature carrying this ranger's mark gains 1d8 force (2d8 from ranger level 11); the mark ends with the turn it was placed in.",
    "entry": {
      "triggers": [
        {
          "on": "preDamageRoll",
          "oncePerTurn": true,
          "if": {
            "activity.isWeapon": true,
            "target.hasEffectFrom": "planar-warrior"
          },
          "do": [
            {
              "type": "damage",
              "formula": "(1 + min(1, floor(@classes.ranger.levels / 11)))d8",
              "damageType": "force"
            }
          ]
        }
      ],
      "effectEnds": {
        "Hx2y6j1XwpTLtWl7": "currentTurnEnd"
      }
    },
    "uncovered": [
      {
        "origin": "plutonium",
        "because": "engineered against the DDB Importer item only (Ruling R52)"
      }
    ]
  },

  {
    "identifier": "magic-users-nemesis",
    "name": "Magic-User's Nemesis",
    "page": 43,
    "kind": "feature",
    "status": "played",
    "handledIn": "table",
    "origin": "Monster Slayer 11",
    "adds": "A hostile spell cast in sight within 60 ft opens a reaction window; the bearer's Wisdom save activity targets the caster and a failed save stops the spell.",
    "entry": {
      "ranges": {
        "saveMagiNemclNe0": {
          "value": 60,
          "units": "ft"
        }
      },
      "triggers": [
        {
          "on": "castsSpell",
          "if": {
            "target.seesSource": true
          },
          "do": [
            {
              "type": "use",
              "activity": "saveMagiNemclNe0",
              "target": "source"
            }
          ]
        }
      ]
    },
    "uncovered": [
      {
        "origin": "plutonium",
        "because": "engineered against the DDB Importer item only (Ruling R52)"
      }
    ]
  },

  {
    "identifier": "skirmisher",
    "name": "Skirmisher",
    "page": 47,
    "kind": "feature",
    "status": "played",
    "handledIn": "table",
    "origin": "Scout 3",
    "adds": "The scout is offered the reaction of this item as soon as a hostile creature adjacent to it finishes its turn.",
    "entry": {
      "triggers": [
        {
          "on": "enemyTurnEnd",
          "if": {
            "source.nearSelf": {
              "distance": 5,
              "units": "ft"
            }
          },
          "do": [
            {
              "type": "use",
              "activity": "utilitySkirclNe0"
            }
          ]
        }
      ]
    },
    "uncovered": [
      {
        "origin": "plutonium",
        "because": "engineered against the DDB Importer item only (Ruling R52)"
      }
    ]
  },

  {
    "identifier": "superior-mobility",
    "name": "Superior Mobility",
    "page": 47,
    "kind": "feature",
    "status": "played",
    "handledIn": "table",
    "origin": "Scout 9",
    "adds": "The item's effect gives +10 ft through the movement bonus, which dnd5e adds only to speeds above zero, so a scout without a climb or swim speed gains none.",
    "entry": {
      "effectWhile": {
        "DkiBL2gOIwzRrTb8": {
          "changes": [
            {
              "key": "system.attributes.movement.bonus",
              "type": "add",
              "value": "10"
            }
          ]
        }
      }
    },
    "uncovered": [
      {
        "origin": "plutonium",
        "because": "engineered against the DDB Importer item only (Ruling R52)"
      }
    ]
  },

  {
    "identifier": "tempestuous-magic",
    "name": "Tempestuous Magic",
    "page": 51,
    "kind": "feature",
    "status": "validated",
    "handledIn": "table",
    "origin": "Storm 1",
    "adds": "The brief flight after using it draws no opportunity attacks.",
    "entry": {
      "noOpportunity": "afterUse"
    },
    "partial": {
      "no-key": 1,
      "table-ruling": 1
    }
  },

  {
    "identifier": "hexblades-curse",
    "name": "Hexblade's Curse",
    "page": 55,
    "kind": "feature",
    "status": "played",
    "handledIn": "table",
    "origin": "Hexblade 1",
    "adds": "Proficiency bonus added to damage rolls against the creature this warlock cursed; the item's heal offered free when that creature drops to 0; the curse ends if the warlock is Incapacitated.",
    "entry": {
      "triggers": [
        {
          "on": "preDamageRoll",
          "if": {
            "activity.type": [
              "attack",
              "save",
              "damage"
            ],
            "target.hasEffectFrom": "hexblades-curse"
          },
          "do": [
            {
              "type": "damage",
              "formula": "@prof",
              "damageType": "weapon"
            }
          ]
        },
        {
          "on": "seesDrop",
          "free": true,
          "if": {
            "source.hasEffectFromTarget": "hexblades-curse"
          },
          "do": [
            {
              "type": "use",
              "activity": "addCursTargDies1",
              "target": "self",
              "free": true
            }
          ]
        }
      ],
      "endsWhen": {
        "incapacitated": "caster"
      }
    },
    "uncovered": [
      {
        "origin": "plutonium",
        "because": "engineered against the DDB Importer item only (Ruling R52)"
      }
    ]
  },

  {
    "identifier": "accursed-specter",
    "name": "Accursed Specter",
    "page": 55,
    "kind": "feature",
    "status": "played",
    "handledIn": "table",
    "origin": "Hexblade 6",
    "adds": "The bound specter joins a running fight with an initiative roll of its own, and leaves the scene when its warlock finishes a long rest.",
    "entry": {
      "summon": {
        "initiative": "own",
        "endsOnLongRest": true
      }
    },
    "uncovered": [
      {
        "origin": "plutonium",
        "because": "engineered against the DDB Importer item only (Ruling R52)"
      }
    ]
  },

  {
    "identifier": "durable-magic",
    "name": "Durable Magic",
    "page": 59,
    "kind": "feature",
    "status": "played",
    "handledIn": "table",
    "origin": "War 10",
    "adds": "The item's own +2 AC and saving throw effect is switched on while the wizard holds concentration on a spell of any school, and off otherwise.",
    "entry": {
      "effectWhile": {
        "kbv8F9HvRAPIKoKK": {
          "if": {
            "concentratingOn": [
              "abj",
              "con",
              "div",
              "enc",
              "evo",
              "ill",
              "nec",
              "trs"
            ]
          }
        }
      }
    },
    "uncovered": [
      {
        "origin": "plutonium",
        "because": "engineered against the DDB Importer item only (Ruling R52)"
      }
    ]
  },

  {
    "identifier": "arcane-deflection",
    "name": "Arcane Deflection",
    "page": 59,
    "kind": "feature",
    "status": "validated",
    "handledIn": "table",
    "origin": "War 2",
    "adds": "When hit, the wizard may react to raise its AC by 2 against that attack.",
    "entry": {
      "triggers": [
        {
          "on": "isHit",
          "do": [
            {
              "type": "use"
            },
            {
              "type": "penalty",
              "formula": "2"
            }
          ]
        }
      ]
    },
    "uncovered": [
      {
        "origin": "ddb-importer",
        "because": "matched after the rule was written: the rule was not read against this origin"
      }
    ],
    "partial": {
      "no-key": 2
    }
  },

  {
    "identifier": "power-surge",
    "name": "Power Surge",
    "page": 59,
    "kind": "feature",
    "status": "played",
    "handledIn": "table",
    "origin": "War 6",
    "adds": "Before the damage of a wizard spell, once per turn, the wizard may spend one stored surge to add force damage of half its wizard level.",
    "entry": {
      "triggers": [
        {
          "on": "preDamageRoll",
          "oncePerTurn": true,
          "ask": {
            "uses": "addBonusDamage1I"
          },
          "if": {
            "activity.classSpell": "wizard"
          },
          "do": [
            {
              "type": "damage",
              "formula": "floor(@classes.wizard.levels / 2)",
              "damageType": "force"
            }
          ]
        }
      ]
    },
    "uncovered": [
      {
        "origin": "plutonium",
        "because": "engineered against the DDB Importer item only (Ruling R52)"
      }
    ]
  },

  {
    "identifier": "relentless-hex",
    "name": "Relentless Hex",
    "page": 57,
    "kind": "option",
    "status": "validated",
    "handledIn": "table",
    "adds": "The bonus action teleports the warlock up to 30 feet to a free space it can see.",
    "entry": {
      "teleport": {
        "distance": 30,
        "units": "ft",
        "activity": "dnd5eactivity005"
      }
    },
    "partial": {
      "table-ruling": 1,
      "target-state": 1
    }
  },

  {
    "identifier": "abi-dalzims-horrid-wilting",
    "name": "Abi-Dalzim's Horrid Wilting",
    "page": 150,
    "kind": "spell",
    "status": "played",
    "handledIn": "table",
    "adds": "Leaves construct and undead creatures in the cube untouched (no save, no damage); creatures of the plant type roll the save at Disadvantage.",
    "entry": {
      "targets": {
        "unaffectedIf": {
          "target.creatureType": [
            "construct",
            "undead"
          ]
        }
      },
      "saveDisadvantageFor": [
        "plant"
      ]
    },
    "uncovered": [
      {
        "origin": "plutonium",
        "because": "engineered against the DDB Importer item only (Ruling R52)"
      }
    ]
  },

  {
    "identifier": "bones-of-the-earth",
    "name": "Bones of the Earth",
    "page": 150,
    "kind": "spell",
    "status": "played",
    "handledIn": "table",
    "adds": "A creature that succeeds on the Dexterity save against a pillar is not lifted and takes no damage at all, where the imported item would still halve the crushing damage.",
    "entry": {
      "saveDamage": {
        "saveBonOfTheEarI": "none"
      }
    },
    "uncovered": [
      {
        "origin": "plutonium",
        "because": "engineered against the DDB Importer item only (Ruling R52)"
      }
    ]
  },

  {
    "identifier": "chaos-bolt",
    "name": "Chaos Bolt",
    "page": 151,
    "kind": "spell",
    "status": "played",
    "handledIn": "table",
    "adds": "On a hit with equal d8 faces, a free extra bolt can be aimed at a new creature within 30 ft of the struck one, with fresh attack and damage, never at one already struck this cast.",
    "entry": {
      "leap": {
        "radius": 30,
        "units": "ft",
        "max": "99"
      }
    },
    "uncovered": [
      {
        "origin": "plutonium",
        "because": "engineered against the DDB Importer item only (Ruling R52)"
      }
    ]
  },

  {
    "identifier": "create-bonfire",
    "name": "Create Bonfire",
    "page": 152,
    "kind": "spell",
    "status": "played",
    "handledIn": "table",
    "adds": "The cast lays a one-square fire zone; a creature stepping in or finishing its turn inside rolls the item's Ongoing Save activity.",
    "entry": {
      "selfZone": {
        "ddbBonfirSpellSa": {
          "type": "cube",
          "size": 5,
          "units": "ft"
        }
      },
      "triggers": [
        {
          "on": [
            "enter",
            "turnEnd"
          ],
          "do": [
            {
              "type": "replay",
              "activity": "ddbBonfirZoneSa1"
            }
          ]
        }
      ]
    },
    "uncovered": [
      {
        "origin": "plutonium",
        "because": "engineered against the DDB Importer item only (Ruling R52)"
      }
    ]
  },

  {
    "identifier": "dawn",
    "name": "Dawn",
    "page": 153,
    "kind": "spell",
    "status": "played",
    "handledIn": "table",
    "adds": "The cast lays a 30 ft circle whose occupants save at once; ending a turn inside replays the ongoing save; the zone shines bright light.",
    "entry": {
      "selfZone": {
        "saveDawnIIIIIIII": {
          "type": "circle",
          "size": 30,
          "units": "ft"
        }
      },
      "triggers": [
        {
          "on": "turnEnd",
          "do": [
            {
              "type": "replay",
              "activity": "ddbDawnSpZoneSa1"
            }
          ]
        }
      ],
      "light": {
        "on": "area",
        "bright": 30,
        "units": "ft",
        "color": "#fff1c4"
      }
    },
    "uncovered": [
      {
        "origin": "plutonium",
        "because": "engineered against the DDB Importer item only (Ruling R52)"
      }
    ]
  },

  {
    "identifier": "druid-grove",
    "name": "Druid Grove",
    "page": 154,
    "kind": "spell",
    "status": "played",
    "handledIn": "table",
    "adds": "Casting lays a 30 ft fog zone where the caster points: sight through it is cut and moving inside costs triple.",
    "entry": {
      "selfZone": {
        "utilityDruidGrov": {
          "type": "cube",
          "size": 30,
          "units": "ft"
        }
      },
      "obscures": true,
      "difficultTerrain": {
        "cost": 3
      }
    },
    "uncovered": [
      {
        "origin": "plutonium",
        "because": "engineered against the DDB Importer item only (Ruling R52)"
      }
    ]
  },

  {
    "identifier": "dust-devil",
    "name": "Dust Devil",
    "page": 154,
    "kind": "spell",
    "status": "played",
    "handledIn": "table",
    "adds": "The 15-foot square laid by the cast lasts; a creature finishing its turn in it rolls the item's Ongoing Save activity (Strength, bludgeoning, half on success).",
    "entry": {
      "triggers": [
        {
          "on": "turnEnd",
          "do": [
            {
              "type": "replay",
              "activity": "addOngoinSave1II"
            }
          ]
        }
      ]
    },
    "uncovered": [
      {
        "origin": "plutonium",
        "because": "engineered against the DDB Importer item only (Ruling R52)"
      }
    ]
  },

  {
    "identifier": "elemental-bane",
    "name": "Elemental Bane",
    "page": 155,
    "kind": "spell",
    "status": "played",
    "handledIn": "table",
    "adds": "The cast rolls no damage (the imported save carries five 2d6 parts it should not deal), and the GM is told what to track.",
    "entry": {
      "noDamage": [
        "saveElemenBaneII"
      ],
      "gmAlert": {
        "text": "Elemental Bane: ask which of the five types was picked. On a failed save, the first hit of that type each turn adds 2d6 more of it, and the creature's resistance to it is ignored while the spell lasts. Apply both by hand."
      }
    },
    "uncovered": [
      {
        "origin": "plutonium",
        "because": "engineered against the DDB Importer item only (Ruling R52)"
      }
    ]
  },

  {
    "identifier": "enemies-abound",
    "name": "Enemies Abound",
    "page": 155,
    "kind": "spell",
    "status": "played",
    "handledIn": "table",
    "adds": "A creature whose sheet lists immunity to the Frightened condition is spared by the spell: no saving throw is rolled for it.",
    "entry": {
      "targets": {
        "unaffectedIf": {
          "target.immuneTo": "frightened"
        }
      }
    },
    "uncovered": [
      {
        "origin": "plutonium",
        "because": "engineered against the DDB Importer item only (Ruling R52)"
      }
    ]
  },

  {
    "identifier": "flame-arrows",
    "name": "Flame Arrows",
    "page": 156,
    "kind": "spell",
    "status": "played",
    "handledIn": "table",
    "adds": "Casting marks a chosen ammo stack for one hour with twelve charges; each arrow or bolt hit then adds the item's fire die and spends a charge, and the cast itself rolls no damage.",
    "entry": {
      "coats": {
        "activity": "damageFlameArrow",
        "damage": "damageFlameArrow",
        "damageTypes": [
          "piercing"
        ],
        "seconds": 3600,
        "ammunition": 12
      },
      "noDamage": [
        "damageFlameArrow"
      ]
    },
    "uncovered": [
      {
        "origin": "plutonium",
        "because": "engineered against the DDB Importer item only (Ruling R52)"
      }
    ]
  },

  {
    "identifier": "gust",
    "name": "Gust",
    "page": 157,
    "kind": "spell",
    "status": "validated",
    "handledIn": "table",
    "adds": "A failed save pushes a Medium or smaller target 5 feet away from the caster.",
    "entry": {
      "triggers": [
        {
          "on": "failedSave",
          "if": {
            "target.sizeAtMost": "med"
          },
          "do": [
            {
              "type": "move",
              "mode": "push",
              "distance": 5,
              "units": "ft"
            }
          ]
        }
      ]
    },
    "partial": {
      "out-of-combat": 2
    }
  },

  {
    "identifier": "healing-spirit",
    "name": "Healing Spirit",
    "page": 157,
    "kind": "spell",
    "status": "played",
    "handledIn": "table",
    "adds": "A lasting one-square zone replays the heal activity on an ally entering it or starting its turn there, once per turn; undead and constructs are not healed; the zone ends after its last heal.",
    "entry": {
      "selfZone": {
        "utilityHealiSpir": {
          "type": "cube",
          "size": 5,
          "units": "ft"
        }
      },
      "zoneAffects": "ally",
      "zoneCharges": "max(2, 1 + @mod)",
      "targets": {
        "types": [
          "aberration",
          "beast",
          "celestial",
          "dragon",
          "elemental",
          "fey",
          "fiend",
          "giant",
          "humanoid",
          "monstrosity",
          "ooze",
          "plant"
        ]
      },
      "triggers": [
        {
          "on": [
            "enter",
            "turnStart"
          ],
          "do": [
            {
              "type": "replay",
              "activity": "addOngoinHeal1II"
            }
          ]
        }
      ]
    },
    "uncovered": [
      {
        "origin": "plutonium",
        "because": "engineered against the DDB Importer item only (Ruling R52)"
      }
    ]
  },

  {
    "identifier": "illusory-dragon",
    "name": "Illusory Dragon",
    "page": 157,
    "kind": "spell",
    "status": "played",
    "handledIn": "table",
    "adds": "The summoned illusion takes no turn of its own and moves only on its caster's turn, at most 60 feet per turn.",
    "entry": {
      "summon": {
        "initiative": "none",
        "pilot": {
          "cost": "free",
          "distance": 60,
          "units": "ft"
        }
      }
    },
    "uncovered": [
      {
        "origin": "plutonium",
        "because": "engineered against the DDB Importer item only (Ruling R52)"
      }
    ]
  },

  {
    "identifier": "immolation",
    "name": "Immolation",
    "page": 158,
    "kind": "spell",
    "status": "played",
    "handledIn": "table",
    "adds": "A failed save leaves a one-minute burning mark on the target that glows 30/60 ft; at each of its turn ends it saves again, 4d6 fire on a failure, the mark gone on a success.",
    "entry": {
      "triggers": [
        {
          "on": "failedSave",
          "do": [
            {
              "type": "mark",
              "mark": "immolation-burning",
              "label": "EnFeu.PrendFeu",
              "seconds": 60
            }
          ]
        },
        {
          "on": "endOfTurn",
          "via": "effect",
          "do": [
            {
              "type": "resave"
            },
            {
              "type": "damage",
              "to": "bearer",
              "formula": "4d6",
              "damageType": "fire"
            }
          ]
        }
      ],
      "light": {
        "on": "effect",
        "bright": 30,
        "dim": 60,
        "units": "ft"
      }
    },
    "uncovered": [
      {
        "origin": "plutonium",
        "because": "engineered against the DDB Importer item only (Ruling R52)"
      }
    ]
  },

  {
    "identifier": "infernal-calling",
    "name": "Infernal Calling",
    "page": 158,
    "kind": "spell",
    "status": "played",
    "handledIn": "table",
    "adds": "The summoned fiend gets a hostile token owned by no player, rolls its own initiative, and is removed when its hit points reach 0.",
    "entry": {
      "summon": {
        "initiative": "own",
        "hostile": true,
        "vanishesAtZero": true
      }
    },
    "uncovered": [
      {
        "origin": "plutonium",
        "because": "engineered against the DDB Importer item only (Ruling R52)"
      }
    ]
  },

  {
    "identifier": "infestation",
    "name": "Infestation",
    "page": 158,
    "kind": "spell",
    "status": "played",
    "handledIn": "table",
    "adds": "On a failed save the engine rolls a visible 1d4 over the four cardinal directions and shifts the target one square that way, with no opportunity attack, unless blocked or too slow.",
    "entry": {
      "triggers": [
        {
          "on": "failedSave",
          "do": [
            {
              "type": "move",
              "mode": "random",
              "directions": [
                "n",
                "s",
                "e",
                "w"
              ],
              "distance": 5,
              "units": "ft",
              "ifBlocked": "stay",
              "minSpeed": 5
            }
          ]
        }
      ]
    },
    "uncovered": [
      {
        "origin": "plutonium",
        "because": "engineered against the DDB Importer item only (Ruling R52)"
      }
    ]
  },

  {
    "identifier": "investiture-of-flame",
    "name": "Investiture of Flame",
    "page": 159,
    "kind": "spell",
    "status": "played",
    "handledIn": "table",
    "adds": "The 5-foot ring laid by the cast stays and burns a creature with the aura damage activity when it comes in or ends its turn there, and the caster glows 30/60 feet.",
    "entry": {
      "triggers": [
        {
          "on": [
            "enter",
            "turnEnd"
          ],
          "do": [
            {
              "type": "replay",
              "activity": "addAuraDamage1II"
            }
          ]
        }
      ],
      "quietPose": true,
      "light": {
        "on": "caster",
        "activity": "utilityInvOfFlaI",
        "bright": 30,
        "dim": 60,
        "units": "ft"
      }
    },
    "uncovered": [
      {
        "origin": "plutonium",
        "because": "engineered against the DDB Importer item only (Ruling R52)"
      }
    ]
  },

  {
    "identifier": "investiture-of-ice",
    "name": "Investiture of Ice",
    "page": 159,
    "kind": "spell",
    "status": "played",
    "handledIn": "table",
    "adds": "The speed reduction left by a failed save against the cold cone is removed when the caster's following turn begins.",
    "entry": {
      "effectEnds": {
        "WKqg3E2XlS5cOF63": "casterTurnStart"
      }
    },
    "uncovered": [
      {
        "origin": "plutonium",
        "because": "engineered against the DDB Importer item only (Ruling R52)"
      }
    ]
  },

  {
    "identifier": "investiture-of-stone",
    "name": "Investiture of Stone",
    "page": 159,
    "kind": "spell",
    "status": "validated",
    "handledIn": "table",
    "adds": "A failed save against the tremor knocks the creature prone.",
    "entry": {
      "triggers": [
        {
          "on": "failedSave",
          "do": [
            {
              "type": "status",
              "status": "prone"
            }
          ]
        }
      ]
    },
    "uncovered": [
      {
        "origin": "ddb-importer",
        "because": "its save already applies a prone effect"
      }
    ],
    "partial": {
      "no-key": 2
    }
  },

  {
    "identifier": "investiture-of-wind",
    "name": "Investiture of Wind",
    "page": 160,
    "kind": "spell",
    "status": "played",
    "handledIn": "table",
    "adds": "While the caster keeps concentration on this spell, weapon attacks rolled at range against the caster have Disadvantage.",
    "entry": {
      "triggers": [
        {
          "on": "preAttackRoll",
          "defends": true,
          "if": {
            "target.hasEffect": "investiture-of-wind",
            "activity.isWeapon": true,
            "activity.isMelee": false
          },
          "do": [
            {
              "type": "disadvantage"
            }
          ]
        }
      ]
    },
    "uncovered": [
      {
        "origin": "plutonium",
        "because": "engineered against the DDB Importer item only (Ruling R52)"
      }
    ]
  },

  {
    "identifier": "life-transference",
    "name": "Life Transference",
    "page": 160,
    "kind": "spell",
    "status": "played",
    "handledIn": "table",
    "adds": "Casting rolls the caster's own necrotic toll and applies it to the caster, ignoring resistance and immunity.",
    "entry": {
      "hpCost": {
        "formula": "4d8",
        "damageType": "necrotic",
        "irreducible": true,
        "activities": [
          "utilityLifeTrans"
        ]
      }
    },
    "uncovered": [
      {
        "origin": "plutonium",
        "because": "engineered against the DDB Importer item only (Ruling R52)"
      }
    ]
  },

  {
    "identifier": "maddening-darkness",
    "name": "Maddening Darkness",
    "page": 160,
    "kind": "spell",
    "status": "played",
    "handledIn": "table",
    "adds": "The placed sphere fills with magical darkness that darkvision cannot pierce, and any creature beginning its turn inside rolls the item's Ongoing Save activity.",
    "entry": {
      "triggers": [
        {
          "on": "turnStart",
          "do": [
            {
              "type": "replay",
              "activity": "addOngoinSave1II"
            }
          ]
        }
      ],
      "light": {
        "on": "area",
        "darkness": true
      }
    },
    "uncovered": [
      {
        "origin": "plutonium",
        "because": "engineered against the DDB Importer item only (Ruling R52)"
      }
    ]
  },

  {
    "identifier": "maelstrom",
    "name": "Maelstrom",
    "page": 160,
    "kind": "spell",
    "status": "played",
    "handledIn": "table",
    "adds": "The whirlpool zone lasts and replays the Strength save on each creature beginning its turn inside; a success takes no harm, and the zone slows movement.",
    "entry": {
      "triggers": [
        {
          "on": "turnStart",
          "do": [
            {
              "type": "replay",
              "activity": "addOngoinSave1II"
            }
          ]
        }
      ],
      "quietPose": true,
      "saveDamage": {
        "addOngoinSave1II": "none"
      },
      "difficultTerrain": {}
    },
    "uncovered": [
      {
        "origin": "plutonium",
        "because": "engineered against the DDB Importer item only (Ruling R52)"
      }
    ]
  },

  {
    "identifier": "magic-stone",
    "name": "Magic Stone",
    "page": 160,
    "kind": "spell",
    "status": "played",
    "handledIn": "table",
    "adds": "The pebble attack gets its 60-foot throwing range, so a foe farther away raises the engine's out-of-range warning.",
    "entry": {
      "ranges": {
        "attackMagicStone": {
          "value": 60,
          "units": "ft"
        }
      }
    },
    "uncovered": [
      {
        "origin": "plutonium",
        "because": "engineered against the DDB Importer item only (Ruling R52)"
      }
    ]
  },

  {
    "identifier": "mass-polymorph",
    "name": "Mass Polymorph",
    "page": 160,
    "kind": "spell",
    "status": "played",
    "handledIn": "table",
    "adds": "The caster says which non-hostile targets are willing, and those fail without a roll; when every chosen creature passes its Wisdom save, concentration on the spell drops.",
    "entry": {
      "endsWhen": {
        "unaffected": "failedSave"
      },
      "willingFails": true
    },
    "uncovered": [
      {
        "origin": "plutonium",
        "because": "engineered against the DDB Importer item only (Ruling R52)"
      }
    ]
  },

  {
    "identifier": "maximilians-earthen-grasp",
    "name": "Maximilian's Earthen Grasp",
    "page": 161,
    "kind": "spell",
    "status": "played",
    "handledIn": "table",
    "adds": "While the caster still concentrates on it, using the spell again is the hand's squeeze: no new slot, no new concentration, and a saved squeeze does not end the spell.",
    "entry": {
      "recast": true
    },
    "uncovered": [
      {
        "origin": "plutonium",
        "because": "engineered against the DDB Importer item only (Ruling R52)"
      }
    ]
  },

  {
    "identifier": "melfs-minute-meteors",
    "name": "Melf's Minute Meteors",
    "page": 161,
    "kind": "spell",
    "status": "played",
    "handledIn": "table",
    "adds": "While concentration on the spell lasts, using its save activity again is a recast: no slot, the same concentration kept, paid with the bonus action.",
    "entry": {
      "recast": true,
      "recastCost": "bonus"
    },
    "uncovered": [
      {
        "origin": "plutonium",
        "because": "engineered against the DDB Importer item only (Ruling R52)"
      }
    ]
  },

  {
    "identifier": "mental-prison",
    "name": "Mental Prison",
    "page": 161,
    "kind": "spell",
    "status": "played",
    "handledIn": "table",
    "adds": "The cast deals 5d10 psychic in full whatever the save, restrains the target when it fails, and drops the caster's concentration when it succeeds.",
    "entry": {
      "noDamage": [
        "saveMentalPrison"
      ],
      "triggers": [
        {
          "on": [
            "failedSave",
            "savedSave"
          ],
          "do": [
            {
              "type": "damage",
              "formula": "5d10",
              "damageType": "psychic"
            }
          ]
        },
        {
          "on": "failedSave",
          "do": [
            {
              "type": "status",
              "status": "restrained"
            }
          ]
        }
      ],
      "endsWhen": {
        "unaffected": "failedSave"
      }
    },
    "uncovered": [
      {
        "origin": "plutonium",
        "because": "engineered against the DDB Importer item only (Ruling R52)"
      }
    ]
  },

  {
    "identifier": "shadow-of-moil",
    "name": "Shadow of Moil",
    "page": 164,
    "kind": "spell",
    "status": "played",
    "handledIn": "table",
    "adds": "Casting marks the caster with a concentration-bound trace; any attacker that lands a hit from 10 feet or closer then takes the item's necrotic roll.",
    "entry": {
      "trace": {
        "activity": "damageShadOfMoiI",
        "show": true
      },
      "noDamage": [
        "damageShadOfMoiI"
      ],
      "triggers": [
        {
          "on": "isHit",
          "via": "effect",
          "if": {
            "target.within": {
              "distance": 10,
              "units": "ft"
            }
          },
          "do": [
            {
              "type": "damage",
              "to": "source",
              "activity": "damageShadOfMoiI"
            }
          ]
        }
      ]
    },
    "uncovered": [
      {
        "origin": "plutonium",
        "because": "engineered against the DDB Importer item only (Ruling R52)"
      }
    ]
  },

  {
    "identifier": "sickening-radiance",
    "name": "Sickening Radiance",
    "page": 164,
    "kind": "spell",
    "status": "played",
    "handledIn": "table",
    "adds": "The cast lays a lasting sphere that reruns the ongoing Con save on entry and at turn start; a success deals nothing; a creature that fails glows 5 ft and cannot stay invisible.",
    "entry": {
      "selfZone": {
        "utilitySickeRadi": {
          "type": "sphere",
          "size": 30,
          "units": "ft"
        }
      },
      "triggers": [
        {
          "on": [
            "enter",
            "turnStart"
          ],
          "do": [
            {
              "type": "replay",
              "activity": "addOngoinSave1II"
            }
          ]
        }
      ],
      "saveDamage": {
        "addOngoinSave1II": "none"
      },
      "light": {
        "on": "effect",
        "dim": 5,
        "units": "ft"
      },
      "revealsInvisible": true
    },
    "uncovered": [
      {
        "origin": "plutonium",
        "because": "engineered against the DDB Importer item only (Ruling R52)"
      }
    ]
  },

  {
    "identifier": "soul-cage",
    "name": "Soul Cage",
    "page": 165,
    "kind": "spell",
    "status": "played",
    "handledIn": "table",
    "adds": "Borrow Experience marks the caster; the mark grants Advantage on its next attack roll, is spent by that roll, and drops when the caster's next turn begins.",
    "entry": {
      "trace": {
        "activity": "addBorrowExperi3",
        "show": true
      },
      "triggers": [
        {
          "on": "preAttackRoll",
          "via": "effect",
          "if": {
            "source.hasEffect": "soul-cage"
          },
          "do": [
            {
              "type": "advantage"
            },
            {
              "type": "consume",
              "side": "source"
            }
          ]
        },
        {
          "on": "startOfTurn",
          "via": "effect",
          "do": [
            {
              "type": "remove"
            }
          ]
        }
      ]
    },
    "uncovered": [
      {
        "origin": "plutonium",
        "because": "engineered against the DDB Importer item only (Ruling R52)"
      }
    ]
  },

  {
    "identifier": "storm-sphere",
    "name": "Storm Sphere",
    "page": 166,
    "kind": "spell",
    "status": "played",
    "handledIn": "table",
    "adds": "The cast lays a 20 ft sphere zone that is difficult terrain; a creature finishing its turn inside rolls the Ongoing Save activity; a passed save there or at the cast deals no damage.",
    "entry": {
      "selfZone": {
        "saveStormSphereI": {
          "type": "sphere",
          "size": 20,
          "units": "ft"
        }
      },
      "triggers": [
        {
          "on": "turnEnd",
          "do": [
            {
              "type": "replay",
              "activity": "ddbStormSpZoneS1"
            }
          ]
        }
      ],
      "saveDamage": {
        "saveStormSphereI": "none",
        "ddbStormSpZoneS1": "none"
      },
      "difficultTerrain": {}
    },
    "uncovered": [
      {
        "origin": "plutonium",
        "because": "engineered against the DDB Importer item only (Ruling R52)"
      }
    ]
  },

  {
    "identifier": "summon-greater-demon",
    "name": "Summon Greater Demon",
    "page": 166,
    "kind": "spell",
    "status": "played",
    "handledIn": "table",
    "adds": "The summoned demon joins the caster's running combat with an initiative roll of its own, and its token is removed once its hit points reach 0.",
    "entry": {
      "summon": {
        "initiative": "own",
        "vanishesAtZero": true
      }
    },
    "uncovered": [
      {
        "origin": "plutonium",
        "because": "engineered against the DDB Importer item only (Ruling R52)"
      }
    ]
  },

  {
    "identifier": "summon-lesser-demons",
    "name": "Summon Lesser Demons",
    "page": 167,
    "kind": "spell",
    "status": "played",
    "handledIn": "table",
    "adds": "Each demon placed by the spell gets a hostile token no player owns, joins the running combat with rolled initiative, and is removed at 0 hit points.",
    "entry": {
      "summon": {
        "initiative": "own",
        "hostile": true,
        "vanishesAtZero": true
      }
    },
    "uncovered": [
      {
        "origin": "plutonium",
        "because": "engineered against the DDB Importer item only (Ruling R52)"
      }
    ]
  },

  {
    "identifier": "temple-of-the-gods",
    "name": "Temple of the Gods",
    "page": 167,
    "kind": "spell",
    "status": "played",
    "handledIn": "table",
    "adds": "The cast lays a lasting cube that rolls nothing when placed; a celestial, elemental, fey, fiend or undead stepping in rolls the item's Charisma save, other kinds are left alone.",
    "entry": {
      "selfZone": {
        "saveTemOfTheGodI": {
          "type": "cube",
          "size": 120,
          "units": "ft"
        }
      },
      "quietPose": true,
      "targets": {
        "types": [
          "celestial",
          "elemental",
          "fey",
          "fiend",
          "undead"
        ]
      },
      "triggers": [
        {
          "on": "enter",
          "do": [
            {
              "type": "replay",
              "activity": "saveTemOfTheGodI"
            }
          ]
        }
      ]
    },
    "uncovered": [
      {
        "origin": "plutonium",
        "because": "engineered against the DDB Importer item only (Ruling R52)"
      }
    ]
  },

  {
    "identifier": "tensers-transformation",
    "name": "Tenser's Transformation",
    "page": 168,
    "kind": "spell",
    "status": "played",
    "handledIn": "table",
    "adds": "Casting leaves a concentration-bound marker on the caster; while it lasts, simple and martial weapon attacks roll with advantage and weapon hits add 2d12 force.",
    "entry": {
      "trace": {
        "activity": "utilityTenseTran",
        "show": true
      },
      "triggers": [
        {
          "on": "preAttackRoll",
          "via": "effect",
          "if": {
            "source.hasEffect": "tensers-transformation",
            "activity.weaponKind": [
              "simpleM",
              "simpleR",
              "martialM",
              "martialR"
            ]
          },
          "do": [
            {
              "type": "advantage"
            }
          ]
        },
        {
          "on": "preDamageRoll",
          "via": "effect",
          "if": {
            "source.hasEffect": "tensers-transformation",
            "activity.isAttack": true,
            "activity.isWeapon": true
          },
          "do": [
            {
              "type": "damage",
              "formula": "2d12",
              "damageType": "force"
            }
          ]
        }
      ]
    },
    "uncovered": [
      {
        "origin": "plutonium",
        "because": "engineered against the DDB Importer item only (Ruling R52)"
      }
    ]
  },

  {
    "identifier": "transmute-rock",
    "name": "Transmute Rock",
    "page": 169,
    "kind": "spell",
    "status": "played",
    "handledIn": "table",
    "adds": "The Mud to Rock save no longer rolls 4d8 bludgeoning; a failed save still leaves the creature restrained in the stone.",
    "entry": {
      "noDamage": [
        "saveTransmRockII"
      ]
    },
    "uncovered": [
      {
        "origin": "plutonium",
        "because": "engineered against the DDB Importer item only (Ruling R52)"
      }
    ]
  },

  {
    "identifier": "wall-of-sand",
    "name": "Wall of Sand",
    "page": 170,
    "kind": "spell",
    "status": "played",
    "handledIn": "table",
    "adds": "The sand zone carries its Blinded effect only while a creature stands in it, triples movement cost there, and raises sight-blocking walls that do not stop movement.",
    "entry": {
      "zoneEffects": true,
      "difficultTerrain": {
        "cost": 3
      },
      "walls": {
        "move": false,
        "sight": true
      }
    },
    "uncovered": [
      {
        "origin": "plutonium",
        "because": "engineered against the DDB Importer item only (Ruling R52)"
      }
    ]
  },

  {
    "identifier": "wall-of-water",
    "name": "Wall of Water",
    "page": 170,
    "kind": "spell",
    "status": "played",
    "handledIn": "table",
    "adds": "The zone laid by either the straight wall or the ring becomes magical difficult terrain.",
    "entry": {
      "difficultTerrain": {}
    },
    "uncovered": [
      {
        "origin": "plutonium",
        "because": "engineered against the DDB Importer item only (Ruling R52)"
      }
    ]
  },

  {
    "identifier": "warding-wind",
    "name": "Warding Wind",
    "page": 170,
    "kind": "spell",
    "status": "played",
    "handledIn": "table",
    "adds": "While the caster concentrates on it, ranged weapon attacks the caster makes at, or suffers from, a creature beyond 10 feet roll with disadvantage.",
    "entry": {
      "triggers": [
        {
          "on": "preAttackRoll",
          "if": {
            "activity.isAttack": true,
            "activity.isWeapon": true,
            "activity.isMelee": false,
            "source.hasEffect": "warding-wind",
            "not": {
              "target.within": {
                "distance": 10,
                "units": "ft"
              }
            }
          },
          "do": [
            {
              "type": "disadvantage"
            }
          ]
        },
        {
          "on": "preAttackRoll",
          "defends": true,
          "if": {
            "activity.isAttack": true,
            "activity.isWeapon": true,
            "activity.isMelee": false,
            "target.hasEffect": "warding-wind",
            "not": {
              "target.within": {
                "distance": 10,
                "units": "ft"
              }
            }
          },
          "do": [
            {
              "type": "disadvantage"
            }
          ]
        }
      ]
    },
    "uncovered": [
      {
        "origin": "plutonium",
        "because": "engineered against the DDB Importer item only (Ruling R52)"
      }
    ]
  },

  {
    "identifier": "whirlwind",
    "name": "Whirlwind",
    "page": 171,
    "kind": "spell",
    "status": "played",
    "handledIn": "table",
    "adds": "The cast lays a 10 ft radius zone; walking in or being swept over replays the Ongoing Save; recasting moves it 30 ft; only Large or smaller foes get held.",
    "entry": {
      "selfZone": {
        "saveWhirlwindIII": {
          "type": "circle",
          "size": 10,
          "units": "ft"
        }
      },
      "triggers": [
        {
          "on": "enter",
          "do": [
            {
              "type": "replay",
              "activity": "ddbWhirlwZoneSa1"
            }
          ]
        }
      ],
      "movable": {
        "distance": 30,
        "units": "ft"
      },
      "effectsIf": {
        "target.sizeAtMost": "lg"
      }
    },
    "uncovered": [
      {
        "origin": "plutonium",
        "because": "engineered against the DDB Importer item only (Ruling R52)"
      }
    ]
  },

  {
    "identifier": "wrath-of-nature",
    "name": "Wrath of Nature",
    "page": 171,
    "kind": "spell",
    "status": "played",
    "handledIn": "table",
    "adds": "The cube the spell lays becomes magical difficult terrain that the caster's side crosses at normal cost and foes pay double for.",
    "entry": {
      "difficultTerrain": {
        "enemiesOnly": true
      }
    },
    "uncovered": [
      {
        "origin": "plutonium",
        "because": "engineered against the DDB Importer item only (Ruling R52)"
      }
    ]
  }
]);
