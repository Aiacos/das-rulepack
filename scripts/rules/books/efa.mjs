// Generated from registry/efa.json by npm run build:rules — do not edit.
import { book } from "../book.mjs";

export const BOOK = "EFA";

export const RULES = book(BOOK, [
  {
    "identifier": "aberrant-dragonmark",
    "name": "Aberrant Dragonmark",
    "page": 39,
    "kind": "feat",
    "status": "played",
    "handledIn": "table",
    "adds": "After a failed Constitution save the bearer is offered the feat's reaction die, added to the total; the feat's one long-rest use pays for it.",
    "entry": {
      "rollBonus": {
        "activity": "YX4AZokwMKxkmXs6",
        "on": [
          "save"
        ],
        "abilities": [
          "con"
        ]
      },
      "dataFixes": [
        {
          "path": "system.activities.YX4AZokwMKxkmXs6.consumption.targets",
          "from": [],
          "value": [
            {
              "type": "itemUses",
              "value": "1"
            }
          ]
        },
        {
          "path": "system.activities.aK8PGlVRd7LqK0gE.consumption.targets",
          "from": [
            {
              "type": "itemUses",
              "value": "1"
            },
            {
              "type": "hitDice",
              "target": "largest",
              "value": "1"
            }
          ],
          "value": [
            {
              "type": "hitDice",
              "target": "largest",
              "value": "1"
            }
          ]
        },
        {
          "path": "system.activities.sgkP7k9KXARWFCRd.consumption.targets",
          "from": [
            {
              "type": "itemUses",
              "value": "1"
            },
            {
              "type": "hitDice",
              "target": "smallest",
              "value": "1"
            }
          ],
          "value": [
            {
              "type": "hitDice",
              "target": "smallest",
              "value": "1"
            }
          ]
        }
      ]
    }
  },

  {
    "identifier": "greater-aberrant-mark",
    "name": "Greater Aberrant Mark",
    "page": 43,
    "kind": "feat",
    "status": "played",
    "handledIn": "table",
    "adds": "The use of the Aberrant Dragonmark feat comes back on a Short Rest too.",
    "entry": {
      "regainOnShortRest": [
        "aberrant-dragonmark"
      ]
    }
  },

  {
    "identifier": "greater-handling",
    "name": "Greater Mark of Handling",
    "page": 43,
    "kind": "feat",
    "status": "played",
    "handledIn": "table",
    "adds": "The command takes only a Beast or a Monstrosity.",
    "entry": {
      "targets": {
        "types": [
          "beast",
          "monstrosity"
        ]
      }
    }
  },

  {
    "identifier": "greater-warding",
    "name": "Greater Mark of Warding",
    "page": 45,
    "kind": "feat",
    "status": "played",
    "handledIn": "table",
    "adds": "Before a hostile attack roll aimed at the bearer, or at a creature the bearer sees within 30 ft, the bearer may spend a use and its Reaction for Disadvantage on it.",
    "entry": {
      "triggers": [
        {
          "on": "enemyAttacks",
          "if": {
            "any": [
              {
                "target.isSelf": true
              },
              {
                "target.nearSelf": {
                  "distance": 30,
                  "units": "ft"
                },
                "self.seesTarget": true
              }
            ]
          },
          "do": [
            {
              "type": "use",
              "activity": "OCRu1ygKpnRDNk2P"
            },
            {
              "type": "disadvantage"
            }
          ]
        }
      ]
    }
  },

  {
    "identifier": "mark-sentinel",
    "name": "Mark of Sentinel",
    "page": 41,
    "kind": "feat",
    "status": "played",
    "handledIn": "table",
    "adds": "When an adjacent ally takes damage from an attack, the bearer may spend the guardian reaction: the two trade squares and the bearer takes that damage.",
    "entry": {
      "triggers": [
        {
          "on": "allyIsDamaged",
          "if": {
            "activity.isAttack": true,
            "target.nearSelf": {
              "distance": 5,
              "units": "ft"
            },
            "target.isSelf": false,
            "self.seesTarget": true
          },
          "do": [
            {
              "type": "use",
              "activity": "w3tGc2nw2JehIbXc",
              "target": "target"
            },
            {
              "type": "interpose"
            }
          ]
        }
      ],
      "swapPlaces": {
        "activity": "w3tGc2nw2JehIbXc",
        "teleport": true
      }
    }
  },

  {
    "identifier": "spell-storing-item",
    "name": "Spell-Storing Item",
    "page": 11,
    "kind": "feature",
    "status": "played",
    "handledIn": "table",
    "origin": "Artificer 11",
    "adds": "The stored-spell cast activity gets a use count of two per point of the artificer's Intelligence modifier instead of a flat ten.",
    "entry": {
      "dataFixes": [
        {
          "path": "system.activities.366lWSoyJhOQVMR1.uses.max",
          "from": "10",
          "value": "2 * @abilities.int.mod"
        }
      ]
    }
  },

  {
    "identifier": "soul-of-artifice",
    "name": "Soul of Artifice",
    "page": 11,
    "kind": "feature",
    "status": "played",
    "handledIn": "table",
    "origin": "Artificer 20",
    "adds": "Dropping to 0 Hit Points without dying, the artificer is asked whether to use Cheat Death; yes plays its heal and the artificer stands at 20 Hit Points.",
    "entry": {
      "atZero": {
        "activity": "k3npdfdvnyNijhx8"
      }
    }
  },

  {
    "identifier": "flash-of-genius",
    "name": "Flash of Genius",
    "page": 10,
    "kind": "feature",
    "status": "played",
    "handledIn": "table",
    "origin": "Artificer 7",
    "adds": "Offers the artificer, after a failed save or check by itself or a creature within 30 ft, the feature's Reaction adding its roll to the total.",
    "entry": {
      "rollBonus": {
        "activity": "bNm07lCl2t08mOyh",
        "on": [
          "save",
          "check"
        ],
        "others": {
          "range": 30,
          "units": "ft"
        }
      }
    }
  },

  {
    "identifier": "chemical-mastery",
    "name": "Chemical Mastery",
    "page": 14,
    "kind": "feature",
    "status": "played",
    "handledIn": "table",
    "origin": "Alchemist 15",
    "adds": "Acid and Poison Resistance and Poisoned immunity on the actor; on its own turn, once, 2d8 Force added to an Artificer spell's acid, fire or poison damage roll without an area.",
    "entry": {
      "grantsResistances": [
        "acid",
        "poison"
      ],
      "grantsConditionImmunities": [
        "poisoned"
      ],
      "triggers": [
        {
          "on": "preDamageRoll",
          "oncePerTurn": true,
          "if": {
            "activity.classSpell": "artificer",
            "activity.dealsType": [
              "acid",
              "fire",
              "poison"
            ],
            "source.onOwnTurn": true,
            "activity.areaShape": null
          },
          "do": [
            {
              "type": "damage",
              "formula": "2d8",
              "damageType": "force"
            }
          ]
        }
      ]
    }
  },

  {
    "identifier": "alchemical-savant",
    "name": "Alchemical Savant",
    "page": 14,
    "kind": "feature",
    "status": "played",
    "handledIn": "table",
    "origin": "Alchemist 5",
    "adds": "Adds the Intelligence modifier (at least 1) as one extra part, once per cast, to the first acid, fire or poison damage roll of a spell the artificer casts.",
    "entry": {
      "triggers": [
        {
          "on": "preDamageRoll",
          "oncePerCast": true,
          "if": {
            "activity.isSpell": true,
            "activity.dealsType": [
              "acid",
              "fire",
              "poison"
            ],
            "not": {
              "activity.enchantedBy": "alchemical-savant"
            }
          },
          "do": [
            {
              "type": "damage",
              "formula": "max(1, @abilities.int.mod)",
              "damageType": "weapon"
            }
          ]
        }
      ]
    }
  },

  {
    "identifier": "thunder-pulse",
    "name": "Guardian",
    "page": 15,
    "kind": "feature",
    "status": "played",
    "handledIn": "table",
    "origin": "Armorer 3",
    "adds": "A creature hit by the pulse attacks anyone but the wearer with Disadvantage until the wearer's next turn; from level 15 the pull Reaction is offered when a foe ends its turn within 30 ft.",
    "entry": {
      "triggers": [
        {
          "on": "preAttackRoll",
          "via": "effect",
          "if": {
            "source.hasEffect": "thunder-pulse",
            "not": {
              "source.hasEffectFromTarget": "thunder-pulse"
            }
          },
          "do": [
            {
              "type": "disadvantage"
            }
          ]
        },
        {
          "on": "enemyTurnEnd",
          "if": {
            "source.nearSelf": {
              "distance": 30,
              "units": "ft"
            },
            "self.seesSource": true
          },
          "do": [
            {
              "type": "use",
              "activity": "Il86cEdXhP1dNi0e",
              "target": "source"
            }
          ]
        },
        {
          "on": "failedSave",
          "if": {
            "activity.id": "Il86cEdXhP1dNi0e"
          },
          "do": [
            {
              "type": "move",
              "mode": "pull",
              "distance": 25,
              "units": "ft",
              "upTo": true
            }
          ]
        }
      ],
      "effectEnds": {
        "HzXl6XoPn0VqbCC7": "casterTurnStart"
      },
      "dataFixes": [
        {
          "path": "system.activities.vrAxhGWSrzFcQ6Zz.effects",
          "from": [],
          "value": [
            {
              "_id": "HzXl6XoPn0VqbCC7"
            }
          ]
        },
        {
          "path": "system.activities.LlsB2eSDtW9SN3VZ.effects",
          "from": [],
          "value": [
            {
              "_id": "HzXl6XoPn0VqbCC7"
            }
          ]
        }
      ]
    }
  },

  {
    "identifier": "lightning-launcher",
    "name": "Infiltrator",
    "page": 15,
    "kind": "feature",
    "status": "played",
    "handledIn": "table",
    "origin": "Armorer 3",
    "adds": "On a hit with the launcher the extra Lightning die is offered once per turn; a glimmering creature attacks the wearer with Disadvantage until the wearer's next turn starts.",
    "entry": {
      "hitRider": {
        "damage": "uxudI0LG3hnJbJkN",
        "oncePerTurn": true,
        "item": "lightning-launcher"
      },
      "triggers": [
        {
          "on": "preAttackRoll",
          "via": "effect",
          "fromEffect": "jY1fOn8NeIJy51Q2",
          "if": {
            "source.hasEffectFromTarget": "lightning-launcher"
          },
          "do": [
            {
              "type": "disadvantage"
            }
          ]
        }
      ],
      "effectEnds": {
        "jY1fOn8NeIJy51Q2": "casterTurnStart"
      }
    }
  },

  {
    "identifier": "eldritch-cannon",
    "name": "Eldritch Cannon",
    "page": 16,
    "kind": "feature",
    "status": "played",
    "handledIn": "table",
    "origin": "Artillerist 3",
    "adds": "The cannon stays out of the turn order, is removed at 0 Hit Points, and goes after one hour.",
    "entry": {
      "summon": {
        "initiative": "none",
        "vanishesAtZero": true,
        "lasts": {
          "value": 1,
          "units": "hour"
        }
      }
    }
  },

  {
    "identifier": "arcane-firearm",
    "name": "Arcane Firearm",
    "page": 17,
    "kind": "feature",
    "status": "played",
    "handledIn": "table",
    "origin": "Artillerist 5",
    "adds": "A d8 of the spell's own damage type joins one damage roll of each Artificer spell its bearer casts, once per cast.",
    "entry": {
      "triggers": [
        {
          "on": "preDamageRoll",
          "oncePerCast": true,
          "if": {
            "activity.isSpell": true,
            "activity.classSpell": "artificer"
          },
          "do": [
            {
              "type": "damage",
              "formula": "1d8",
              "damageType": "weapon"
            }
          ]
        }
      ]
    }
  },

  {
    "identifier": "improved-defender",
    "name": "Improved Defender",
    "page": 19,
    "kind": "feature",
    "status": "played",
    "handledIn": "table",
    "origin": "Battle Smith 15",
    "adds": "The summoned defender gets an upgraded deflect option: its Reaction gives the foe's roll Disadvantage and hits that foe with the feature's Force damage.",
    "entry": {
      "triggers": [
        {
          "on": "enemyAttacks",
          "reactor": "summon",
          "summonedBy": "steel-defender",
          "if": {
            "source.nearSelf": {
              "distance": 5,
              "units": "ft"
            },
            "target.isSelf": false,
            "self.seesSource": true
          },
          "do": [
            {
              "type": "use",
              "activity": "088GWwOazZFEahqh",
              "target": "source"
            },
            {
              "type": "disadvantage"
            }
          ]
        }
      ],
      "untypedDamage": "force"
    }
  },

  {
    "identifier": "steel-defender",
    "name": "Steel Defender",
    "page": 18,
    "kind": "feature",
    "status": "played",
    "handledIn": "table",
    "origin": "Battle Smith 3",
    "adds": "The defender joins a running combat right after its maker, a new one sends the earlier away, and it goes if the maker dies.",
    "entry": {
      "summon": {
        "initiative": "after",
        "replaces": true,
        "vanishesWithCaster": true
      }
    }
  },

  {
    "identifier": "arcane-jolt",
    "name": "Arcane Jolt",
    "page": 19,
    "kind": "feature",
    "status": "played",
    "handledIn": "table",
    "origin": "Battle Smith 9",
    "adds": "On an attack that hits, the artificer is offered the extra Force damage for one use of the feature, once per turn.",
    "entry": {
      "hitRider": {
        "damage": "0hcKJHtmBWEpsMcJ",
        "oncePerTurn": true
      }
    }
  },

  {
    "identifier": "adventurers-atlas",
    "name": "Adventurer's Atlas",
    "page": 20,
    "kind": "feature",
    "status": "played",
    "handledIn": "table",
    "origin": "Cartographer 3",
    "adds": "Making a new set of maps removes every map the previous use handed out, on all creatures of the scene.",
    "entry": {
      "endsWhen": {
        "reused": true
      }
    }
  },

  {
    "identifier": "mapping-magic",
    "name": "Mapping Magic",
    "page": 21,
    "kind": "feature",
    "status": "played",
    "handledIn": "table",
    "origin": "Cartographer 3",
    "adds": "The jump takes its bearer to a free space up to 10 feet away, and no farther.",
    "entry": {
      "teleport": {
        "distance": 10,
        "units": "ft"
      }
    }
  },

  {
    "identifier": "guided-precision",
    "name": "Guided Precision",
    "page": 21,
    "kind": "feature",
    "status": "played",
    "handledIn": "table",
    "origin": "Cartographer 5",
    "adds": "Damage taken asks for no Concentration save while Faerie Fire is the only spell the artificer concentrates on.",
    "entry": {
      "keepsConcentration": [
        "faerie-fire"
      ]
    }
  },

  {
    "identifier": "ingenious-movement",
    "name": "Ingenious Movement",
    "page": 21,
    "kind": "feature",
    "status": "played",
    "handledIn": "table",
    "origin": "Cartographer 9",
    "adds": "Using the feature's reaction opens the engine's 30-foot self-teleport, checked for range, a free square and sight.",
    "entry": {
      "teleport": {
        "distance": 30,
        "units": "ft",
        "activity": "aTFKuncx16tOHiMD"
      }
    }
  },

  {
    "identifier": "boots-of-the-winding-path",
    "name": "Boots of the Winding Path",
    "page": 112,
    "kind": "item",
    "status": "played",
    "handledIn": "table",
    "adds": "Using the boots lets the wearer pick a destination at once and teleports them there, up to 15 feet away.",
    "entry": {
      "teleport": {
        "distance": 15,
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
    "identifier": "repulsion-shield",
    "name": "Repulsion Shield",
    "page": 112,
    "kind": "item",
    "status": "played",
    "handledIn": "table",
    "adds": "When a melee attack from an adjacent creature hits the bearer of the held shield, its Repulse reaction is offered and spends a charge.",
    "entry": {
      "triggers": [
        {
          "on": "isHit",
          "if": {
            "activity.isMelee": true,
            "target.within": {
              "distance": 5,
              "units": "ft"
            }
          },
          "do": [
            {
              "type": "use",
              "activity": "3gSdu9dIv7WqWQI4",
              "target": "source"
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
    "identifier": "efa-cannith-artificer-battering-mace",
    "name": "Battering Mace",
    "page": 80,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Cannith Artificer",
    "adds": "The mace's Prone effect lands only on a creature of Large size or below; Huge and Gargantuan ones just take the damage.",
    "entry": {
      "effectsIf": {
        "target.sizeAtMost": "lg"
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
    "identifier": "efa-daask-bruiser-smackback",
    "name": "Smackback",
    "page": 58,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Daask Bruiser",
    "adds": "Hurt by an adjacent creature, the bruiser may spend its Reaction on a melee strike with its own attack against that attacker.",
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
              "weapon": true
            }
          ]
        },
        {
          "on": "isDamaged",
          "do": [
            {
              "type": "use",
              "activity": "j3fUGsDS8HiP3s8O"
            }
          ]
        }
      ]
    }
  },

  {
    "identifier": "efa-dreaming-dark-infiltrator-mind-curse",
    "name": "Mind Curse",
    "page": 59,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Dreaming Dark Infiltrator",
    "adds": "A creature carrying the item's Cursed effect rolls its attacks against the infiltrator that placed it with Disadvantage.",
    "entry": {
      "triggers": [
        {
          "on": "preAttackRoll",
          "via": "effect",
          "fromEffect": "10BIFpH7mRVbppNi",
          "if": {
            "source.hasEffectFromTarget": "efa-dreaming-dark-infiltrator-mind-curse"
          },
          "do": [
            {
              "type": "disadvantage"
            }
          ]
        }
      ]
    }
  },

  {
    "identifier": "efa-dreaming-dark-mindkiller-primal-fear",
    "name": "Primal Fear",
    "page": 60,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Dreaming Dark Mindkiller",
    "adds": "While this fear lasts the target may use its action or its Bonus Action on a turn, never both.",
    "entry": {
      "actionOrBonus": [
        "5ldz7PrCaeBRLFrv"
      ]
    }
  },

  {
    "identifier": "efa-emerald-claw-commander-flail",
    "name": "Flail",
    "page": 90,
    "kind": "monster",
    "status": "validated",
    "handledIn": "table",
    "origin": "Emerald Claw Commander",
    "adds": "The hit's marker effect on the target lasts until the start of the user's next turn.",
    "entry": {
      "effectEnds": {
        "5tU8QIJ1KsF9mHgV": "casterTurnStart"
      }
    },
    "partial": {
      "no-key": 1,
      "trigger-filter": 1
    }
  },

  {
    "identifier": "efa-emerald-claw-knight-flail",
    "name": "Flail",
    "page": 90,
    "kind": "monster",
    "status": "validated",
    "handledIn": "table",
    "origin": "Emerald Claw Knight",
    "adds": "The hit's marker effect on the target lasts until the start of the user's next turn.",
    "entry": {
      "effectEnds": {
        "c8HN3vGkZvO9asBp": "casterTurnStart"
      }
    },
    "partial": {
      "no-key": 1,
      "trigger-filter": 1
    }
  },

  {
    "identifier": "efa-kundarak-warden-arcane-whip",
    "name": "Arcane Whip",
    "page": 81,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Kundarak Warden",
    "adds": "A whip hit knocks its target Prone only when that target is Medium or smaller; a Large or bigger one keeps standing.",
    "entry": {
      "effectsIf": {
        "target.sizeAtMost": "med"
      }
    }
  },

  {
    "identifier": "efa-lyrandar-scion-thunderbolt",
    "name": "Thunderbolt",
    "page": 82,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Lyrandar Scion",
    "adds": "The Deafened effect of the attack lands only when the hit is a critical one; an ordinary hit deals its damage alone.",
    "entry": {
      "effectsIf": {
        "hit.critical": true
      }
    }
  },

  {
    "identifier": "efa-medani-inquisitive-crooked-staff",
    "name": "Crooked Staff",
    "page": 82,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Medani Inquisitive",
    "adds": "The variant attack carrying the extra radiant dice is refused (forceable) against a target that is not already lying Prone.",
    "entry": {
      "targets": {
        "requires": {
          "any": [
            {
              "not": {
                "activity.id": "s3vzbCzZmeEwxgJE"
              }
            },
            {
              "target.hasStatus": "prone"
            }
          ]
        }
      }
    }
  },

  {
    "identifier": "efa-medani-inquisitive-inquisitive-eye",
    "name": "Inquisitive Eye",
    "page": 82,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Medani Inquisitive",
    "adds": "The inquisitive rolls its attacks with Advantage against a creature carrying its mark, that creature cannot hide from it nor use Invisible against it, and a new use ends the old mark.",
    "entry": {
      "endsWhen": {
        "reused": true
      },
      "knownToOrigin": true,
      "triggers": [
        {
          "on": "preAttackRoll",
          "if": {
            "target.hasEffectFrom": "efa-medani-inquisitive-inquisitive-eye"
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
    "identifier": "efa-medani-inquisitive-spontaneous-barrier",
    "name": "Spontaneous Barrier",
    "page": 82,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Medani Inquisitive",
    "adds": "When the medani or a seen ally is hit, the reaction is offered; taken, it spends the use and the hit is judged again with 2 more AC.",
    "entry": {
      "triggers": [
        {
          "on": "isHit",
          "do": [
            {
              "type": "use",
              "activity": "MD4aICoWG0wDP78Q"
            },
            {
              "type": "penalty",
              "formula": "2"
            }
          ]
        },
        {
          "on": "allyIsHit",
          "if": {
            "target.isSelf": false,
            "self.seesTarget": true
          },
          "do": [
            {
              "type": "use",
              "activity": "MD4aICoWG0wDP78Q",
              "target": "target"
            },
            {
              "type": "penalty",
              "formula": "2"
            }
          ]
        }
      ]
    }
  },

  {
    "identifier": "efa-orien-enforcer-lightning-cage",
    "name": "Lightning Cage",
    "page": 83,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Orien Enforcer",
    "adds": "A creature that fails the save gets an engine mark barring its Reactions; the mark ends when the enforcer's following turn ends.",
    "entry": {
      "effectEnds": {
        "mark:efa-orien-enforcer-lightning-cage": "casterTurnEnd"
      },
      "triggers": [
        {
          "on": "failedSave",
          "do": [
            {
              "type": "mark",
              "mark": "efa-orien-enforcer-lightning-cage",
              "label": "Lecture.Mecanique.restrictions",
              "seconds": 12
            }
          ]
        }
      ]
    }
  },

  {
    "identifier": "efa-sentinel-marshal-longsword",
    "name": "Longsword",
    "page": 83,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Sentinel Marshal",
    "adds": "A creature the longsword hits rolls its own next attack with Disadvantage, which spends the effect; left unspent, the effect is removed as the marshal's turn begins.",
    "entry": {
      "effectEnds": {
        "IzI1zdIszog5y8Ct": "casterTurnStart"
      },
      "triggers": [
        {
          "on": "preAttackRoll",
          "via": "effect",
          "fromEffect": "IzI1zdIszog5y8Ct",
          "if": {
            "source.hasEffect": "efa-sentinel-marshal-longsword"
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

  {
    "identifier": "efa-sivis-scribe-words-of-reason",
    "name": "Words of Reason",
    "page": 84,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Sivis Scribe",
    "adds": "Allies within 10 feet of the scribe carry an aura copy that gives them Advantage on saves against Charmed or Frightened; the copy is lifted while the scribe is Incapacitated.",
    "entry": {
      "aura": {
        "radius": 10,
        "units": "ft",
        "affects": "ally",
        "includeSelf": false,
        "changes": [
          {
            "key": "flags.dnd5e-combat.saveAdvantage.charmed",
            "value": "true",
            "type": "override"
          },
          {
            "key": "flags.dnd5e-combat.saveAdvantage.frightened",
            "value": "true",
            "type": "override"
          }
        ]
      }
    }
  },

  {
    "identifier": "efa-steel-defender-deflect-attack",
    "name": "Deflect Attack",
    "page": 19,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Steel Defender",
    "adds": "When a hostile creature beside the defender attacks someone else, the defender is offered its Reaction before the roll, and taking it gives that roll Disadvantage.",
    "entry": {
      "triggers": [
        {
          "on": "enemyAttacks",
          "if": {
            "source.nearSelf": {
              "distance": 5,
              "units": "ft"
            },
            "target.isSelf": false,
            "self.seesSource": true
          },
          "do": [
            {
              "type": "use",
              "activity": "11kJk1v3IUKw2UvM"
            },
            {
              "type": "disadvantage"
            }
          ]
        }
      ]
    }
  },

  {
    "identifier": "efa-tarkanan-marauder-aberrant-strike",
    "name": "Aberrant Strike",
    "page": 73,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Tarkanan Marauder",
    "adds": "On a hit with this attack the engine offers the item's 6d6 force activity in its on-hit window; taken, those dice join the hit's damage roll.",
    "entry": {
      "hitRider": {
        "damage": "u6ZdgEsZ8pNqL2hz",
        "item": "efa-tarkanan-marauder-aberrant-strike"
      }
    }
  },

  {
    "identifier": "efa-tharashk-hunter-mark-of-tharashk",
    "name": "Mark of Tharashk",
    "page": 85,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Tharashk Hunter",
    "adds": "Hunter rolls with Advantage against the creature it marked, Invisible does not shield that creature from it, and a new mark ends the old one.",
    "entry": {
      "endsWhen": {
        "reused": true
      },
      "knownToOrigin": true,
      "triggers": [
        {
          "on": "preAttackRoll",
          "if": {
            "target.hasEffectFrom": "efa-tharashk-hunter-mark-of-tharashk"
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
    "identifier": "efa-vadalis-heir-lunar-wisp",
    "name": "Lunar Wisp",
    "page": 85,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Vadalis Heir",
    "adds": "A creature struck by the wisp carries an engine mark that makes it glow dimly for 10 ft and suspends any invisibility it has; the mark drops when the heir's following turn is over.",
    "entry": {
      "effectEnds": {
        "mark:efa-vadalis-heir-lunar-wisp": "casterTurnEnd"
      },
      "light": {
        "on": "effect",
        "dim": 10,
        "units": "ft"
      },
      "revealsInvisible": true,
      "triggers": [
        {
          "on": "hit",
          "do": [
            {
              "type": "mark",
              "mark": "efa-vadalis-heir-lunar-wisp",
              "label": "Marque.LunarWisp",
              "seconds": 12
            }
          ]
        }
      ]
    }
  },

  {
    "identifier": "efa-vadalis-heir-spur-beast",
    "name": "Spur Beast",
    "page": 85,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Vadalis Heir",
    "adds": "Using the feature on a Beast records an order in its turn budget: its next weapon attack during this turn is paid with its Reaction rather than an action; a non-Beast target raises a type warning.",
    "entry": {
      "commandStrike": {
        "activity": "qQU6m36m5S6FPTIn"
      },
      "targets": {
        "types": [
          "beast"
        ]
      }
    }
  },

  {
    "identifier": "efa-vulkoori-venom-priest-intensify-poison",
    "name": "Intensify Poison",
    "page": 98,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Vulkoori Venom Priest",
    "adds": "Inside the priest's area only creatures currently Poisoned take the poison damage; every other creature caught in it is left unaffected.",
    "entry": {
      "targets": {
        "unaffectedIf": {
          "not": {
            "target.hasStatus": "poisoned"
          }
        }
      }
    }
  },

  {
    "identifier": "lethargy-resilience",
    "name": "Lethargy Resilience",
    "page": 36,
    "kind": "species",
    "status": "played",
    "handledIn": "table",
    "origin": "Khoravar",
    "adds": "A failed engine-resolved save whose effect would make the bearer Unconscious, or keep it so, is offered as a success, paid with the trait's use.",
    "entry": {
      "rollBonus": {
        "activity": "oKnBduKxskIea7te",
        "on": [
          "save"
        ],
        "statuses": [
          "unconscious"
        ],
        "succeed": true
      }
    }
  },

  {
    "identifier": "construct-resilience",
    "name": "Construct Resilience",
    "page": 38,
    "kind": "species",
    "status": "played",
    "handledIn": "table",
    "origin": "Warforged",
    "adds": "The bearer rolls with Advantage a saving throw against anything that would give the Poisoned condition.",
    "entry": {
      "saveAdvantage": [
        "poisoned"
      ]
    }
  },

  {
    "identifier": "homunculus-servant",
    "name": "Homunculus Servant",
    "page": 21,
    "kind": "spell",
    "status": "played",
    "handledIn": "table",
    "adds": "The homunculus joins a running combat right after its caster, and casting again removes the earlier one.",
    "entry": {
      "summon": {
        "initiative": "after",
        "replaces": true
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
