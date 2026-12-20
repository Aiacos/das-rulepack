// Generated from registry/xmm.json by npm run build:rules — do not edit.
import { book } from "../book.mjs";

export const BOOK = "XMM";

export const RULES = book(BOOK, [
  {
    "identifier": "xmm-aboleth-mucus-cloud",
    "name": "Mucus Cloud",
    "page": 12,
    "kind": "monster",
    "status": "validated",
    "handledIn": "table",
    "origin": "Aboleth",
    "adds": "Creatures next to the aboleth save against the curse when its turn ends.",
    "entry": {
      "emanation": {
        "on": "ownTurnEnd",
        "activity": "clFFG8uDBSFzxIo8"
      }
    },
    "uncovered": [
      {
        "origin": "ddb-importer",
        "because": "DDB Importer monster features: world ids and generic identifiers"
      }
    ],
    "partial": {
      "healing-block": 1,
      "out-of-combat": 2,
      "trigger-filter": 1
    }
  },

  {
    "identifier": "xmm-abominable-yeti-fear-of-fire",
    "name": "Fear of Fire",
    "page": 340,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Abominable Yeti",
    "adds": "Fire damage taken puts the trait's effect on the yeti, filled with Disadvantage on its attacks and checks, ending when its next turn ends.",
    "entry": {
      "effectChanges": {
        "DlLIQcFMyuDN66X0": [
          {
            "key": "system.abilities.str.attack.roll.mode",
            "type": "add",
            "value": "-1"
          },
          {
            "key": "system.abilities.str.check.roll.mode",
            "type": "add",
            "value": "-1"
          },
          {
            "key": "system.abilities.dex.attack.roll.mode",
            "type": "add",
            "value": "-1"
          },
          {
            "key": "system.abilities.dex.check.roll.mode",
            "type": "add",
            "value": "-1"
          },
          {
            "key": "system.abilities.con.attack.roll.mode",
            "type": "add",
            "value": "-1"
          },
          {
            "key": "system.abilities.con.check.roll.mode",
            "type": "add",
            "value": "-1"
          },
          {
            "key": "system.abilities.int.attack.roll.mode",
            "type": "add",
            "value": "-1"
          },
          {
            "key": "system.abilities.int.check.roll.mode",
            "type": "add",
            "value": "-1"
          },
          {
            "key": "system.abilities.wis.attack.roll.mode",
            "type": "add",
            "value": "-1"
          },
          {
            "key": "system.abilities.wis.check.roll.mode",
            "type": "add",
            "value": "-1"
          },
          {
            "key": "system.abilities.cha.attack.roll.mode",
            "type": "add",
            "value": "-1"
          },
          {
            "key": "system.abilities.cha.check.roll.mode",
            "type": "add",
            "value": "-1"
          }
        ]
      },
      "effectEnds": {
        "DlLIQcFMyuDN66X0": "bearerTurnEnd"
      },
      "onDamageTaken": {
        "types": [
          "fire"
        ],
        "effect": "DlLIQcFMyuDN66X0"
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
    "identifier": "xmm-adult-brass-dragon-blazing-light",
    "name": "Blazing Light",
    "page": 55,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Adult Brass Dragon",
    "adds": "After the legendary use, the next spell up to level 3 the dragon casts that turn needs no slot and no action, so the out-of-turn cast raises no budget issue.",
    "entry": {
      "freeCast": {
        "activity": "nDYA7LhyZoOMrX6k",
        "maxLevel": 3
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
    "identifier": "xmm-adult-copper-dragon-giggling-magic",
    "name": "Giggling Magic",
    "page": 79,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Adult Copper Dragon",
    "adds": "A failed save now places the item's d6 penalty effect on the target, lasting until the end of the target's next turn.",
    "entry": {
      "choice": {
        "pool": {
          "Ttrajc4RC5Ut7pkj": [
            "kJRvXVPZ8vkRrrsa"
          ]
        }
      },
      "effectEnds": {
        "kJRvXVPZ8vkRrrsa": "bearerTurnEnd"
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
    "identifier": "xmm-adult-gold-dragon-banish",
    "name": "Banish",
    "page": 145,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Adult Gold Dragon",
    "adds": "A creature that fails the save is taken off the battlefield until the dragon's next turn starts, then comes back.",
    "entry": {
      "banishes": [
        "u5H85me3idut0t3u"
      ]
    },
    "uncovered": [
      {
        "origin": "ddb-importer",
        "because": "DDB Importer monster features: world ids and generic identifiers"
      }
    ]
  },

  {
    "identifier": "xmm-air-elemental-whirlwind",
    "name": "Whirlwind",
    "page": 13,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Air Elemental",
    "adds": "A failed save also shoves the target 20 feet away from the elemental; a success halves the damage.",
    "entry": {
      "saveDamage": {
        "GQzr4EMMm6kkZVdC": "half"
      },
      "triggers": [
        {
          "on": "failedSave",
          "do": [
            {
              "type": "move",
              "mode": "push",
              "distance": 20,
              "units": "ft"
            }
          ]
        }
      ]
    },
    "replaces": [
      "triggers"
    ],
    "partial": {
      "target-size": 1
    }
  },

  {
    "identifier": "xmm-ancient-black-dragon-cloud-of-insects",
    "name": "Cloud of Insects",
    "page": 40,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Ancient Black Dragon",
    "adds": "The effect of the failed save gives its Disadvantage on rolls to keep Concentration, and lasts through the target's next turn.",
    "entry": {
      "effectChanges": {
        "owuEyJBslYKvxqeX": [
          {
            "key": "system.attributes.concentration.roll.mode",
            "type": "add",
            "value": "-1"
          }
        ]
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
    "identifier": "xmm-ancient-brass-dragon-sleep-breath",
    "name": "Sleep Breath",
    "page": 56,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Ancient Brass Dragon",
    "adds": "The sleep lasts ten minutes rather than the item's one, and a neighbour can spend its action to wake the sleeper.",
    "entry": {
      "actionEnds": {
        "eiPsvHBjVi4pRHqJ": {
          "by": "other",
          "verb": "wake"
        }
      },
      "effectDurations": {
        "eiPsvHBjVi4pRHqJ": {
          "seconds": 600
        }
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
    "identifier": "xmm-ancient-copper-dragon-giggling-magic",
    "name": "Giggling Magic",
    "page": 80,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Ancient Copper Dragon",
    "adds": "A failed Charisma save now places the Giggling effect, with a d8 penalty in place of the data's d6, kept until the bearer's following turn is over.",
    "entry": {
      "choice": {
        "pool": {
          "Ttrajc4RC5Ut7pkj": [
            "3W5EIHf9CRJQ3NyK"
          ]
        }
      },
      "effectChanges": {
        "3W5EIHf9CRJQ3NyK": [
          {
            "key": "system.bonuses.abilities.check",
            "type": "add",
            "value": "-1d8",
            "replace": true
          },
          {
            "key": "system.bonuses.msak.attack",
            "type": "add",
            "value": "-1d8",
            "replace": true
          },
          {
            "key": "system.bonuses.mwak.attack",
            "type": "add",
            "value": "-1d8",
            "replace": true
          },
          {
            "key": "system.bonuses.rsak.attack",
            "type": "add",
            "value": "-1d8",
            "replace": true
          },
          {
            "key": "system.bonuses.rwak.attack",
            "type": "add",
            "value": "-1d8",
            "replace": true
          }
        ]
      },
      "effectEnds": {
        "3W5EIHf9CRJQ3NyK": "bearerTurnEnd"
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
    "identifier": "xmm-ancient-gold-dragon-banish",
    "name": "Banish",
    "page": 146,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Ancient Gold Dragon",
    "adds": "A creature that fails the save is taken off the battlefield until the dragon's next turn starts, then comes back.",
    "entry": {
      "banishes": [
        "u5H85me3idut0t3u"
      ]
    },
    "uncovered": [
      {
        "origin": "ddb-importer",
        "because": "DDB Importer monster features: world ids and generic identifiers"
      }
    ]
  },

  {
    "identifier": "xmm-animal-lord-animal-spirit",
    "name": "Animal Spirit",
    "page": 15,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Animal Lord",
    "adds": "Asks which single rider goes on, gives the lord Advantage against its marked prey, gives the swarm rider Disadvantage on attacks and checks, and times each rider end.",
    "entry": {
      "choice": {
        "effects": "one"
      },
      "effectChanges": {
        "EaYfvxJPLJ2Ko434": [
          {
            "key": "system.abilities.str.attack.roll.mode",
            "type": "add",
            "value": "-1"
          },
          {
            "key": "system.abilities.str.check.roll.mode",
            "type": "add",
            "value": "-1"
          },
          {
            "key": "system.abilities.dex.attack.roll.mode",
            "type": "add",
            "value": "-1"
          },
          {
            "key": "system.abilities.dex.check.roll.mode",
            "type": "add",
            "value": "-1"
          },
          {
            "key": "system.abilities.con.attack.roll.mode",
            "type": "add",
            "value": "-1"
          },
          {
            "key": "system.abilities.con.check.roll.mode",
            "type": "add",
            "value": "-1"
          },
          {
            "key": "system.abilities.int.attack.roll.mode",
            "type": "add",
            "value": "-1"
          },
          {
            "key": "system.abilities.int.check.roll.mode",
            "type": "add",
            "value": "-1"
          },
          {
            "key": "system.abilities.wis.attack.roll.mode",
            "type": "add",
            "value": "-1"
          },
          {
            "key": "system.abilities.wis.check.roll.mode",
            "type": "add",
            "value": "-1"
          },
          {
            "key": "system.abilities.cha.attack.roll.mode",
            "type": "add",
            "value": "-1"
          },
          {
            "key": "system.abilities.cha.check.roll.mode",
            "type": "add",
            "value": "-1"
          }
        ]
      },
      "effectEnds": {
        "ERS5n6nHszCnoySl": "casterTurnStart",
        "EaYfvxJPLJ2Ko434": "bearerTurnEnd"
      },
      "triggers": [
        {
          "on": "preAttackRoll",
          "via": "effect",
          "fromEffect": "ERS5n6nHszCnoySl",
          "if": {
            "target.hasEffectFrom": {
              "item": "xmm-animal-lord-animal-spirit",
              "effect": "ERS5n6nHszCnoySl"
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
    "identifier": "xmm-animated-rug-of-smothering-smother",
    "name": "Smother",
    "page": 17,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Animated Rug of Smothering",
    "adds": "The rug holds a single victim: smothering a new creature releases the earlier one, its blinding and restraint ending with the hold.",
    "entry": {
      "grapples": {
        "one": true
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
    "identifier": "xmm-arch-hag-witch-strike",
    "name": "Witch Strike",
    "page": 21,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Arch-hag",
    "adds": "Witch Strike now spares any designated creature that carries none of this hag's three curses (Crackling Wave, Tongue Twister, Spiteful Escape).",
    "entry": {
      "targets": {
        "unaffectedIf": {
          "not": {
            "any": [
              {
                "target.hasEffectFrom": "crackling-wave"
              },
              {
                "target.hasEffectFrom": "xmm-arch-hag-crackling-wave"
              },
              {
                "target.hasEffectFrom": "tongue-twister"
              },
              {
                "target.hasEffectFrom": "xmm-arch-hag-tongue-twister"
              },
              {
                "target.hasEffectFrom": "spiteful-escape"
              },
              {
                "target.hasEffectFrom": "xmm-arch-hag-spiteful-escape"
              }
            ]
          }
        }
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
    "identifier": "xmm-arch-hag-spiteful-escape",
    "name": "Spiteful Escape",
    "page": 21,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Arch-hag",
    "adds": "The curse the escape leaves behind now imposes Disadvantage on every ability check and saving throw of each creature it lands on.",
    "entry": {
      "effectChanges": {
        "WP7LXEByRHwDlUE8": [
          {
            "key": "system.abilities.str.check.roll.mode",
            "type": "add",
            "value": "-1"
          },
          {
            "key": "system.abilities.str.save.roll.mode",
            "type": "add",
            "value": "-1"
          },
          {
            "key": "system.abilities.dex.check.roll.mode",
            "type": "add",
            "value": "-1"
          },
          {
            "key": "system.abilities.dex.save.roll.mode",
            "type": "add",
            "value": "-1"
          },
          {
            "key": "system.abilities.con.check.roll.mode",
            "type": "add",
            "value": "-1"
          },
          {
            "key": "system.abilities.con.save.roll.mode",
            "type": "add",
            "value": "-1"
          },
          {
            "key": "system.abilities.int.check.roll.mode",
            "type": "add",
            "value": "-1"
          },
          {
            "key": "system.abilities.int.save.roll.mode",
            "type": "add",
            "value": "-1"
          },
          {
            "key": "system.abilities.wis.check.roll.mode",
            "type": "add",
            "value": "-1"
          },
          {
            "key": "system.abilities.wis.save.roll.mode",
            "type": "add",
            "value": "-1"
          },
          {
            "key": "system.abilities.cha.check.roll.mode",
            "type": "add",
            "value": "-1"
          },
          {
            "key": "system.abilities.cha.save.roll.mode",
            "type": "add",
            "value": "-1"
          }
        ]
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
    "identifier": "xmm-arch-hag-tongue-twister",
    "name": "Tongue Twister",
    "page": 21,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Arch-hag",
    "adds": "A creature under this curse fails every spell that needs a Verbal component; the curse lasts through its next turn.",
    "entry": {
      "effectEnds": {
        "OkNZyIHwZr7dfnSZ": "bearerTurnEnd"
      },
      "spellFailure": {
        "chance": 100,
        "component": "vocal"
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
    "identifier": "xmm-balor-lightning-blade",
    "name": "Lightning Blade",
    "page": 26,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Balor",
    "adds": "A landed blade leaves an engine mark on the target that bars its Reactions; the mark falls away when the balor's next turn begins.",
    "entry": {
      "effectEnds": {
        "mark:xmm-balor-lightning-blade": "casterTurnStart"
      },
      "noReactions": true,
      "triggers": [
        {
          "on": "hit",
          "do": [
            {
              "type": "mark",
              "mark": "xmm-balor-lightning-blade",
              "label": "Lecture.Mecanique.restrictions",
              "seconds": 6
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
    ]
  },

  {
    "identifier": "xmm-bandit-crime-lord-deadly-aim",
    "name": "Deadly Aim",
    "page": 28,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Bandit Crime Lord",
    "adds": "Using the bonus action leaves a mark on the crime lord that gives Advantage to its first attack roll, spent by that roll and gone at the end of the turn.",
    "entry": {
      "trace": {
        "activity": "oI8gFVB2khxtZ9Mg",
        "show": true
      },
      "triggers": [
        {
          "on": "preAttackRoll",
          "via": "effect",
          "if": {
            "any": [
              {
                "source.hasEffect": "deadly-aim"
              },
              {
                "source.hasEffect": "xmm-bandit-crime-lord-deadly-aim"
              }
            ]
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
          "on": "endOfTurn",
          "via": "effect",
          "do": [
            {
              "type": "remove",
              "currentTurn": true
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
    ]
  },

  {
    "identifier": "xmm-banshee-deathly-wail",
    "name": "Deathly Wail",
    "page": 29,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Banshee",
    "adds": "A Deafened creature in the area is left out of the wail, beside the Constructs and Undead the engine already spares.",
    "entry": {
      "targets": {
        "unaffectedIf": {
          "any": [
            {
              "target.creatureType": "construct"
            },
            {
              "target.creatureType": "undead"
            },
            {
              "target.hasStatus": "deafened"
            }
          ]
        }
      }
    },
    "replaces": [
      "targets"
    ],
    "uncovered": [
      {
        "origin": "ddb-importer",
        "because": "DDB Importer monster features: world ids and generic identifiers"
      }
    ]
  },

  {
    "identifier": "xmm-bearded-devil-infernal-glaive",
    "name": "Infernal Glaive",
    "page": 33,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Bearded Devil",
    "adds": "A failed Con save after a glaive hit leaves an engine wound mark (one minute) on a creature not already wounded; at each start of its turn the bearer takes the item's 1d10 wound activity.",
    "entry": {
      "triggers": [
        {
          "on": "failedSave",
          "if": {
            "not": {
              "target.hasMark": "xmm-bearded-devil-infernal-wound"
            }
          },
          "do": [
            {
              "type": "mark",
              "mark": "xmm-bearded-devil-infernal-wound",
              "label": "Lecture.Mecanique.turnDamage",
              "seconds": 60
            }
          ]
        },
        {
          "on": "startOfTurn",
          "via": "effect",
          "fromMark": "xmm-bearded-devil-infernal-wound",
          "do": [
            {
              "type": "damage",
              "to": "bearer",
              "activity": "IS4utGV80LpDrjvt"
            }
          ]
        }
      ]
    },
    "replaces": [
      "triggers"
    ],
    "uncovered": [
      {
        "origin": "ddb-importer",
        "because": "DDB Importer monster features: world ids and generic identifiers"
      }
    ]
  },

  {
    "identifier": "xmm-black-pudding-dissolving-pseudopod",
    "name": "Dissolving Pseudopod",
    "page": 42,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Black Pudding",
    "adds": "The armor penalty is placed only on a target that wears armor.",
    "entry": {
      "effectsIf": {
        "target.wearsArmor": true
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
    "identifier": "xmm-black-pudding-split",
    "name": "Split",
    "page": 42,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Black Pudding",
    "adds": "Offers the Split reaction also the moment the pudding drops to half its hit points, beside the damage-type window the engine reads from the text.",
    "entry": {
      "triggers": [
        {
          "on": "isDamaged",
          "if": {
            "damage.hasType": [
              "lightning",
              "slashing"
            ]
          },
          "do": [
            {
              "type": "use",
              "activity": "zoXFSgzmWq8frUjI"
            }
          ]
        },
        {
          "on": "becomesBloodied",
          "do": [
            {
              "type": "use",
              "activity": "zoXFSgzmWq8frUjI"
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
    ]
  },

  {
    "identifier": "xmm-blob-of-annihilation-decay",
    "name": "Decay",
    "page": 47,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Blob of Annihilation",
    "adds": "Only creatures carrying the swallow effect of this blob's own Engulf are hurt; any other creature aimed at is left untouched.",
    "entry": {
      "targets": {
        "unaffectedIf": {
          "not": {
            "target.hasEffectFrom": "engulf"
          }
        }
      }
    }
  },

  {
    "identifier": "xmm-bugbear-stalker-abduct",
    "name": "Abduct",
    "page": 62,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Bugbear Stalker",
    "adds": "The creature moves a creature it is grappling, whatever its size, at no extra cost of movement.",
    "entry": {
      "grappleSize": {
        "dragFree": 5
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
    "identifier": "xmm-bugbear-warrior-abduct",
    "name": "Abduct",
    "page": 62,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Bugbear Warrior",
    "adds": "The creature moves a creature it is grappling, whatever its size, at no extra cost of movement.",
    "entry": {
      "grappleSize": {
        "dragFree": 5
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
    "identifier": "xmm-bulette-pup-leap",
    "name": "Leap",
    "page": 63,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Bulette Pup",
    "adds": "Once on each of its turns the creature may jump up to 30 feet for 10 feet of movement, whatever its Strength.",
    "entry": {
      "jump": {
        "fixed": {
          "distance": 30,
          "cost": 10
        }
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
    "identifier": "xmm-bulette-leap",
    "name": "Leap",
    "page": 63,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Bulette",
    "adds": "Once on each of its turns the creature may jump up to 30 feet for 10 feet of movement, whatever its Strength.",
    "entry": {
      "jump": {
        "fixed": {
          "distance": 30,
          "cost": 10
        }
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
    "identifier": "xmm-bullywug-bog-sage-leap",
    "name": "Leap",
    "page": 64,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Bullywug Bog Sage",
    "adds": "Once on each of its turns the creature may jump up to 30 feet for 10 feet of movement, whatever its Strength.",
    "entry": {
      "jump": {
        "fixed": {
          "distance": 30,
          "cost": 10
        }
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
    "identifier": "xmm-bullywug-warrior-leap",
    "name": "Leap",
    "page": 64,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Bullywug Warrior",
    "adds": "Once on each of its turns the creature may jump up to 30 feet for 10 feet of movement, whatever its Strength.",
    "entry": {
      "jump": {
        "fixed": {
          "distance": 30,
          "cost": 10
        }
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
    "identifier": "xmm-chain-devil-unnerving-gaze",
    "name": "Unnerving Gaze",
    "page": 68,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Chain Devil",
    "adds": "The fear ends at the end of the turn it was imposed in.",
    "entry": {
      "effectEnds": {
        "BheOE4RU2wcG94yl": "currentTurnEnd"
      }
    },
    "uncovered": [
      {
        "origin": "ddb-importer",
        "because": "DDB Importer monster features: world ids and generic identifiers"
      }
    ],
    "partial": {
      "immunity-after-save": 1,
      "table-ruling": 1
    }
  },

  {
    "identifier": "xmm-clay-golem-hasten",
    "name": "Hasten",
    "page": 72,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Clay Golem",
    "adds": "After using it, the golem's movement provokes no opportunity attacks.",
    "entry": {
      "noOpportunity": "afterUse"
    },
    "uncovered": [
      {
        "origin": "ddb-importer",
        "because": "DDB Importer monster features: world ids and generic identifiers"
      }
    ],
    "partial": {
      "no-key": 1
    }
  },

  {
    "identifier": "xmm-cloaker-attach",
    "name": "Attach",
    "page": 73,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Cloaker",
    "adds": "The attached creature can spend its action on a DC 14 Strength (Athletics) check to remove the cloaker's Blinded attachment.",
    "entry": {
      "actionEnds": {
        "m1rBdxxAM8FGk5gI": {
          "by": "bearer",
          "roll": "check"
        }
      },
      "escapeCheck": {
        "ability": "str",
        "skill": "ath",
        "dc": 14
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
    "identifier": "xmm-couatl-constrict",
    "name": "Constrict",
    "page": 82,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Couatl",
    "adds": "A creature larger than Medium is left unaffected by the constriction: no save, no damage, no grapple.",
    "entry": {
      "targets": {
        "unaffectedIf": {
          "not": {
            "target.sizeAtMost": "med"
          }
        }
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
    "identifier": "xmm-cyclops-oracle-portent",
    "name": "Portent",
    "page": 88,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Cyclops Oracle",
    "adds": "After a missed attack, failed save or check by the oracle or a creature it sees, offers its reaction die; the higher d20 stands.",
    "entry": {
      "rollBonus": {
        "activity": "4pPRsHy9QaQvVgqt",
        "on": [
          "attack",
          "save",
          "check"
        ],
        "luck": true,
        "others": {
          "range": 300,
          "units": "ft"
        }
      }
    }
  },

  {
    "identifier": "xmm-darkmantle-crush",
    "name": "Crush",
    "page": 90,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Darkmantle",
    "adds": "The covered creature can spend its action on a DC 13 Strength (Athletics) check to pull the darkmantle off, removing the Blinded and suffocating effect.",
    "entry": {
      "actionEnds": {
        "xoOyjbkZSz44HMbD": {
          "by": "bearer",
          "roll": "check"
        }
      },
      "escapeCheck": {
        "ability": "str",
        "skill": "ath",
        "dc": 13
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
    "identifier": "xmm-darkmantle-darkness-aura",
    "name": "Darkness Aura",
    "page": 90,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Darkmantle",
    "adds": "The aura's zone carries magical darkness of its own radius, which goes when the zone goes.",
    "entry": {
      "light": {
        "on": "area",
        "darkness": true
      }
    },
    "carries": {
      "from": "darkness-aura",
      "keys": [
        "magical"
      ]
    },
    "uncovered": [
      {
        "origin": "ddb-importer",
        "because": "DDB Importer monster features: world ids and generic identifiers"
      }
    ]
  },

  {
    "identifier": "xmm-death-slaad-chaos-blade",
    "name": "Chaos Blade",
    "page": 287,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Death Slaad",
    "adds": "Whichever rolled condition lands ends as the slaad's next turn starts.",
    "entry": {
      "effectEnds": {
        "1vrQDUhLrUP4jRKw": "casterTurnStart",
        "Nx6syaxPX3i62Lja": "casterTurnStart",
        "ccUmT0yvSuG8yECl": "casterTurnStart",
        "Cqw097SSxXrnYYKh": "casterTurnStart"
      }
    }
  },

  {
    "identifier": "xmm-dire-worg-dreadful-howl",
    "name": "Dreadful Howl",
    "page": 335,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Dire Worg",
    "adds": "The fear ends when the worg's following turn begins; a save halves the damage.",
    "entry": {
      "saveDamage": {
        "xToMbcg9i9oSf06f": "half"
      }
    },
    "partial": {
      "no-key": 1
    }
  },

  {
    "identifier": "xmm-dracolich-terrifying-presence",
    "name": "Terrifying Presence",
    "page": 102,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Dracolich",
    "adds": "The fear ends when the target's following turn ends; a save avoids the damage.",
    "entry": {
      "saveDamage": {
        "SVb8yS9ewkeZpP2R": "none"
      }
    },
    "uncovered": [
      {
        "origin": "ddb-importer",
        "because": "DDB Importer monster features: world ids and generic identifiers"
      }
    ],
    "partial": {
      "no-key": 1
    }
  },

  {
    "identifier": "xmm-dracolich-life-suppression",
    "name": "Life Suppression",
    "page": 102,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Dracolich",
    "adds": "Every other creature within the item's 60-foot template of the dracolich carries a marker copy and cannot regain hit points while it stays there.",
    "entry": {
      "aura": {
        "affects": "any",
        "includeSelf": false,
        "changes": [
          {
            "key": "flags.das-rulepack.lifeSuppression",
            "value": "1",
            "type": "override"
          }
        ]
      },
      "blocksHealing": true
    },
    "uncovered": [
      {
        "origin": "ddb-importer",
        "because": "DDB Importer monster features: world ids and generic identifiers"
      }
    ]
  },

  {
    "identifier": "xmm-elemental-cataclysm-cataclysmic-event",
    "name": "Cataclysmic Event",
    "page": 111,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Elemental Cataclysm",
    "adds": "The Freezing Waves speed loss ends when the victim's own next turn ends, instead of lingering after it.",
    "entry": {
      "effectEnds": {
        "YxxqpVEPwR9cjFhe": "bearerTurnEnd"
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
    "identifier": "xmm-elemental-cultist-elemental-claw",
    "name": "Elemental Claw",
    "page": 87,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Elemental Cultist",
    "adds": "When the claw hits a Medium or smaller creature, the cultist may shove it as far as 10 feet directly away, the distance picked in the engine's window.",
    "entry": {
      "triggers": [
        {
          "on": "hit",
          "if": {
            "target.sizeAtMost": "med"
          },
          "do": [
            {
              "type": "move",
              "mode": "push",
              "distance": 10,
              "units": "ft",
              "upTo": true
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
    ]
  },

  {
    "identifier": "xmm-elephant-trample",
    "name": "Trample",
    "page": 353,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Elephant",
    "adds": "A creature that is not Prone is left unaffected by the trample: no save, no damage.",
    "entry": {
      "targets": {
        "unaffectedIf": {
          "not": {
            "target.hasStatus": "prone"
          }
        }
      }
    }
  },

  {
    "identifier": "xmm-empyrean-sacred-weapon",
    "name": "Sacred Weapon",
    "page": 113,
    "kind": "monster",
    "status": "validated",
    "handledIn": "table",
    "origin": "Empyrean",
    "adds": "The stun ends when the user's next turn begins; the extra damage ignores resistance.",
    "entry": {
      "ignoresResistance": {
        "types": [
          "force"
        ],
        "from": [
          "EotF3wFKQQnsLEGX"
        ]
      }
    },
    "carries": {
      "from": "sacred-weapon",
      "keys": [
        "usageLimits"
      ]
    },
    "partial": {
      "no-key": 1,
      "table-ruling": 1
    }
  },

  {
    "identifier": "xmm-ettercap-web-strand",
    "name": "Web Strand",
    "page": 115,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Ettercap",
    "adds": "A creature larger than Large is left unaffected by the web strand: no save, no restraint.",
    "entry": {
      "targets": {
        "unaffectedIf": {
          "not": {
            "target.sizeAtMost": "lg"
          }
        }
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
    "identifier": "xmm-ettin-morningstar",
    "name": "Morningstar",
    "page": 116,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Ettin",
    "adds": "The marker placed by a hit expires when the target's following turn ends.",
    "entry": {
      "effectEnds": {
        "1SUTrOeGym7HuWxB": "bearerTurnEnd"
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
      "use-limit": 1
    }
  },

  {
    "identifier": "xmm-faerie-dragon-youth-euphoria-breath",
    "name": "Euphoria Breath",
    "page": 117,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Faerie Dragon Youth",
    "adds": "The Incapacitated condition lasts until the end of the target's next turn.",
    "entry": {
      "effectEnds": {
        "hv7my3sOURYES70U": "bearerTurnEnd"
      }
    }
  },

  {
    "identifier": "xmm-flumph-stench-spray",
    "name": "Stench Spray",
    "page": 122,
    "kind": "monster",
    "status": "validated",
    "handledIn": "table",
    "origin": "Flumph",
    "adds": "The poison from a failed save lasts 1d4 hours.",
    "entry": {
      "effectDurations": {
        "1eZ97wSzxu4Txtw4": {
          "formula": "1d4",
          "units": "hours"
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
      "no-key": 1,
      "out-of-combat": 1
    }
  },

  {
    "identifier": "xmm-flumph-prone-deficiency",
    "name": "Prone Deficiency",
    "page": 122,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Flumph",
    "adds": "While the trait's Incapacitated effect is on the flumph, it repeats the item's Dexterity save at each of its turn ends; a success removes the effect.",
    "entry": {
      "triggers": [
        {
          "on": "endOfTurn",
          "via": "effect",
          "fromEffect": "SUf1iDoWmclRnYZf",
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
        "origin": "ddb-importer",
        "because": "DDB Importer monster features: world ids and generic identifiers"
      }
    ]
  },

  {
    "identifier": "xmm-frost-giant-war-cry",
    "name": "War Cry",
    "page": 124,
    "kind": "monster",
    "status": "validated",
    "handledIn": "table",
    "origin": "Frost Giant",
    "adds": "The war cry's effect on its recipient ends when the giant's next turn begins.",
    "entry": {
      "effectEnds": {
        "qNmREVJzIbrjEJyb": "casterTurnStart"
      }
    },
    "uncovered": [
      {
        "origin": "ddb-importer",
        "because": "DDB Importer monster features: world ids and generic identifiers"
      }
    ],
    "partial": {
      "no-key": 1
    }
  },

  {
    "identifier": "xmm-galeb-duhr-avalanche-slam",
    "name": "Avalanche Slam",
    "page": 127,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Galeb Duhr",
    "adds": "A hit with the charge variant of the slam knocks a Large or smaller target Prone.",
    "entry": {
      "triggers": [
        {
          "on": "hit",
          "if": {
            "activity.id": "M8ntOH8iSnEUaYhj",
            "target.sizeAtMost": "lg"
          },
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
        "because": "DDB Importer monster features: world ids and generic identifiers"
      }
    ]
  },

  {
    "identifier": "xmm-giant-ape-leap",
    "name": "Leap",
    "page": 354,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Giant Ape",
    "adds": "Once on each of its turns the creature may jump up to 30 feet for 10 feet of movement, whatever its Strength.",
    "entry": {
      "jump": {
        "fixed": {
          "distance": 30,
          "cost": 10
        }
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
    "identifier": "xmm-giant-crocodile-bite",
    "name": "Bite",
    "page": 356,
    "kind": "monster",
    "status": "validated",
    "handledIn": "table",
    "origin": "Giant Crocodile",
    "adds": "A hit grapples and restrains a Large or smaller target, which can break free with a check.",
    "entry": {
      "actionEnds": {
        "sBCqplORWr2DwgKU": {
          "by": "bearer",
          "roll": "check"
        }
      },
      "triggers": [
        {
          "on": "hit",
          "if": {
            "target.sizeAtMost": "lg"
          },
          "do": [
            {
              "type": "status",
              "status": "grappled"
            },
            {
              "type": "status",
              "status": "restrained"
            }
          ]
        }
      ]
    },
    "carries": {
      "from": "bite",
      "keys": [
        "dataFixes",
        "drain"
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
    "identifier": "xmm-giant-hyena-rampage",
    "name": "Rampage",
    "page": 357,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Giant Hyena",
    "adds": "After the hyena damages a foe that carries Bloodied, it is offered the feature for its Bonus Action; using it spends the daily use and grants half its Speed of extra movement.",
    "entry": {
      "movesAfter": {
        "item": "xmm-giant-hyena-rampage",
        "disengage": false
      },
      "triggers": [
        {
          "on": "dealsDamage",
          "free": true,
          "if": {
            "source.hasStatus": "bloodied"
          },
          "do": [
            {
              "type": "use",
              "activity": "BnHr5C9OxhQv8tBC",
              "target": "self",
              "cost": "bonus"
            }
          ]
        }
      ]
    }
  },

  {
    "identifier": "xmm-giant-octopus-tentacles",
    "name": "Tentacles",
    "page": 358,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Giant Octopus",
    "adds": "The octopus holds a single creature at a time: a fresh grapple by its tentacles releases whoever they held before.",
    "entry": {
      "grapples": {
        "one": true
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
    "identifier": "xmm-giant-octopus-ink-cloud",
    "name": "Ink Cloud",
    "page": 358,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Giant Octopus",
    "adds": "The ink zone laid by the reaction blocks sight through it and is removed after one minute of world time.",
    "entry": {
      "obscures": true,
      "zoneLasts": {
        "seconds": 60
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
    "identifier": "xmm-gibbering-mouther-bite",
    "name": "Bite",
    "page": 133,
    "kind": "monster",
    "status": "validated",
    "handledIn": "table",
    "origin": "Gibbering Mouther",
    "adds": "A hit knocks a Medium or smaller target prone.",
    "entry": {
      "triggers": [
        {
          "on": "hit",
          "if": {
            "target.sizeAtMost": "med"
          },
          "do": [
            {
              "type": "status",
              "status": "prone"
            }
          ]
        }
      ]
    },
    "carries": {
      "from": "bite",
      "keys": [
        "dataFixes",
        "drain"
      ]
    },
    "uncovered": [
      {
        "origin": "ddb-importer",
        "because": "DDB Importer monster features: world ids and generic identifiers"
      }
    ],
    "partial": {
      "death-trigger": 1
    }
  },

  {
    "identifier": "xmm-gibbering-mouther-aberrant-ground",
    "name": "Aberrant Ground",
    "page": 133,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Gibbering Mouther",
    "adds": "The zone the feature lays around the creature is Difficult Terrain.",
    "entry": {
      "difficultTerrain": {}
    },
    "uncovered": [
      {
        "origin": "ddb-importer",
        "because": "DDB Importer monster features: world ids and generic identifiers"
      }
    ]
  },

  {
    "identifier": "xmm-gnoll-demoniac-hunger-of-yeenoghu",
    "name": "Hunger of Yeenoghu",
    "page": 141,
    "kind": "monster",
    "status": "validated",
    "handledIn": "table",
    "origin": "Gnoll Demoniac",
    "adds": "A creature entering the dark cube or starting its turn there saves again; the cube is difficult terrain.",
    "entry": {
      "difficultTerrain": {
        "cost": 2
      },
      "triggers": [
        {
          "on": [
            "enter",
            "turnStart"
          ],
          "do": [
            {
              "type": "replay"
            }
          ]
        }
      ]
    },
    "carries": {
      "from": "hunger-of-yeenoghu",
      "keys": [
        "magical"
      ]
    },
    "partial": {
      "no-key": 2
    }
  },

  {
    "identifier": "xmm-gnoll-demoniac-rampage",
    "name": "Rampage",
    "page": 141,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Gnoll Demoniac",
    "adds": "When the gnoll demoniac hurts a foe that carries Bloodied, it is offered the feature on its Bonus Action; taking it spends one daily use and grants half its Speed as extra movement.",
    "entry": {
      "movesAfter": {
        "item": "xmm-gnoll-demoniac-rampage",
        "disengage": false
      },
      "triggers": [
        {
          "on": "dealsDamage",
          "free": true,
          "if": {
            "source.hasStatus": "bloodied"
          },
          "do": [
            {
              "type": "use",
              "activity": "BnHr5C9OxhQv8tBC",
              "target": "self",
              "cost": "bonus"
            }
          ]
        }
      ]
    }
  },

  {
    "identifier": "xmm-gnoll-fang-of-yeenoghu-rampage",
    "name": "Rampage",
    "page": 141,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Gnoll Fang of Yeenoghu",
    "adds": "When the gnoll fang hurts a foe that carries Bloodied, it is offered the feature on its Bonus Action; taking it spends one daily use and grants half its Speed as extra movement.",
    "entry": {
      "movesAfter": {
        "item": "xmm-gnoll-fang-of-yeenoghu-rampage",
        "disengage": false
      },
      "triggers": [
        {
          "on": "dealsDamage",
          "free": true,
          "if": {
            "source.hasStatus": "bloodied"
          },
          "do": [
            {
              "type": "use",
              "activity": "BnHr5C9OxhQv8tBC",
              "target": "self",
              "cost": "bonus"
            }
          ]
        }
      ]
    }
  },

  {
    "identifier": "xmm-gnoll-pack-lord-incite-rampage",
    "name": "Incite Rampage",
    "page": 140,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Gnoll Pack Lord",
    "adds": "Using the action on a targeted creature lets that creature's next weapon attack this turn be paid with its Reaction instead of its action.",
    "entry": {
      "commandStrike": {
        "activity": "KFhSwaFqmCUTBUTF"
      }
    }
  },

  {
    "identifier": "xmm-gnoll-pack-lord-rampage",
    "name": "Rampage",
    "page": 140,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Gnoll Pack Lord",
    "adds": "When the pack lord hurts a foe carrying Bloodied, it is offered the feature on its Bonus Action; taking it spends one of the two daily uses and grants half its Speed as extra movement.",
    "entry": {
      "movesAfter": {
        "item": "xmm-gnoll-pack-lord-rampage",
        "disengage": false
      },
      "triggers": [
        {
          "on": "dealsDamage",
          "free": true,
          "if": {
            "source.hasStatus": "bloodied"
          },
          "do": [
            {
              "type": "use",
              "activity": "BnHr5C9OxhQv8tBC",
              "target": "self",
              "cost": "bonus"
            }
          ]
        }
      ]
    }
  },

  {
    "identifier": "xmm-goblin-hexer-jinx",
    "name": "Jinx",
    "page": 143,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Goblin Hexer",
    "adds": "When a visible attacker hits the hexer, its Reaction forces the attacker's Wisdom save; on a failure the hit is turned into a miss.",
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
              "activity": "02KFzL9fElzyHOIT",
              "target": "source"
            },
            {
              "type": "miss",
              "ifSourceFails": true
            }
          ]
        }
      ]
    },
    "replaces": [
      "triggers"
    ]
  },

  {
    "identifier": "xmm-graveyard-revenant-suffocate",
    "name": "Suffocate",
    "page": 260,
    "kind": "monster",
    "status": "validated",
    "handledIn": "table",
    "origin": "Graveyard Revenant",
    "adds": "The held creature can end the grip, and the choking with it, by winning a check as an action.",
    "entry": {
      "actionEnds": {
        "KwKb78SLVT0vSVHZ": {
          "by": "bearer",
          "roll": "check"
        }
      }
    },
    "partial": {
      "table-ruling": 1,
      "target-size": 1
    }
  },

  {
    "identifier": "xmm-gray-slaad-chaos-claw",
    "name": "Chaos Claw",
    "page": 286,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Gray Slaad",
    "adds": "Whichever condition the hit leaves fades when the slaad begins its next turn.",
    "entry": {
      "effectEnds": {
        "Ev7mKTcyL79IvYBB": "casterTurnStart",
        "GG2jzWkmTiuYWWe3": "casterTurnStart",
        "HH52pF3Z9b4C4iZI": "casterTurnStart",
        "W0SCayTqq4bANpBF": "casterTurnStart"
      }
    },
    "partial": {
      "no-key": 1
    }
  },

  {
    "identifier": "xmm-green-slaad-chaos-staff",
    "name": "Chaos Staff",
    "page": 286,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Green Slaad",
    "adds": "Whichever condition the hit leaves fades when the slaad begins its next turn.",
    "entry": {
      "effectEnds": {
        "9CkIM0lfUxFcSVdQ": "casterTurnStart",
        "DUCZE6k2kWwLpGrC": "casterTurnStart",
        "RwBlO4hYb5kHF0mi": "casterTurnStart",
        "XvK15FUAxn9Piwpm": "casterTurnStart"
      }
    },
    "partial": {
      "no-key": 1
    }
  },

  {
    "identifier": "xmm-grell-abduct",
    "name": "Abduct",
    "page": 157,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Grell",
    "adds": "The creature moves a creature it is grappling, whatever its size, at no extra cost of movement.",
    "entry": {
      "grappleSize": {
        "dragFree": 5
      }
    }
  },

  {
    "identifier": "xmm-gulthias-blight-life-draining-root",
    "name": "Life-Draining Root",
    "page": 45,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Gulthias Blight",
    "adds": "A Gargantuan creature is out of reach of the roots: the use leaves it unaffected, with no save, damage, grapple or drain.",
    "entry": {
      "targets": {
        "unaffectedIf": {
          "not": {
            "target.sizeAtMost": "huge"
          }
        }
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
    "identifier": "xmm-haunting-revenant-invitation",
    "name": "Invitation",
    "page": 260,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Haunting Revenant",
    "adds": "A creature that fails the save is moved into the revenant's space, carried along whenever the revenant moves, and let out when the revenant dies.",
    "entry": {
      "swallow": true
    },
    "uncovered": [
      {
        "origin": "ddb-importer",
        "because": "DDB Importer monster features: world ids and generic identifiers"
      }
    ]
  },

  {
    "identifier": "xmm-haunting-revenant-object-slam",
    "name": "Object Slam",
    "page": 260,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Haunting Revenant",
    "adds": "The slam is rolled with Advantage against a target standing inside the revenant's own space.",
    "entry": {
      "triggers": [
        {
          "on": "preAttackRoll",
          "if": {
            "target.sharesSpaceWithSource": true
          },
          "do": [
            {
              "type": "advantage"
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
    ]
  },

  {
    "identifier": "xmm-haunting-revenant-haunted-zone",
    "name": "Haunted Zone",
    "page": 260,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Haunting Revenant",
    "adds": "When a hostile caster stands in the revenant's own squares, the spell gate offers the trait's Constitution save against that caster, at no Reaction cost; a failed save wastes the spell.",
    "entry": {
      "triggers": [
        {
          "on": "castsSpell",
          "if": {
            "target.sharesSpaceWithSource": true
          },
          "free": true,
          "do": [
            {
              "type": "use",
              "activity": "xmF8v1o2HyVyepb6",
              "target": "source",
              "free": true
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
    ]
  },

  {
    "identifier": "xmm-hook-horror-hook",
    "name": "Hook",
    "page": 173,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Hook Horror",
    "adds": "A hook hit shoves a Large or smaller creature one square away from the hook horror.",
    "entry": {
      "triggers": [
        {
          "on": "hit",
          "if": {
            "activity.id": "HP0PRe5sNXTOzaD1",
            "target.sizeAtMost": "lg"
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
    "uncovered": [
      {
        "origin": "ddb-importer",
        "because": "DDB Importer monster features: world ids and generic identifiers"
      }
    ]
  },

  {
    "identifier": "xmm-horned-devil-infernal-tail",
    "name": "Infernal Tail",
    "page": 174,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Horned Devil",
    "adds": "A failed save gives an unwounded target a one-minute engine mark; while it lasts, each of its turns opens with the item's own 3d6 hit point loss activity.",
    "entry": {
      "triggers": [
        {
          "on": "failedSave",
          "if": {
            "not": {
              "target.hasMark": "xmm-horned-devil-infernal-wound"
            }
          },
          "do": [
            {
              "type": "mark",
              "mark": "xmm-horned-devil-infernal-wound",
              "label": "Lecture.Mecanique.turnDamage",
              "seconds": 60
            }
          ]
        },
        {
          "on": "startOfTurn",
          "via": "effect",
          "fromMark": "xmm-horned-devil-infernal-wound",
          "do": [
            {
              "type": "damage",
              "to": "bearer",
              "activity": "zZfCQ0IeJZCjPLzE"
            }
          ]
        }
      ]
    },
    "replaces": [
      "triggers"
    ],
    "uncovered": [
      {
        "origin": "ddb-importer",
        "because": "DDB Importer monster features: world ids and generic identifiers"
      }
    ]
  },

  {
    "identifier": "xmm-incubus-nightmare",
    "name": "Nightmare",
    "page": 178,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Incubus",
    "adds": "A target at 20 hit points or fewer that fails the save sleeps and takes no damage; above that it takes the damage and does not sleep. Another creature can spend its action to wake the sleeper.",
    "entry": {
      "actionEnds": {
        "Di6rSDXgFkxAGsFE": {
          "by": "other",
          "verb": "wake"
        }
      },
      "hpTiers": [
        {
          "atMost": 20,
          "damage": false
        },
        {
          "effects": []
        }
      ]
    },
    "uncovered": [
      {
        "origin": "ddb-importer",
        "because": "DDB Importer monster features: world ids and generic identifiers"
      }
    ]
  },

  {
    "identifier": "xmm-intellect-devourer-steal-body",
    "name": "Steal Body",
    "page": 179,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Intellect Devourer",
    "adds": "Only an incapacitated Small or Medium humanoid or beast at 10 hit points or less is affected; any other creature gets no save and no effect.",
    "entry": {
      "targets": {
        "types": [
          "humanoid",
          "beast"
        ],
        "unaffectedIf": {
          "any": [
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
            },
            {
              "not": {
                "target.hpAtMost": 10
              }
            },
            {
              "not": {
                "target.sizeAtMost": "med"
              }
            },
            {
              "target.sizeAtMost": "tiny"
            }
          ]
        }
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
    "identifier": "xmm-invisible-stalker-vortex",
    "name": "Vortex",
    "page": 180,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Invisible Stalker",
    "adds": "At the start of each stalker turn every creature it holds takes 2d6 thunder; the held creature also carries Silenced, so the engine refuses its verbal spells until the grapple ends.",
    "entry": {
      "effectStatuses": {
        "fWPQye4Mr7VNbX9J": [
          "silenced"
        ]
      },
      "grappleDamage": {
        "formula": "2d6",
        "damageType": "thunder"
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
    "identifier": "xmm-jackalwere-sleep-gaze",
    "name": "Sleep Gaze",
    "page": 182,
    "kind": "monster",
    "status": "validated",
    "handledIn": "table",
    "origin": "Jackalwere",
    "adds": "Another creature can spend an action to wake the sleeper; the sleep lasts ten minutes.",
    "entry": {
      "actionEnds": {
        "LWfoFnHRORd9HZsh": {
          "by": "other",
          "verb": "wake"
        }
      },
      "effectDurations": {
        "LWfoFnHRORd9HZsh": {
          "seconds": 600
        }
      }
    },
    "partial": {
      "immunity-after-save": 1,
      "no-key": 2
    }
  },

  {
    "identifier": "xmm-juvenile-shadow-dragon-living-shadow",
    "name": "Living Shadow",
    "page": 275,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Juvenile Shadow Dragon",
    "adds": "The trait's resistances turn on only while the juvenile dragon's token stands in dim light or darkness, and off in bright light.",
    "entry": {
      "effectWhile": {
        "boNhrUtzyo91oCNw": {
          "if": {
            "light": [
              "dim",
              "dark"
            ]
          }
        }
      }
    },
    "carries": {
      "from": "living-shadow",
      "keys": [
        "drawsOnEnd",
        "effectEnds",
        "gmAlert",
        "onNatural1"
      ]
    }
  },

  {
    "identifier": "xmm-kraken-fling",
    "name": "Fling",
    "page": 187,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Kraken",
    "adds": "The engine's legality window flags (forceable) a Fling aimed at a creature the kraken is not grappling, or one bigger than Large.",
    "entry": {
      "targets": {
        "requires": {
          "target.grappledBySource": true,
          "target.sizeAtMost": "lg"
        }
      }
    }
  },

  {
    "identifier": "xmm-kraken-toxic-ink",
    "name": "Toxic Ink",
    "page": 187,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Kraken",
    "adds": "The blinding and poisoning end when the kraken's next turn ends.",
    "entry": {
      "effectEnds": {
        "6eeusiffMtDU3C3c": "casterTurnEnd"
      }
    },
    "partial": {
      "no-key": 2,
      "table-ruling": 1
    }
  },

  {
    "identifier": "xmm-lacedon-ghoul-claw",
    "name": "Claw",
    "page": 132,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Lacedon Ghoul",
    "adds": "The paralysis is placed only on a target that is neither an Undead nor an elf.",
    "entry": {
      "effectsIf": {
        "not": {
          "any": [
            {
              "target.creatureType": "undead"
            },
            {
              "target.creatureSubtype": "elf"
            },
            {
              "target.hasFeature": "elf"
            }
          ]
        }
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
    "identifier": "xmm-lizardfolk-sovereign-charge",
    "name": "Charge",
    "page": 197,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Lizardfolk Sovereign",
    "adds": "Used, the feature gives the creature its Speed again for the turn, as a Dash does.",
    "entry": {
      "basicActions": {
        "Y2IncZu5BjB42z7l": "dash"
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
    "identifier": "xmm-magmin-ignited-illumination",
    "name": "Ignited Illumination",
    "page": 200,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Magmin",
    "adds": "Used, the feature sets the creature ablaze: bright light for 10 feet and dim light for 10 more; used again, it puts the light out.",
    "entry": {
      "carriedLight": {
        "bright": 10,
        "dim": 20,
        "units": "ft"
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
    "identifier": "xmm-marilith-constrict",
    "name": "Constrict",
    "page": 204,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Marilith",
    "adds": "A creature bigger than Medium cannot be taken by the tail at all: no save, no damage and no grapple.",
    "entry": {
      "targets": {
        "unaffectedIf": {
          "not": {
            "target.sizeAtMost": "med"
          }
        }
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
    "identifier": "xmm-mimic-pseudopod",
    "name": "Pseudopod",
    "page": 212,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Mimic",
    "adds": "Ability checks made to escape the mimic's grapple are rolled with Disadvantage.",
    "entry": {
      "inescapable": true
    },
    "uncovered": [
      {
        "origin": "ddb-importer",
        "because": "DDB Importer monster features: world ids and generic identifiers"
      }
    ]
  },

  {
    "identifier": "xmm-mimic-adhesive-object-form-only",
    "name": "Adhesive (Object Form Only)",
    "page": 212,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Mimic",
    "adds": "A Gargantuan creature is left out when the mimic's adhesion places its Grappled effect; Huge or smaller ones are held.",
    "entry": {
      "targets": {
        "unaffectedIf": {
          "not": {
            "target.sizeAtMost": "huge"
          }
        }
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
    "identifier": "xmm-myconid-adult-sun-sickness",
    "name": "Sun Sickness",
    "page": 223,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Myconid Adult",
    "adds": "In sunlight the creature has Disadvantage on its attack rolls, ability checks and saving throws.",
    "entry": {
      "rollDisadvantage": {
        "on": [
          "check",
          "save"
        ],
        "if": {
          "self.inSunlight": true
        }
      },
      "triggers": [
        {
          "on": "preAttackRoll",
          "if": {
            "source.inSunlight": true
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
    "identifier": "xmm-myconid-sovereign-sun-sickness",
    "name": "Sun Sickness",
    "page": 223,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Myconid Sovereign",
    "adds": "In sunlight the creature has Disadvantage on its attack rolls, ability checks and saving throws.",
    "entry": {
      "rollDisadvantage": {
        "on": [
          "check",
          "save"
        ],
        "if": {
          "self.inSunlight": true
        }
      },
      "triggers": [
        {
          "on": "preAttackRoll",
          "if": {
            "source.inSunlight": true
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
    "identifier": "xmm-myconid-sprout-sun-sickness",
    "name": "Sun Sickness",
    "page": 222,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Myconid Sprout",
    "adds": "In sunlight the creature has Disadvantage on its attack rolls, ability checks and saving throws.",
    "entry": {
      "rollDisadvantage": {
        "on": [
          "check",
          "save"
        ],
        "if": {
          "self.inSunlight": true
        }
      },
      "triggers": [
        {
          "on": "preAttackRoll",
          "if": {
            "source.inSunlight": true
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
    "identifier": "xmm-ochre-jelly-split",
    "name": "Split",
    "page": 230,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Ochre Jelly",
    "adds": "Offers the jelly's Split reaction also when its hit points first fall to half or less, next to the damage-type window the engine already reads from the text.",
    "entry": {
      "triggers": [
        {
          "on": "isDamaged",
          "if": {
            "damage.hasType": [
              "lightning",
              "slashing"
            ]
          },
          "do": [
            {
              "type": "use",
              "activity": "zoXFSgzmWq8frUjI"
            }
          ]
        },
        {
          "on": "becomesBloodied",
          "do": [
            {
              "type": "use",
              "activity": "zoXFSgzmWq8frUjI"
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
    ]
  },

  {
    "identifier": "xmm-octopus-ink-cloud",
    "name": "Ink Cloud",
    "page": 365,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Octopus",
    "adds": "The octopus is offered its reaction as soon as an adjacent foe finishes a turn.",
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
              "activity": "1MiIPcVuCpfgBIkS"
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
    ]
  },

  {
    "identifier": "xmm-phase-spider-bite",
    "name": "Bite",
    "page": 239,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Phase Spider",
    "adds": "The poison is placed only on a target the bite reduces to 0 hit points, and that target is stable.",
    "entry": {
      "effectsIf": {
        "target.atZero": true
      },
      "stableAtZero": true
    },
    "carries": {
      "from": "bite",
      "keys": [
        "dataFixes",
        "drain"
      ]
    },
    "uncovered": [
      {
        "origin": "ddb-importer",
        "because": "DDB Importer monster features: world ids and generic identifiers"
      }
    ]
  },

  {
    "identifier": "xmm-piercer-drop",
    "name": "Drop",
    "page": 240,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Piercer",
    "adds": "A creature that passes the Dexterity save against the falling piercer takes no damage at all.",
    "entry": {
      "saveDamage": {
        "yaKOcl4gDETLWHTE": "none"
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
    "identifier": "xmm-pixie-wonderbringer-faerie-dust",
    "name": "Faerie Dust",
    "page": 244,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Pixie Wonderbringer",
    "adds": "Whichever of the two conditions lands on a hit now drops off as soon as the wonderbringer begins its following turn.",
    "entry": {
      "effectEnds": {
        "CfdgxlE2FD4F1rL6": "casterTurnStart",
        "IYnaRAbPSikYHp99": "casterTurnStart"
      }
    }
  },

  {
    "identifier": "xmm-pixie-faerie-dust",
    "name": "Faerie Dust",
    "page": 244,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Pixie",
    "adds": "Whichever of the two conditions lands on a hit now drops off as soon as the pixie begins its following turn.",
    "entry": {
      "effectEnds": {
        "CfdgxlE2FD4F1rL6": "casterTurnStart",
        "IYnaRAbPSikYHp99": "casterTurnStart"
      }
    }
  },

  {
    "identifier": "xmm-poltergeist-telekinetic-thrust",
    "name": "Telekinetic Thrust",
    "page": 246,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Poltergeist",
    "adds": "A failed save also shoves the target 30 feet away from the user.",
    "entry": {
      "saveDamage": {
        "qHeMp7n2VPHtGbDS": "none"
      },
      "triggers": [
        {
          "on": "failedSave",
          "do": [
            {
              "type": "move",
              "mode": "push",
              "distance": 30,
              "units": "ft"
            }
          ]
        }
      ]
    },
    "carries": {
      "from": "telekinetic-thrust",
      "keys": [
        "magical"
      ]
    },
    "uncovered": [
      {
        "origin": "ddb-importer",
        "because": "DDB Importer monster features: world ids and generic identifiers"
      }
    ]
  },

  {
    "identifier": "xmm-psychic-gray-ooze-pseudopod",
    "name": "Pseudopod",
    "page": 151,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Psychic Gray Ooze",
    "adds": "The effect of the hit gives its Disadvantage on Intelligence saves, and lasts through the ooze's next turn.",
    "entry": {
      "effectChanges": {
        "uAcaFivCVfeE0M25": [
          {
            "key": "system.abilities.int.save.roll.mode",
            "type": "add",
            "value": "-1"
          }
        ]
      }
    }
  },

  {
    "identifier": "xmm-red-slaad-injecting-claw",
    "name": "Injecting Claw",
    "page": 285,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Red Slaad",
    "adds": "The curse from the chained save lands only on a Humanoid that does not already carry a curse from this claw.",
    "entry": {
      "effectsIf": {
        "target.creatureType": "humanoid",
        "not": {
          "target.hasEffect": "xmm-red-slaad-injecting-claw"
        }
      }
    }
  },

  {
    "identifier": "xmm-revenant-vow-of-revenge",
    "name": "Vow of Revenge",
    "page": 259,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Revenant",
    "adds": "A new use of the curse activity removes the Cursed effect the revenant placed earlier, so only the newest target stays cursed.",
    "entry": {
      "endsWhen": {
        "reused": true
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
    "identifier": "xmm-roper-tentacle",
    "name": "Tentacle",
    "page": 262,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Roper",
    "adds": "The grappled target is also poisoned for as long as the grapple holds.",
    "entry": {
      "effectStatuses": {
        "KxcWsIHohpNmagLJ": [
          "poisoned"
        ]
      }
    },
    "uncovered": [
      {
        "origin": "ddb-importer",
        "because": "DDB Importer monster features: world ids and generic identifiers"
      }
    ],
    "partial": {
      "no-key": 2,
      "use-limit": 1
    }
  },

  {
    "identifier": "xmm-sahuagin-baron-fiendish-blood",
    "name": "Fiendish Blood",
    "page": 265,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Sahuagin Baron",
    "adds": "The curse placed on a failed save ends at its bearer's rest, and while it lasts the bearer gets nothing from being Invisible.",
    "entry": {
      "effectsExpire": "shortRest",
      "revealsInvisible": true
    },
    "uncovered": [
      {
        "origin": "ddb-importer",
        "because": "DDB Importer monster features: world ids and generic identifiers"
      }
    ]
  },

  {
    "identifier": "xmm-scout-captain-aim",
    "name": "Aim",
    "page": 270,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Scout Captain",
    "adds": "After aiming, the creature's next attack roll of the turn is rolled with Advantage, once; the aim is lost when its turn ends.",
    "entry": {
      "trace": {
        "activity": "MzsKDH0S7g3jTm6M",
        "show": true
      },
      "triggers": [
        {
          "on": "preAttackRoll",
          "via": "effect",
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
          "on": "endOfTurn",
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
        "origin": "ddb-importer",
        "because": "DDB Importer monster features: world ids and generic identifiers"
      }
    ]
  },

  {
    "identifier": "xmm-shadow-demon-light-sensitivity",
    "name": "Light Sensitivity",
    "page": 273,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Shadow Demon",
    "adds": "In bright light the creature has Disadvantage on its ability checks.",
    "entry": {
      "rollDisadvantage": {
        "on": [
          "check"
        ],
        "if": {
          "self.inBrightLight": true
        }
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
    "identifier": "xmm-shadow-dragon-veil-of-shadow",
    "name": "Veil of Shadow",
    "page": 275,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Shadow Dragon",
    "adds": "Using the feature also takes the Hide action for the dragon, as its Shadow Stealth would.",
    "entry": {
      "basicActions": {
        "ODogaJU4TRqxPSNo": "hide"
      }
    }
  },

  {
    "identifier": "xmm-shadow-dragon-living-shadow",
    "name": "Living Shadow",
    "page": 275,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Shadow Dragon",
    "adds": "The trait's Resistance is in force only while the creature stands in dim light or darkness.",
    "entry": {
      "effectWhile": {
        "vWSmU9Sd32bvyapm": {
          "if": {
            "light": [
              "dim",
              "dark"
            ]
          }
        }
      }
    },
    "carries": {
      "from": "living-shadow",
      "keys": [
        "drawsOnEnd",
        "effectEnds",
        "gmAlert",
        "onNatural1"
      ]
    }
  },

  {
    "identifier": "xmm-sphinx-of-secrets-curse-of-the-riddle",
    "name": "Curse of the Riddle",
    "page": 292,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Sphinx of Secrets",
    "adds": "A cursed creature rolls ability checks and attack rolls with Disadvantage, and can spend an action on a check to end the curse.",
    "entry": {
      "actionEnds": {
        "o3kMU2qdbpxqwgk3": {
          "by": "bearer",
          "roll": "check"
        }
      },
      "effectChanges": {
        "o3kMU2qdbpxqwgk3": [
          {
            "key": "system.abilities.str.check.roll.mode",
            "type": "add",
            "value": "-1"
          },
          {
            "key": "system.abilities.dex.check.roll.mode",
            "type": "add",
            "value": "-1"
          },
          {
            "key": "system.abilities.con.check.roll.mode",
            "type": "add",
            "value": "-1"
          },
          {
            "key": "system.abilities.int.check.roll.mode",
            "type": "add",
            "value": "-1"
          },
          {
            "key": "system.abilities.wis.check.roll.mode",
            "type": "add",
            "value": "-1"
          },
          {
            "key": "system.abilities.cha.check.roll.mode",
            "type": "add",
            "value": "-1"
          }
        ]
      },
      "triggers": [
        {
          "on": "preAttackRoll",
          "via": "effect",
          "fromEffect": "o3kMU2qdbpxqwgk3",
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
    "identifier": "xmm-sphinx-of-wonder-burst-of-ingenuity",
    "name": "Burst of Ingenuity",
    "page": 291,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Sphinx of Wonder",
    "adds": "The sphinx is offered a flat +2 for its own checks and failed saves, and for a failed save or check of any creature it sees within 30 ft; its Reaction and a daily use are spent.",
    "entry": {
      "rollBonus": {
        "activity": "AyYipNx3cFaXA0LU",
        "on": [
          "save",
          "check"
        ],
        "formula": "2",
        "others": {
          "range": 30,
          "units": "ft"
        }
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
    "identifier": "xmm-sprite-heart-sight",
    "name": "Heart Sight",
    "page": 298,
    "kind": "monster",
    "status": "validated",
    "handledIn": "table",
    "origin": "Sprite",
    "adds": "Celestial, fiend and undead targets fail the save outright.",
    "entry": {
      "saveAutoFail": {
        "types": [
          "celestial",
          "fiend",
          "undead"
        ]
      }
    },
    "uncovered": [
      {
        "origin": "ddb-importer",
        "because": "DDB Importer monster features: world ids and generic identifiers"
      }
    ],
    "partial": {
      "out-of-combat": 1
    }
  },

  {
    "identifier": "xmm-swarm-of-stirges-swarm-of-proboscises",
    "name": "Swarm of Proboscises",
    "page": 299,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Swarm of Stirges",
    "adds": "The hit grapples only a Medium or smaller target that stands in the swarm's own space.",
    "entry": {
      "effectsIf": {
        "target.sizeAtMost": "med",
        "target.sharesSpaceWithSource": true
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
    "identifier": "xmm-tarrasque-world-shaking-movement",
    "name": "World-Shaking Movement",
    "page": 305,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Tarrasque",
    "adds": "The shock wave knocks Prone only creatures of Medium size or below; Large and bigger ones in the emanation keep standing.",
    "entry": {
      "targets": {
        "unaffectedIf": {
          "not": {
            "target.sizeAtMost": "med"
          }
        }
      }
    }
  },

  {
    "identifier": "xmm-treant-animate-trees",
    "name": "Animate Trees",
    "page": 308,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Treant",
    "adds": "An animated tree acts right after the treant in combat, and stops being animate when the treant dies or after a day.",
    "entry": {
      "summon": {
        "initiative": "after",
        "vanishesWithCaster": true,
        "lasts": {
          "value": 1,
          "units": "day"
        }
      }
    },
    "carries": {
      "from": "animate-trees",
      "keys": [
        "magical"
      ]
    },
    "uncovered": [
      {
        "origin": "ddb-importer",
        "because": "DDB Importer monster features: world ids and generic identifiers"
      }
    ]
  },

  {
    "identifier": "xmm-tree-blight-grasping-root",
    "name": "Grasping Root",
    "page": 44,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Tree Blight",
    "adds": "On a failed save the victim is dragged two squares toward the blight, and while held it takes the root damage as each of its turns begins.",
    "entry": {
      "triggers": [
        {
          "on": "startOfTurn",
          "via": "effect",
          "do": [
            {
              "type": "damage",
              "to": "bearer",
              "activity": "ZfTdvK7PuLzxKtZw"
            }
          ]
        },
        {
          "on": "failedSave",
          "do": [
            {
              "type": "move",
              "mode": "pull",
              "distance": 10,
              "units": "ft"
            }
          ]
        }
      ]
    }
  },

  {
    "identifier": "xmm-triceratops-gore",
    "name": "Gore",
    "page": 372,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Triceratops",
    "adds": "After a straight run of 20 ft or more at a Large or Huge target, a gore hit adds 2d8 piercing and knocks it Prone.",
    "entry": {
      "triggers": [
        {
          "on": "hit",
          "if": {
            "source.chargedFeet": 20,
            "target.sizeAtMost": "huge",
            "not": {
              "target.sizeAtMost": "med"
            }
          },
          "do": [
            {
              "type": "damage",
              "formula": "2d8",
              "damageType": "piercing"
            },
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
        "because": "DDB Importer monster features: world ids and generic identifiers"
      }
    ]
  },

  {
    "identifier": "xmm-ultroloth-hypnotic-gaze",
    "name": "Hypnotic Gaze",
    "page": 311,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Ultroloth",
    "adds": "The stun lasts until the ultroloth begins its next turn; a successful save takes no damage.",
    "entry": {
      "saveDamage": {
        "Sc5RbdImboeEd4zt": "none"
      }
    },
    "partial": {
      "immunity-after-save": 1
    }
  },

  {
    "identifier": "xmm-umber-hulk-confusing-gaze",
    "name": "Confusing Gaze",
    "page": 312,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Umber Hulk",
    "adds": "A creature carrying the gaze's effect has no Bonus Action in its turn budget while the effect lasts.",
    "entry": {
      "noBonus": "gzHNXahLJHrxZ6Wd"
    }
  },

  {
    "identifier": "xmm-vampire-nightbringer-sunlight-hypersensitivity",
    "name": "Sunlight Hypersensitivity",
    "page": 316,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Vampire Nightbringer",
    "adds": "When its turn begins while standing in sunlight, the vampire is hit by the trait's own radiant damage activity.",
    "entry": {
      "triggers": [
        {
          "on": "preAttackRoll",
          "if": {
            "source.inSunlight": true
          },
          "do": [
            {
              "type": "disadvantage"
            }
          ]
        },
        {
          "on": "startOfTurn",
          "if": {
            "self.inSunlight": true
          },
          "do": [
            {
              "type": "damage",
              "to": "self",
              "activity": "rufjkuIgCP6hfvX5"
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
    ]
  },

  {
    "identifier": "xmm-vampire-spawn-bite",
    "name": "Bite",
    "page": 315,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Vampire Spawn",
    "adds": "A creature that is not Grappled, Incapacitated or Restrained is left unaffected by the bite: no save, no damage, no drain.",
    "entry": {
      "targets": {
        "unaffectedIf": {
          "not": {
            "any": [
              {
                "target.hasStatus": "grappled"
              },
              {
                "target.hasStatus": "incapacitated"
              },
              {
                "target.hasStatus": "restrained"
              }
            ]
          }
        }
      }
    },
    "carries": {
      "from": "bite",
      "keys": [
        "dataFixes"
      ]
    },
    "uncovered": [
      {
        "origin": "ddb-importer",
        "because": "DDB Importer monster features: world ids and generic identifiers"
      }
    ]
  },

  {
    "identifier": "xmm-vampire-bite-bat-or-vampire-form-only",
    "name": "Bite (Bat or Vampire Form Only)",
    "page": 317,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Vampire",
    "adds": "The bite's save activity leaves a creature that is not Grappled, Incapacitated or Restrained unaffected: no save, no damage, no drain.",
    "entry": {
      "targets": {
        "unaffectedIf": {
          "activity.id": "ngPzlEI5pVSdBv86",
          "not": {
            "target.hasStatus": [
              "grappled",
              "incapacitated",
              "restrained"
            ]
          }
        }
      }
    },
    "carries": {
      "from": "bite",
      "keys": [
        "dataFixes"
      ]
    },
    "uncovered": [
      {
        "origin": "ddb-importer",
        "because": "DDB Importer monster features: world ids and generic identifiers"
      }
    ]
  },

  {
    "identifier": "xmm-violet-fungus-necrohulk-spore-bomb",
    "name": "Spore Bomb",
    "page": 126,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Violet Fungus Necrohulk",
    "adds": "Half damage on a save; the poison lasts until the necrohulk begins its next turn.",
    "entry": {
      "saveDamage": {
        "cmFbJQhqZiLBF9Ij": "half"
      }
    },
    "uncovered": [
      {
        "origin": "ddb-importer",
        "because": "DDB Importer monster features: world ids and generic identifiers"
      }
    ],
    "partial": {
      "healing-block": 1
    }
  },

  {
    "identifier": "xmm-violet-fungus-necrohulk-absorb-body",
    "name": "Absorb Body",
    "page": 126,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Violet Fungus Necrohulk",
    "adds": "The grafting save spares a creature bigger than Medium or smaller than Small, and the graft effect gives Disadvantage on Constitution saves.",
    "entry": {
      "effectChanges": {
        "Z9dVR5kgA8vzELCo": [
          {
            "key": "system.abilities.con.save.roll.mode",
            "type": "add",
            "value": "-1"
          }
        ]
      },
      "targets": {
        "unaffectedIf": {
          "activity.id": "YqWqaRXxaKFCH6P8",
          "any": [
            {
              "not": {
                "target.sizeAtMost": "med"
              }
            },
            {
              "target.sizeAtMost": "tiny"
            }
          ]
        }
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
    "identifier": "xmm-warrior-commander-greatsword",
    "name": "Greatsword",
    "page": 321,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Warrior Commander",
    "adds": "A creature the sword hits rolls its next attack with Disadvantage, once, until the warrior's next turn starts.",
    "entry": {
      "effectEnds": {
        "DPJJ4qoB0tc83kMg": "casterTurnStart"
      },
      "triggers": [
        {
          "on": "preAttackRoll",
          "via": "effect",
          "fromEffect": "DPJJ4qoB0tc83kMg",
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
    },
    "uncovered": [
      {
        "origin": "ddb-importer",
        "because": "DDB Importer monster features: world ids and generic identifiers"
      }
    ]
  },

  {
    "identifier": "xmm-warrior-commander-counterattack",
    "name": "Counterattack",
    "page": 321,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Warrior Commander",
    "adds": "The +4 to AC of this reaction holds for the triggering attack only, not for the rest of the round.",
    "entry": {
      "forOneAttack": true
    },
    "uncovered": [
      {
        "origin": "ddb-importer",
        "because": "DDB Importer monster features: world ids and generic identifiers"
      }
    ]
  },

  {
    "identifier": "xmm-water-elemental-whelm",
    "name": "Whelm",
    "page": 322,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Water Elemental",
    "adds": "Another creature next to a held victim can spend its action on a Str (Athletics) DC 14 check; on a success the hold effect is removed.",
    "entry": {
      "actionEnds": {
        "rN76liiHkUoMRMJN": {
          "by": "other",
          "roll": "check"
        }
      },
      "escapeCheck": {
        "ability": "str",
        "skill": "ath",
        "dc": 14
      }
    }
  },

  {
    "identifier": "xmm-will-o-wisp-vanish",
    "name": "Vanish",
    "page": 333,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Will-o'-Wisp",
    "adds": "The invisibility placed by this feature also ends right after the wisp uses an activity that imposes a saving throw, as its life-draining bonus action does.",
    "entry": {
      "breaksOn": [
        "attack",
        "forcesSave"
      ]
    },
    "replaces": [
      "breaksOn"
    ],
    "uncovered": [
      {
        "origin": "ddb-importer",
        "because": "DDB Importer monster features: world ids and generic identifiers"
      }
    ]
  },

  {
    "identifier": "xmm-worg-bite",
    "name": "Bite",
    "page": 335,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Worg",
    "adds": "A bite that lands marks its victim; whoever next rolls to attack that creature gets Advantage and uses the mark up, and an unused mark is gone once the worg's turn comes back.",
    "entry": {
      "effectEnds": {
        "mark:xmm-worg-bite": "casterTurnStart"
      },
      "triggers": [
        {
          "on": "hit",
          "do": [
            {
              "type": "mark",
              "mark": "xmm-worg-bite",
              "label": "Marque.MorsureWorg",
              "seconds": 6
            }
          ]
        },
        {
          "on": "preAttackRoll",
          "via": "effect",
          "fromMark": "xmm-worg-bite",
          "if": {
            "target.hasMark": "xmm-worg-bite"
          },
          "do": [
            {
              "type": "advantage"
            },
            {
              "type": "consume",
              "side": "target"
            }
          ]
        }
      ]
    },
    "carries": {
      "from": "bite",
      "keys": [
        "dataFixes",
        "drain"
      ]
    },
    "uncovered": [
      {
        "origin": "ddb-importer",
        "because": "DDB Importer monster features: world ids and generic identifiers"
      }
    ]
  },

  {
    "identifier": "xmm-yeti-fear-of-fire",
    "name": "Fear of Fire",
    "page": 339,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Yeti",
    "adds": "Taking fire damage puts the trait's effect on the yeti, filled with Disadvantage on its attacks and ability checks, and it lasts until its next turn is over.",
    "entry": {
      "effectChanges": {
        "DlLIQcFMyuDN66X0": [
          {
            "key": "system.abilities.str.attack.roll.mode",
            "type": "add",
            "value": "-1"
          },
          {
            "key": "system.abilities.str.check.roll.mode",
            "type": "add",
            "value": "-1"
          },
          {
            "key": "system.abilities.dex.attack.roll.mode",
            "type": "add",
            "value": "-1"
          },
          {
            "key": "system.abilities.dex.check.roll.mode",
            "type": "add",
            "value": "-1"
          },
          {
            "key": "system.abilities.con.attack.roll.mode",
            "type": "add",
            "value": "-1"
          },
          {
            "key": "system.abilities.con.check.roll.mode",
            "type": "add",
            "value": "-1"
          },
          {
            "key": "system.abilities.int.attack.roll.mode",
            "type": "add",
            "value": "-1"
          },
          {
            "key": "system.abilities.int.check.roll.mode",
            "type": "add",
            "value": "-1"
          },
          {
            "key": "system.abilities.wis.attack.roll.mode",
            "type": "add",
            "value": "-1"
          },
          {
            "key": "system.abilities.wis.check.roll.mode",
            "type": "add",
            "value": "-1"
          },
          {
            "key": "system.abilities.cha.attack.roll.mode",
            "type": "add",
            "value": "-1"
          },
          {
            "key": "system.abilities.cha.check.roll.mode",
            "type": "add",
            "value": "-1"
          }
        ]
      },
      "effectEnds": {
        "DlLIQcFMyuDN66X0": "bearerTurnEnd"
      },
      "onDamageTaken": {
        "types": [
          "fire"
        ],
        "effect": "DlLIQcFMyuDN66X0"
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
    "identifier": "xmm-young-brass-dragon-sleep-breath",
    "name": "Sleep Breath",
    "page": 54,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Young Brass Dragon",
    "adds": "A neighbour can spend its action to wake a creature the breath put to sleep.",
    "entry": {
      "actionEnds": {
        "eiPsvHBjVi4pRHqJ": {
          "by": "other",
          "verb": "wake"
        }
      }
    },
    "uncovered": [
      {
        "origin": "ddb-importer",
        "because": "DDB Importer monster features: world ids and generic identifiers"
      }
    ]
  }
]);
