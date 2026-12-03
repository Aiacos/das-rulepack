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
  }
]);
