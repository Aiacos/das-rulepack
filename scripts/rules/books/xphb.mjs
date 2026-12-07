// Generated from registry/xphb.json by npm run build:rules — do not edit.
/**
 * Player's Handbook (2024). Class features from subclasses that are not in the SRD, where DAS · Core ships an entry that plays
 * the rule only in part. Each entry here replaces the keys it names (the engine merges a registered table over its own, key by
 * key) and nothing else.
 *
 * The activity ids are those of the official Player's Handbook module — the same ids DAS · Core's own entries cite.
 */
import { book } from "../book.mjs";

export const BOOK = "XPHB";

export const RULES = book(BOOK, [
  // Psychic Veil (Soulknife 13, PHB 2024 p.135): the engine's entry ends the invisibility on any attack roll, so a
  // miss dropped it; the attack roll is taken out of the list. What the engine's "damage" does not cover — an
  // attack that hits and deals damage — is handled by scripts/psychic-veil.mjs.
  {
    "identifier": "psychic-veil",
    "name": "Psychic Veil",
    "page": 135,
    "kind": "feature",
    "status": "played",
    "handledIn": "code",
    "origin": "Soulknife 13",
    "inCore": true,
    "adds": "A missed attack no longer drops the invisibility; an attack that hits and deals damage still does.",
    "code": "scripts/psychic-veil.mjs",
    "entry": {
      "breaksOn": [
        "damage",
        "forcesSave"
      ]
    }
  },

  // Inspiring Smite (Oath of Glory 3, PHB 2024 p.114): the engine's entry splits the Temporary Hit Points evenly;
  // `choose` opens its distribution window instead, so the player divides them.
  {
    "identifier": "inspiring-smite",
    "name": "Inspiring Smite",
    "page": 114,
    "kind": "feature",
    "status": "played",
    "handledIn": "table",
    "origin": "Oath of Glory 3",
    "inCore": true,
    "adds": "The Temporary Hit Points are divided among the chosen creatures as the paladin likes, where the engine splits them evenly.",
    "entry": {
      "healPool": {
        "activities": [
          "oBkPCmC2KsH2WUJp"
        ],
        "temp": true,
        "choose": true
      }
    }
  },

  // Dreadful Strikes (Fey Wanderer 3, PHB 2024 p.124): the extra damage is counted once per turn for each TARGET.
  // The engine can only count per ranger, so its trigger is switched off here and scripts/dreadful-strikes.mjs
  // adds the die itself.
  {
    "identifier": "dreadful-strikes",
    "name": "Dreadful Strikes",
    "page": 124,
    "kind": "feature",
    "status": "played",
    "handledIn": "code",
    "origin": "Fey Wanderer 3",
    "inCore": true,
    "adds": "The extra Psychic die is once per turn for each target, not once per turn for the ranger.",
    "code": "scripts/dreadful-strikes.mjs",
    "entry": {
      "triggers": []
    }
  },

  {
    "identifier": "power-of-the-wilds",
    "name": "Power of the Wilds",
    "page": 55,
    "kind": "feature",
    "status": "played",
    "handledIn": "table",
    "origin": "Wild Heart 14",
    "adds": "The option taken lasts only while the barbarian rages, and a second option in the same Rage is warned against.",
    "entry": {
      "duringRage": {
        "copiesEnd": true,
        "oneOption": true
      }
    }
  },

  {
    "identifier": "rage-of-the-gods",
    "name": "Rage of the Gods",
    "page": 57,
    "kind": "feature",
    "status": "played",
    "handledIn": "table",
    "origin": "Zealot 14",
    "adds": "The divine form can only be taken while the barbarian rages (forceable warning otherwise) and its effect is removed when the barbarian falls to 0 HP.",
    "entry": {
      "usageLimits": {
        "L33U6oEzv0vPpPHj": {
          "whileEffect": "rage"
        }
      },
      "endsWhen": {
        "zeroHp": "bearer"
      }
    }
  },

  {
    "identifier": "inspiring-movement",
    "name": "Inspiring Movement",
    "page": 64,
    "kind": "feature",
    "status": "played",
    "handledIn": "table",
    "origin": "Dance 6",
    "adds": "The bard is offered this reaction as soon as a visible adjacent foe finishes a turn.",
    "entry": {
      "triggers": [
        {
          "on": "enemyTurnEnd",
          "if": {
            "source.nearSelf": {
              "distance": 5,
              "units": "ft"
            },
            "self.seesSource": true
          },
          "do": [
            {
              "type": "use",
              "activity": "dnd5eactivity000"
            }
          ]
        }
      ]
    }
  },

  {
    "identifier": "tandem-footwork",
    "name": "Tandem Footwork",
    "page": 64,
    "kind": "feature",
    "status": "played",
    "handledIn": "table",
    "origin": "Dance 6",
    "adds": "When the bard first gets an Initiative value, the engine offers the item's activity: it spends a Bardic Inspiration use, rolls the die and adds it to the bard's Initiative.",
    "entry": {
      "rollBonus": {
        "activity": "dnd5eactivity000",
        "on": [
          "initiative"
        ]
      }
    }
  },

  {
    "identifier": "unbreakable-majesty",
    "name": "Unbreakable Majesty",
    "page": 66,
    "kind": "feature",
    "status": "played",
    "handledIn": "table",
    "origin": "Glamour 14",
    "adds": "While the presence is on the bard, a hit on the bard offers the Recoil Save to the attacker at no Reaction cost; a failed save turns the hit into a miss; Incapacitated ends the presence.",
    "entry": {
      "endsWhen": {
        "incapacitated": "bearer"
      },
      "triggers": [
        {
          "on": "isHit",
          "free": true,
          "if": {
            "target.hasEffect": "unbreakable-majesty"
          },
          "do": [
            {
              "type": "use",
              "activity": "dnd5eactivity000",
              "target": "source",
              "free": true
            },
            {
              "type": "miss",
              "ifSourceFails": true
            }
          ]
        }
      ]
    }
  },

  {
    "identifier": "battle-magic",
    "name": "Battle Magic",
    "page": 67,
    "kind": "feature",
    "status": "played",
    "handledIn": "table",
    "origin": "Valor 14",
    "adds": "Right after the bard casts a one-action spell on its turn, the feature's Bonus Action is offered; taken, it opens one free weapon attack.",
    "entry": {
      "flurry": {
        "activity": "CDIUzE7hwD60Lwrl",
        "strikes": 1,
        "weapons": true
      },
      "afterCast": {
        "activity": "CDIUzE7hwD60Lwrl",
        "castTime": "action",
        "ownTurn": true
      }
    }
  },

  {
    "identifier": "radiance-of-the-dawn",
    "name": "Radiance of the Dawn",
    "page": 74,
    "kind": "feature",
    "status": "played",
    "handledIn": "table",
    "origin": "Light 3",
    "adds": "The flash dispels the magical darkness its area covers.",
    "entry": {
      "light": {
        "on": "area",
        "dim": 30,
        "units": "ft",
        "dispels": 9
      }
    }
  },

  {
    "identifier": "improved-duplicity",
    "name": "Improved Duplicity",
    "page": 76,
    "kind": "feature",
    "status": "played",
    "handledIn": "table",
    "origin": "Trickery 17",
    "adds": "The cleric's attacks get Advantage against a foe standing next to the Invoke Duplicity illusion, wherever the cleric is.",
    "entry": {
      "triggers": [
        {
          "on": "preAttackRoll",
          "if": {
            "source.summonNearTarget": {
              "item": "invoke-duplicity",
              "distance": 5,
              "units": "ft"
            }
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
    "identifier": "arcane-charge",
    "name": "Arcane Charge",
    "page": 98,
    "kind": "feature",
    "status": "played",
    "handledIn": "table",
    "origin": "Eldritch Knight 15",
    "adds": "Using the feature lets the fighter pick a destination at once and teleports them there, up to 30 feet away.",
    "entry": {
      "teleport": {
        "distance": 30,
        "units": "ft"
      }
    }
  },

  {
    "identifier": "bulwark-of-force",
    "name": "Bulwark of Force",
    "page": 99,
    "kind": "feature",
    "status": "played",
    "handledIn": "table",
    "origin": "Psi Warrior 15",
    "adds": "The cover the feature gives ends at once when the psi warrior who gave it becomes Incapacitated.",
    "entry": {
      "endsWhen": {
        "incapacitated": "caster"
      }
    }
  },

  {
    "identifier": "telekinetic-adept",
    "name": "Psi-Powered Leap",
    "page": 99,
    "kind": "feature",
    "status": "validated",
    "handledIn": "table",
    "origin": "Psi Warrior 7",
    "adds": "The leap's flying speed is removed when the turn it was used in ends.",
    "entry": {
      "effectEnds": {
        "t9khE9NCLLNkSjsn": "currentTurnEnd"
      }
    }
  },

  {
    "identifier": "hand-of-harm",
    "name": "Hand of Harm",
    "page": 104,
    "kind": "feature",
    "status": "played",
    "handledIn": "table",
    "origin": "Mercy 3",
    "adds": "On an Unarmed Strike that hits, the monk is offered the extra Necrotic damage for 1 Focus Point, once per turn.",
    "entry": {
      "hitRider": {
        "pays": "monks-focus",
        "damage": "3LBCmLni9BQUpgcv",
        "unarmed": true,
        "oncePerTurn": true
      }
    }
  },

  {
    "identifier": "cloak-of-shadows",
    "name": "Cloak of Shadows",
    "page": 105,
    "kind": "feature",
    "status": "played",
    "handledIn": "table",
    "origin": "Shadow 17",
    "adds": "The shroud can only be raised in Dim Light or Darkness, and it ends when the monk becomes Incapacitated.",
    "entry": {
      "usageLimits": {
        "PCabpSdfoEUocWya": {
          "light": [
            "dim",
            "dark"
          ]
        }
      },
      "endsWhen": {
        "incapacitated": "bearer"
      }
    }
  },

  {
    "identifier": "shadow-step",
    "name": "Shadow Step",
    "page": 105,
    "kind": "feature",
    "status": "played",
    "handledIn": "table",
    "origin": "Shadow 6",
    "adds": "The teleport is only allowed from and to a space in Dim Light or Darkness, up to 60 feet away.",
    "entry": {
      "teleport": {
        "distance": 60,
        "units": "ft",
        "activity": "Q1ZC1so4EDE9EyV7",
        "maxLight": "dim"
      }
    }
  },

  {
    "identifier": "undying-sentinel",
    "name": "Undying Sentinel",
    "page": 116,
    "kind": "feature",
    "status": "played",
    "handledIn": "table",
    "origin": "Ancients 15",
    "adds": "At 0 Hit Points the paladin is asked whether to rise; the feature then spends its use and heals them.",
    "entry": {
      "atZero": {
        "activity": "bRIROEIDYNYI8XFQ"
      }
    }
  },

  {
    "identifier": "glorious-defense",
    "name": "Glorious Defense",
    "page": 115,
    "kind": "feature",
    "status": "played",
    "handledIn": "table",
    "origin": "Glory 15",
    "adds": "The paladin is offered this reaction on a hit against itself or a seen creature within 10 feet; the attack loses its Charisma modifier.",
    "entry": {
      "triggers": [
        {
          "on": "isHit",
          "do": [
            {
              "type": "use",
              "activity": "PN4GTZbhMC6Qn20K"
            },
            {
              "type": "penalty",
              "formula": "max(1, @abilities.cha.mod)"
            }
          ]
        },
        {
          "on": "allyIsHit",
          "if": {
            "target.nearSelf": {
              "distance": 10,
              "units": "ft"
            },
            "target.isSelf": false,
            "self.seesTarget": true
          },
          "do": [
            {
              "type": "use",
              "activity": "PN4GTZbhMC6Qn20K",
              "target": "target"
            },
            {
              "type": "penalty",
              "formula": "max(1, @abilities.cha.mod)"
            }
          ]
        }
      ]
    }
  },

  {
    "identifier": "relentless-avenger",
    "name": "Relentless Avenger",
    "page": 117,
    "kind": "feature",
    "status": "played",
    "handledIn": "table",
    "origin": "Vengeance 7",
    "adds": "An Opportunity Attack of the paladin that hits puts the feature's Speed 0 effect on the creature hit.",
    "entry": {
      "haltOnReaction": {
        "effect": "RZNe5HYKKOHYjJ3w"
      }
    }
  },

  {
    "identifier": "spell-thief",
    "name": "Spell Thief",
    "page": 133,
    "kind": "feature",
    "status": "played",
    "handledIn": "table",
    "origin": "Arcane Trickster 17",
    "adds": "When a spell attack hits the rogue, its reaction is offered: the caster rolls the feature's Intelligence save, and a failure turns the hit into a miss.",
    "entry": {
      "triggers": [
        {
          "on": "isHit",
          "if": {
            "activity.isSpell": true
          },
          "do": [
            {
              "type": "use",
              "activity": "7I3f9ys0j2gdTnMs",
              "target": "source"
            },
            {
              "type": "miss",
              "ifSourceFails": true
            }
          ]
        }
      ]
    }
  },

  {
    "identifier": "envenom-weapons",
    "name": "Envenom Weapons",
    "page": 134,
    "kind": "feature",
    "status": "validated",
    "handledIn": "table",
    "origin": "Assassin 13",
    "adds": "The envenomed poison damage is dealt through any poison resistance.",
    "entry": {
      "ignoresResistance": {
        "types": [
          "poison"
        ],
        "from": [
          "JCB7zQI08np5YFon"
        ]
      }
    }
  },

  {
    "identifier": "warping-implosion",
    "name": "Warping Implosion",
    "page": 146,
    "kind": "feature",
    "status": "played",
    "handledIn": "table",
    "origin": "Aberrant 18",
    "adds": "Using Implode teleports the sorcerer up to 120 ft, its area stays on the vacated space, foes failing the save are pulled toward it; it costs the action and the use.",
    "entry": {
      "teleport": {
        "activity": "vzZYiRx2QTrcZ2gY",
        "distance": 120,
        "units": "ft",
        "area": "left"
      },
      "usageLimits": {
        "vzZYiRx2QTrcZ2gY": {
          "cost": "action"
        }
      },
      "triggers": [
        {
          "on": "failedSave",
          "if": {
            "activity.id": "vzZYiRx2QTrcZ2gY"
          },
          "do": [
            {
              "type": "move",
              "mode": "pull",
              "distance": 30,
              "units": "ft",
              "toward": "area"
            }
          ]
        }
      ],
      "dataFixes": [
        {
          "path": "system.activities.vzZYiRx2QTrcZ2gY.consumption.targets",
          "from": [],
          "value": [
            {
              "type": "itemUses",
              "value": "1"
            }
          ]
        }
      ]
    }
  },

  {
    "identifier": "tides-of-chaos",
    "name": "Tides of Chaos",
    "page": 149,
    "kind": "feature",
    "status": "played",
    "handledIn": "table",
    "origin": "Wild Magic 3",
    "adds": "Before each of its own attack rolls the holder is offered the feature's use, costing no Reaction, for Advantage; a leveled spell cast with a slot then gives the spent use back.",
    "entry": {
      "triggers": [
        {
          "on": "attacks",
          "free": true,
          "do": [
            {
              "type": "use",
              "activity": "VwxyNnyFJvpQKxmx",
              "target": "self",
              "free": true
            },
            {
              "type": "advantage"
            }
          ]
        }
      ],
      "afterCast": {
        "regain": true,
        "slot": true
      }
    }
  },

  {
    "identifier": "bend-luck",
    "name": "Bend Luck",
    "page": 149,
    "kind": "feature",
    "status": "played",
    "handledIn": "table",
    "origin": "Wild Magic 6",
    "adds": "When a seen attacker hits the sorcerer or another creature, the reaction is offered: paid with a Sorcery Point, a d4 is subtracted and the hit rejudged.",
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
              "activity": "8Q7zyRRAkbJ1D7kl"
            },
            {
              "type": "penalty",
              "formula": "1d4"
            }
          ]
        },
        {
          "on": "allyIsHit",
          "if": {
            "self.seesSource": true,
            "target.isSelf": false
          },
          "do": [
            {
              "type": "use",
              "activity": "8Q7zyRRAkbJ1D7kl"
            },
            {
              "type": "penalty",
              "formula": "1d4"
            }
          ]
        }
      ]
    }
  },

  {
    "identifier": "thought-shield",
    "name": "Thought Shield",
    "page": 163,
    "kind": "feature",
    "status": "played",
    "handledIn": "table",
    "origin": "Great Old One 10",
    "adds": "The bearer resists Psychic damage, and whoever deals it some takes as much as the bearer took.",
    "entry": {
      "grantsResistances": [
        "psychic"
      ],
      "triggers": [
        {
          "on": "isDamaged",
          "via": "effect",
          "if": {
            "damage.hasType": "psychic"
          },
          "do": [
            {
              "type": "damage",
              "to": "source",
              "same": "resisted"
            }
          ]
        }
      ]
    }
  },

  {
    "identifier": "expert-divination",
    "name": "Expert Divination",
    "page": 173,
    "kind": "feature",
    "status": "played",
    "handledIn": "table",
    "origin": "Diviner 6",
    "adds": "After a Divination spell cast from a slot of level 2 or higher, the engine offers the item's slot-refund activity.",
    "entry": {
      "afterCast": {
        "activity": "HZIR8HHHfIskUV5P",
        "school": "div",
        "slot": true,
        "minLevel": 2
      }
    }
  },

  {
    "identifier": "xphb-aberrant-spirit-whispering-aura-mind-flayer-only",
    "name": "Whispering Aura (Mind Flayer Only)",
    "page": 322,
    "kind": "monster",
    "status": "validated",
    "handledIn": "table",
    "origin": "Aberrant Spirit",
    "adds": "At the start of the spirit's turn, nearby creatures make the psychic save.",
    "entry": {
      "emanation": {
        "on": "ownTurnStart",
        "radius": 5,
        "units": "ft"
      }
    },
    "uncovered": [
      {
        "origin": "ddb-importer",
        "because": "DDB Importer monster features: world ids and generic identifiers"
      }
    ],
    "partial": {
      "no-key": 1,
      "trigger-filter": 1
    }
  },

  {
    "identifier": "xphb-beast-of-the-land-beasts-strike",
    "name": "Beast's Strike",
    "page": 123,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Beast of the Land",
    "adds": "The Charge attack knocks a target Prone only when it is Large or smaller; Huge and Gargantuan targets keep standing.",
    "entry": {
      "effectsIf": {
        "any": [
          {
            "target.sizeAtMost": "lg"
          },
          {
            "not": {
              "activity.id": "YDTFH2Wfs5q1HOSu"
            }
          }
        ]
      }
    }
  },

  {
    "identifier": "xphb-construct-spirit-heated-body-metal-only",
    "name": "Heated Body (Metal Only)",
    "page": 324,
    "kind": "monster",
    "status": "validated",
    "handledIn": "table",
    "origin": "Construct Spirit",
    "adds": "A creature landing a melee hit on the spirit takes its fire damage.",
    "entry": {
      "triggers": [
        {
          "on": "isHit",
          "if": {
            "activity.isMelee": true
          },
          "do": [
            {
              "type": "damage",
              "to": "source",
              "activity": "dnd5eactivity000"
            }
          ]
        }
      ]
    },
    "uncovered": [
      {
        "origin": "ddb-importer",
        "because": "DDB Importer monster features: world ids and generic identifiers"
      }
    ],
    "partial": {
      "target-state": 1
    }
  },

  {
    "identifier": "leomunds-tiny-hut",
    "name": "Leomund's Tiny Hut",
    "page": 291,
    "kind": "spell",
    "status": "played",
    "handledIn": "table",
    "adds": "Casting leaves a timed mark on the caster; while it lasts, spells of level 3 or lower cast from outside 10 feet of the caster cannot affect anyone within that radius.",
    "entry": {
      "trace": true,
      "globe": {
        "radius": 10,
        "units": "ft",
        "maxLevel": 3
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
    "identifier": "magic-jar",
    "name": "Magic Jar",
    "page": 294,
    "kind": "spell",
    "status": "played",
    "handledIn": "table",
    "adds": "The casting activity puts the Catatonic effect on the caster with no target picked; while it lasts the caster has Speed 0 and cannot react.",
    "entry": {
      "ranges": {
        "rWrSlmlxvdtAcieq": {
          "units": "self"
        }
      },
      "noReactions": [
        "JUeiirjbzslhBtNL"
      ],
      "effectChanges": {
        "JUeiirjbzslhBtNL": [
          {
            "key": "system.attributes.movement.multiplier",
            "type": "override",
            "value": "0"
          }
        ]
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
