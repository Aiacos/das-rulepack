// Generated from registry/fraif.json by npm run build:rules — do not edit.
import { book } from "../book.mjs";

export const BOOK = "FRAIF";

export const RULES = book(BOOK, [
  {
    "identifier": "calimemnon-crystal",
    "name": "Calimemnon Crystal",
    "page": 243,
    "kind": "item",
    "status": "validated",
    "handledIn": "table",
    "adds": "The cold aura stays around the wearer and hits creatures that come in or finish a turn inside; the damage ray deals radiant.",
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
              "activity": "aZZx8YQP6EC1klxs"
            }
          ]
        }
      ],
      "zoneLasts": {
        "seconds": 86400
      },
      "dataFixes": [
        {
          "path": "system.activities.OY9mLl8DZNh6Ij4t.damage.parts",
          "from": [
            {
              "number": 6,
              "denomination": 6,
              "types": []
            }
          ],
          "value": [
            {
              "number": 6,
              "denomination": 6,
              "bonus": 6,
              "types": [
                "radiant"
              ]
            }
          ]
        }
      ]
    },
    "uncovered": [
      {
        "origin": "ddb-importer",
        "because": "its aura is a utility activity with a separate damage activity; triggers and fixes bind the official ids only"
      }
    ],
    "partial": {
      "no-key": 2,
      "use-time-choice": 1
    }
  },

  {
    "identifier": "deathdance",
    "name": "Deathdance",
    "page": 237,
    "kind": "item",
    "status": "validated",
    "handledIn": "table",
    "adds": "Humanoid targets succeed on the Constitution save automatically.",
    "entry": {
      "saveAutoSuccess": {
        "types": [
          "humanoid"
        ]
      }
    }
  },

  {
    "identifier": "orb-of-damara",
    "name": "Orb of Damara",
    "page": 246,
    "kind": "item",
    "status": "validated",
    "handledIn": "table",
    "adds": "Foes beginning their turn near the bearer roll the fear save; frightened lasts until that foe's next turn begins.",
    "entry": {
      "emanation": {
        "on": "turnStart",
        "affects": "enemy",
        "activity": "pTSCNVUBXIShRBJN"
      },
      "effectEnds": {
        "PnUtkV81LSyPXFcW": "bearerTurnStart"
      }
    },
    "uncovered": [
      {
        "origin": "ddb-importer",
        "because": "emanation holds a single activity id; the importer item splits the aura into its own utility and save activities"
      }
    ],
    "partial": {
      "form-change": 1,
      "immunity-after-save": 1,
      "no-key": 2,
      "out-of-combat": 1,
      "table-ruling": 1,
      "use-time-choice": 1
    }
  },

  {
    "identifier": "ulcrun",
    "name": "Ulcrun",
    "page": 237,
    "kind": "item",
    "status": "played",
    "handledIn": "table",
    "adds": "A successful save deals no damage at all.",
    "entry": {
      "saveDamage": {
        "V2WWlJdFgdzFVzIg": "none",
        "saveUlcrunIIIIII": "none"
      }
    },
    "partial": {
      "no-key": 1
    }
  },

  {
    "identifier": "fraif-adult-deep-dragon-spore-salvo",
    "name": "Spore Salvo",
    "page": 258,
    "kind": "monster",
    "status": "validated",
    "handledIn": "table",
    "origin": "Adult Deep Dragon",
    "adds": "The poisoning lasts at most one minute; repeat saves come from the engine.",
    "entry": {
      "effectDurations": {
        "BSdnwX8vHzIVwzPX": {
          "seconds": 60
        }
      }
    },
    "uncovered": [
      {
        "origin": "ddb-importer",
        "because": "DDB Importer monster features: world ids and generic identifiers"
      }
    ],
    "partial": {
      "use-limit": 1
    }
  },

  {
    "identifier": "fraif-adult-spirit-dragon-unearth-ruins",
    "name": "Unearth Ruins",
    "page": 278,
    "kind": "monster",
    "status": "validated",
    "handledIn": "table",
    "origin": "Adult Spirit Dragon",
    "adds": "The ground in the raised area becomes difficult terrain.",
    "entry": {
      "difficultTerrain": {
        "cost": 2
      }
    },
    "uncovered": [
      {
        "origin": "ddb-importer",
        "because": "DDB Importer monster features: world ids and generic identifiers"
      }
    ],
    "partial": {
      "use-limit": 1
    }
  },

  {
    "identifier": "fraif-ancient-deep-dragon-spore-salvo",
    "name": "Spore Salvo",
    "page": 259,
    "kind": "monster",
    "status": "validated",
    "handledIn": "table",
    "origin": "Ancient Deep Dragon",
    "adds": "The poisoning lasts at most one minute; repeat saves come from the engine.",
    "entry": {
      "effectDurations": {
        "HRKjaj9BBpqNGfvV": {
          "seconds": 60
        }
      }
    },
    "uncovered": [
      {
        "origin": "ddb-importer",
        "because": "DDB Importer monster features: world ids and generic identifiers"
      }
    ],
    "partial": {
      "use-limit": 1
    }
  },

  {
    "identifier": "fraif-ancient-spirit-dragon-unearth-ruins",
    "name": "Unearth Ruins",
    "page": 279,
    "kind": "monster",
    "status": "validated",
    "handledIn": "table",
    "origin": "Ancient Spirit Dragon",
    "adds": "The ground in the raised area becomes difficult terrain.",
    "entry": {
      "difficultTerrain": {
        "cost": 2
      }
    },
    "uncovered": [
      {
        "origin": "ddb-importer",
        "because": "DDB Importer monster features: world ids and generic identifiers"
      }
    ],
    "partial": {
      "use-limit": 1
    }
  },

  {
    "identifier": "fraif-biha-babir-tail-marid-form-only",
    "name": "Tail (Marid Form Only)",
    "page": 253,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Biha Babir",
    "adds": "The tail's Prone effect lands only on a creature no bigger than Huge; a Gargantuan target keeps its footing.",
    "entry": {
      "effectsIf": {
        "target.sizeAtMost": "huge"
      }
    },
    "uncovered": [
      {
        "origin": "ddb-importer",
        "because": "DDB Importer monster features: world ids and generic identifiers"
      }
    ]
  },

  {
    "identifier": "fraif-cultist-of-bane-determined-survivor",
    "name": "Determined Survivor",
    "page": 254,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Cultist of Bane",
    "adds": "When its turn begins, a cultist at half hit points or fewer (but not at 0) plays its own 10-point heal automatically.",
    "entry": {
      "turnStartHeal": {
        "activity": "4wfks1nTOxemTdXf",
        "bloodied": true
      }
    }
  },

  {
    "identifier": "fraif-cultist-of-bhaal-cursed-blade",
    "name": "Cursed Blade",
    "page": 255,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Cultist of Bhaal",
    "adds": "Attacks with this blade roll with Advantage against a target below its hit point maximum.",
    "entry": {
      "triggers": [
        {
          "on": "preAttackRoll",
          "if": {
            "all": [
              {
                "activity.id": "Kg1s4ab6OfgHh3zs"
              },
              {
                "target.wounded": true
              }
            ]
          },
          "do": [
            {
              "type": "advantage"
            }
          ]
        }
      ]
    }
  },

  {
    "identifier": "fraif-dead-three-scion-culling-aura",
    "name": "Culling Aura",
    "page": 256,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Dead Three Scion",
    "adds": "When the scion finishes its turn, the aura's save is played on nearby creatures, sparing those above half their hit points.",
    "entry": {
      "emanation": {
        "on": "ownTurnEnd",
        "activity": "eq3v2M9mm3Tjd85p"
      },
      "targets": {
        "unaffectedIf": {
          "target.bloodied": false
        }
      }
    }
  },

  {
    "identifier": "fraif-drow-of-lolth-drow-hand-crossbow",
    "name": "Drow Hand Crossbow",
    "page": 260,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Drow of Lolth",
    "adds": "A hit chains the Constitution save; the knockout lands only on a miss by 5 or more, ends when the sleeper is hurt, and a neighbour can shake it awake.",
    "entry": {
      "actionEnds": {
        "vhjC0GRAh2K2H5b5": {
          "by": "other",
          "verb": "wake"
        }
      },
      "failMargins": {
        "vhjC0GRAh2K2H5b5": {
          "min": 5
        }
      },
      "onHit": {
        "save": "XPUznl9nCszD1Pno"
      },
      "triggers": [
        {
          "on": "isDamaged",
          "via": "effect",
          "fromEffect": "vhjC0GRAh2K2H5b5",
          "do": [
            {
              "type": "remove"
            }
          ]
        }
      ]
    }
  },

  {
    "identifier": "fraif-karas-chembryl-tyrants-blade",
    "name": "Tyrant's Blade",
    "page": 263,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Karas Chembryl",
    "adds": "On a hit against a creature that is already Frightened, the blade's roll gains 3d6 psychic and the fear effect is not placed again; otherwise the fear effect lands as the data says.",
    "entry": {
      "effectsIf": {
        "not": {
          "target.hasStatus": "frightened"
        }
      },
      "triggers": [
        {
          "on": "preDamageRoll",
          "if": {
            "activity.id": "88FoWZzbnxmZUlw4",
            "target.hasStatus": "frightened"
          },
          "do": [
            {
              "type": "damage",
              "formula": "3d6",
              "damageType": "psychic"
            }
          ]
        }
      ]
    }
  },

  {
    "identifier": "fraif-karas-chembryl-withdraw",
    "name": "Withdraw",
    "page": 263,
    "kind": "monster",
    "status": "validated",
    "handledIn": "table",
    "origin": "Karas Chembryl",
    "adds": "Her movement after using this bonus action provokes no opportunity attacks.",
    "entry": {
      "noOpportunity": "afterUse"
    },
    "partial": {
      "no-key": 1
    }
  },

  {
    "identifier": "fraif-nimblewright-steed-hooves",
    "name": "Hooves",
    "page": 267,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Nimblewright Steed",
    "adds": "After a straight 20-foot run at its foe, a hoof hit gains an extra d8 bludgeoning and knocks a foe of Huge size or less Prone.",
    "entry": {
      "triggers": [
        {
          "on": "preDamageRoll",
          "if": {
            "activity.id": "MI6ZVfnQFH3EFnUu",
            "source.chargedFeet": 20
          },
          "do": [
            {
              "type": "damage",
              "formula": "1d8",
              "damageType": "bludgeoning"
            }
          ]
        },
        {
          "on": "hit",
          "if": {
            "source.chargedFeet": 20,
            "target.sizeAtMost": "huge"
          },
          "do": [
            {
              "type": "status",
              "status": "prone"
            }
          ]
        }
      ],
      "usageLimits": {
        "Wykbe2adF4CJyO6N": {
          "automatic": true
        }
      }
    }
  },

  {
    "identifier": "fraif-queen-forfallen-inspiring-presence",
    "name": "Inspiring Presence",
    "page": 271,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Queen Forfallen",
    "adds": "Allies within 30 feet of the queen, not the queen herself, carry an aura copy giving Advantage on attack rolls; it is off while she is Incapacitated.",
    "entry": {
      "aura": {
        "affects": "ally",
        "radius": 30,
        "units": "ft",
        "changes": [
          {
            "key": "system.abilities.str.attack.roll.mode",
            "value": "1",
            "type": "add"
          },
          {
            "key": "system.abilities.dex.attack.roll.mode",
            "value": "1",
            "type": "add"
          },
          {
            "key": "system.abilities.con.attack.roll.mode",
            "value": "1",
            "type": "add"
          },
          {
            "key": "system.abilities.int.attack.roll.mode",
            "value": "1",
            "type": "add"
          },
          {
            "key": "system.abilities.wis.attack.roll.mode",
            "value": "1",
            "type": "add"
          },
          {
            "key": "system.abilities.cha.attack.roll.mode",
            "value": "1",
            "type": "add"
          }
        ]
      }
    }
  },

  {
    "identifier": "fraif-sammaster-lich-form-deathly-teleport",
    "name": "Deathly Teleport",
    "page": 276,
    "kind": "monster",
    "status": "validated",
    "handledIn": "table",
    "origin": "Sammaster (Lich Form)",
    "adds": "Using the action teleports him up to 60 feet to a space he picks.",
    "entry": {
      "teleport": {
        "distance": 60,
        "units": "ft",
        "activity": "tGy9vUfJbjJSWl0q"
      }
    },
    "carries": {
      "from": "deathly-teleport",
      "keys": [
        "magical"
      ]
    },
    "partial": {
      "no-key": 1
    }
  },

  {
    "identifier": "fraif-spirit-dragon-wyrmling-time-warping-breath",
    "name": "Time-Warping Breath",
    "page": 277,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Spirit Dragon Wyrmling",
    "adds": "A creature still slowed by an earlier exhalation of the same wyrmling is left out of a new one: no save is rolled and nothing new lands on it.",
    "entry": {
      "targets": {
        "unaffectedIf": {
          "target.hasEffectFrom": "fraif-spirit-dragon-wyrmling-time-warping-breath"
        }
      }
    }
  },

  {
    "identifier": "fraif-spore-of-moander-consume",
    "name": "Consume",
    "page": 280,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Spore of Moander",
    "adds": "The spore drags a creature it holds, a Large one included, at no extra cost of movement.",
    "entry": {
      "grappleSize": {
        "dragFree": 5
      }
    }
  },

  {
    "identifier": "fraif-valindra-shadowmantle-disrupt-life",
    "name": "Disrupt Life",
    "page": 283,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Valindra Shadowmantle",
    "adds": "Undead creatures caught in the necrotic emanation are left out entirely: they roll no save and take no damage.",
    "entry": {
      "targets": {
        "unaffectedIf": {
          "target.creatureType": "undead"
        }
      }
    }
  },

  {
    "identifier": "fraif-werewyvern-stinger-wyvern-or-hybrid-form-only",
    "name": "Stinger (Wyvern or Hybrid Form Only)",
    "page": 284,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Werewyvern",
    "adds": "Only a humanoid that fails the follow-up save is cursed; a humanoid that saves is marked immune for a day and later failures leave it uncursed. The sting's poison still lands on anyone.",
    "entry": {
      "dropsEffects": [
        "pkPB6zc6lhKyeHfg"
      ],
      "triggers": [
        {
          "on": "failedSave",
          "if": {
            "target.creatureType": "humanoid",
            "not": {
              "target.hasMark": "immune:werewyvern-curse"
            }
          },
          "do": [
            {
              "type": "status",
              "status": "cursed"
            }
          ]
        },
        {
          "on": "savedSave",
          "if": {
            "target.creatureType": "humanoid"
          },
          "do": [
            {
              "type": "mark",
              "mark": "immune:werewyvern-curse",
              "label": "Marque.Immunite",
              "seconds": 86400
            }
          ]
        }
      ]
    }
  },

  {
    "identifier": "fraif-zlan-stoke-paranoia",
    "name": "Stoke Paranoia",
    "page": 287,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Zlan",
    "adds": "The charm this legendary action places ends on every bearer as soon as Zlan drops to 0 HP, not only after its minute.",
    "entry": {
      "endsWhen": {
        "zeroHp": "caster"
      }
    }
  }
]);
