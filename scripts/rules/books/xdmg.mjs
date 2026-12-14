// Generated from registry/xdmg.json by npm run build:rules — do not edit.
import { book } from "../book.mjs";

export const BOOK = "XDMG";

export const RULES = book(BOOK, [
  {
    "identifier": "axe-of-the-dwarvish-lords",
    "name": "Axe of the Dwarvish Lords",
    "page": 231,
    "kind": "item",
    "status": "played",
    "handledIn": "table",
    "adds": "A thrown hit on a Giant gets a second force d8 on top of the one the Throw activity already rolls.",
    "entry": {
      "triggers": [
        {
          "on": "preDamageRoll",
          "if": {
            "activity.id": "DNPpfjzR43pxDMD0",
            "target.creatureType": "giant"
          },
          "do": [
            {
              "type": "damage",
              "formula": "1d8",
              "damageType": "force"
            }
          ]
        }
      ]
    },
    "uncovered": [
      {
        "origin": "ddb-importer",
        "because": "engineered against the official item only (Ruling R43)"
      }
    ]
  },

  {
    "identifier": "book-of-exalted-deeds",
    "name": "Book of Exalted Deeds",
    "page": 237,
    "kind": "item",
    "status": "played",
    "handledIn": "table",
    "adds": "The manifested halo lights its bearer (10 ft bright, 10 ft more dim), and Fiends or Undead within 10 ft attack that bearer with Disadvantage.",
    "entry": {
      "triggers": [
        {
          "on": "preAttackRoll",
          "via": "effect",
          "fromEffect": "xVePaG6sfu3n4Ueq",
          "if": {
            "target.hasEffect": {
              "item": "book-of-exalted-deeds",
              "effect": "xVePaG6sfu3n4Ueq"
            },
            "source.creatureType": [
              "fiend",
              "undead"
            ],
            "target.within": {
              "distance": 10,
              "units": "ft"
            }
          },
          "do": [
            {
              "type": "disadvantage"
            }
          ]
        }
      ],
      "light": {
        "on": "effect",
        "bright": 10,
        "dim": 20,
        "units": "ft"
      }
    },
    "uncovered": [
      {
        "origin": "ddb-importer",
        "because": "engineered against the official item only (Ruling R43)"
      }
    ]
  },

  {
    "identifier": "book-of-vile-darkness",
    "name": "Book of Vile Darkness",
    "page": 238,
    "kind": "item",
    "status": "played",
    "handledIn": "table",
    "adds": "A Fiend or an Undead is left unaffected by the book's speech.",
    "entry": {
      "targets": {
        "unaffectedIf": {
          "activity.id": "QCNkGQX4lTt0Dfi3",
          "target.creatureType": [
            "fiend",
            "undead"
          ]
        }
      }
    },
    "uncovered": [
      {
        "origin": "ddb-importer",
        "because": "engineered against the official item only (Ruling R43)"
      }
    ]
  },

  {
    "identifier": "dark-shard-amulet",
    "name": "Dark Shard Amulet",
    "page": 248,
    "kind": "item",
    "status": "played",
    "handledIn": "table",
    "adds": "Gives the amulet's single use a full recovery on a long rest, which the official item lacks, so the attempt comes back.",
    "entry": {
      "dataFixes": [
        {
          "path": "system.uses.recovery",
          "from": [],
          "value": [
            {
              "period": "lr",
              "type": "recoverAll"
            }
          ]
        }
      ]
    },
    "uncovered": [
      {
        "origin": "ddb-importer",
        "because": "engineered against the official item only (Ruling R43)"
      }
    ]
  },

  {
    "identifier": "potion-of-fire-breath",
    "name": "Potion of Fire Breath",
    "page": 187,
    "kind": "item",
    "status": "played",
    "handledIn": "table",
    "adds": "The fire breath is refused (forceable) while the potion's single use is unspent, so it opens only after the Drink activity.",
    "entry": {
      "usageLimits": {
        "tDobVPzjRHCozb5g": {
          "whenEmpty": "potion-of-fire-breath"
        }
      }
    },
    "uncovered": [
      {
        "origin": "ddb-importer",
        "because": "engineered against the official item only (Ruling R43)"
      }
    ]
  },

  {
    "identifier": "whip-quaals-feather-token",
    "name": "Quaal's Feather Token, Whip",
    "page": 290,
    "kind": "item",
    "status": "played",
    "handledIn": "table",
    "adds": "The summoned whip joins the combat right after its user, is commanded with the user's Bonus Action (a 20 ft move then one attack), and goes away once the user is Incapacitated or dead.",
    "entry": {
      "summon": {
        "initiative": "after",
        "pilot": {
          "cost": "bonus",
          "distance": 20,
          "units": "ft"
        },
        "endsIfIncapacitated": true
      }
    },
    "uncovered": [
      {
        "origin": "ddb-importer",
        "because": "engineered against the official item only (Ruling R43)"
      }
    ]
  },

  {
    "identifier": "sphere-of-annihilation",
    "name": "Sphere of Annihilation",
    "page": 306,
    "kind": "item",
    "status": "played",
    "handledIn": "table",
    "adds": "A creature brought to 0 HP by the sphere's Dexterity save damage dies outright, with no death saves.",
    "entry": {
      "killsAtZero": {
        "activities": [
          "eA2EcW8p6IoxeM4n"
        ]
      }
    },
    "uncovered": [
      {
        "origin": "ddb-importer",
        "because": "engineered against the official item only (Ruling R43)"
      }
    ]
  },

  {
    "identifier": "sword-of-answering",
    "name": "Sword of Answering",
    "page": 313,
    "kind": "item",
    "status": "played",
    "handledIn": "table",
    "adds": "Hurt by an adjacent creature, the wielder is offered the sword's reaction attack on it, rolled with Advantage.",
    "entry": {
      "triggers": [
        {
          "on": "isDamaged",
          "if": {
            "target.within": {
              "distance": 5,
              "units": "ft"
            }
          },
          "do": [
            {
              "type": "use",
              "target": "source",
              "activity": "YyLROSyOY5TaohRu",
              "advantage": true
            }
          ]
        }
      ]
    },
    "uncovered": [
      {
        "origin": "ddb-importer",
        "because": "engineered against the official item only (Ruling R43)"
      }
    ]
  },

  {
    "identifier": "thunderous-greatclub",
    "name": "Thunderous Greatclub",
    "page": 316,
    "kind": "item",
    "status": "played",
    "handledIn": "table",
    "adds": "A creature that fails the Earthquake Constitution save loses the concentration it was holding.",
    "entry": {
      "triggers": [
        {
          "on": "failedSave",
          "if": {
            "activity.id": "yLcHX3mcjhGVnbPj"
          },
          "do": [
            {
              "type": "breakConcentration"
            }
          ]
        }
      ]
    },
    "uncovered": [
      {
        "origin": "ddb-importer",
        "because": "engineered against the official item only (Ruling R43)"
      }
    ]
  },

  {
    "identifier": "tome-of-the-stilled-tongue",
    "name": "Tome of the Stilled Tongue",
    "page": 208,
    "kind": "item",
    "status": "played",
    "handledIn": "table",
    "adds": "Using the book's bonus-action power holds a free cast: the next leveled spell goes off with no slot and no further action cost.",
    "entry": {
      "freeCast": {
        "activity": "0rgdvjQJsCN1p2Fa",
        "maxLevel": 9
      }
    },
    "uncovered": [
      {
        "origin": "ddb-importer",
        "because": "engineered against the official item only (Ruling R43)"
      }
    ]
  },

  {
    "identifier": "wave",
    "name": "Wave",
    "page": 323,
    "kind": "item",
    "status": "played",
    "handledIn": "table",
    "adds": "The trident's beast-command casting leaves unaffected any Beast that has no swimming speed.",
    "entry": {
      "spellTargets": {
        "YtGNeczELIMudLQB": {
          "unaffectedIf": {
            "not": {
              "target.hasSpeed": "swim"
            }
          }
        }
      }
    },
    "uncovered": [
      {
        "origin": "ddb-importer",
        "because": "engineered against the official item only (Ruling R43)"
      }
    ]
  }
]);
