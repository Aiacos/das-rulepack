// Generated from registry/rhw.json by npm run build:rules — do not edit.
import { book } from "../book.mjs";

export const BOOK = "RHW";

export const RULES = book(BOOK, [
  {
    "identifier": "divine-reaper",
    "name": "Divine Reaper",
    "page": null,
    "kind": "feature",
    "status": "played",
    "compendium": {
      "package": "dnd-ravenloft-horrors-within",
      "id": "rhwCSDivineRea8I"
    },
    "handledIn": "table",
    "origin": "Grave Domain 17",
    "adds": "When a hostile creature the cleric sees drops to 0 within 60 feet, Keeper of Souls is offered at no Reaction cost and heals the cleric, spending the feature's single use.",
    "entry": {
      "triggers": [
        {
          "on": "seesDrop",
          "free": true,
          "if": {
            "target.allied": false,
            "source.nearSelf": {
              "distance": 60,
              "units": "ft"
            }
          },
          "do": [
            {
              "type": "use",
              "activity": "pUr8uamxX6DHwfFE",
              "target": "self",
              "free": true
            }
          ]
        }
      ],
      "dataFixes": [
        {
          "path": "system.activities.pUr8uamxX6DHwfFE.consumption.targets",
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
    "identifier": "beasts-of-ill-omen",
    "name": "Beasts of Ill Omen",
    "page": null,
    "kind": "feature",
    "status": "played",
    "compendium": {
      "package": "dnd-ravenloft-horrors-within",
      "id": "rhwSSBeastsofIjA"
    },
    "handledIn": "table",
    "origin": "Shadow Sorcery 6",
    "adds": "A new beast summoned through one of this feature's casts dismisses the beast an earlier cast through that same activity left on the scene.",
    "entry": {
      "summon": {
        "initiative": "after",
        "replaces": true
      }
    }
  },

  {
    "identifier": "soul-trinkets",
    "name": "Soul Trinkets",
    "page": null,
    "kind": "item",
    "status": "played",
    "compendium": {
      "package": "dnd-ravenloft-horrors-within",
      "id": "rhwPRSoulTrinkg0"
    },
    "handledIn": "table",
    "adds": "Right after Sneak Attack damage on the rogue's turn, offers the trinket's necrotic activity against a second creature within 30 ft of the first, spending one trinket.",
    "entry": {
      "afterSneak": {
        "activity": "mikmeE5kQxnQ9IcN",
        "radius": 30,
        "units": "ft"
      }
    }
  },

  {
    "identifier": "wayfarer-spirit",
    "name": "Wayfarer Spirit",
    "page": null,
    "kind": "item",
    "status": "played",
    "compendium": {
      "package": "dnd-ravenloft-horrors-within",
      "id": "rhwCSWayfarerSqp"
    },
    "handledIn": "table",
    "adds": "The speed effect the spirit places is removed as soon as its bearer has no temporary hit points left.",
    "entry": {
      "endsWhen": {
        "tempHpGone": true
      }
    }
  },

  {
    "identifier": "rhw-ankhtepot-hand-of-fate",
    "name": "Hand of Fate",
    "page": 88,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Ankhtepot",
    "adds": "A creature bigger than Large is out of reach of the legendary grip: no save, no force damage.",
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
    "identifier": "rhw-azalin-rex-paralyzing-touch",
    "name": "Paralyzing Touch",
    "page": 62,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Azalin Rex",
    "adds": "The paralysis from a hit lasts until the start of the user's next turn.",
    "entry": {
      "effectEnds": {
        "iJxItmUMR6CXmeJJ": "casterTurnStart"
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
    "identifier": "rhw-bodytaker-plant-entrapping-pod",
    "name": "Entrapping Pod",
    "page": 237,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Bodytaker Plant",
    "adds": "The pod reaches only a Large or smaller creature the plant holds, and its conditions end when the plant falls to 0 HP.",
    "entry": {
      "endsWhen": {
        "zeroHp": "caster"
      },
      "targets": {
        "unaffectedIf": {
          "any": [
            {
              "target.grappledBySource": false
            },
            {
              "not": {
                "target.sizeAtMost": "lg"
              }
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
    "identifier": "rhw-bodytaker-plant-transfer-harm",
    "name": "Transfer Harm",
    "page": 237,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Bodytaker Plant",
    "adds": "Taking the reaction when struck cuts the plant's damage from that hit in two",
    "entry": {
      "triggers": [
        {
          "on": "isHit",
          "do": [
            {
              "type": "use",
              "activity": "MYpxFvLvGJwnLPfa"
            },
            {
              "type": "halve"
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
    "identifier": "rhw-boneless-smother",
    "name": "Smother",
    "page": 238,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Boneless",
    "adds": "The boneless holds a single victim: wrapping a new creature lets the earlier one go, its blinding, restraint and suffocation ending with the hold.",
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
    "identifier": "rhw-carrion-stalker-stinger",
    "name": "Stinger",
    "page": null,
    "kind": "monster",
    "status": "played",
    "compendium": {
      "package": "dnd-ravenloft-horrors-within",
      "id": "rhwCarrionStalke.Un9uL9CKCtllMZMX"
    },
    "handledIn": "table",
    "origin": "Carrion Stalker",
    "adds": "The stinger's own attack roll gains Advantage against a creature that carries the carrion stalker's attachment mark.",
    "entry": {
      "triggers": [
        {
          "on": "preAttackRoll",
          "if": {
            "all": [
              {
                "target.hasMark": "rhw-carrion-stalker-attached"
              },
              {
                "activity.id": "eqlTEhsT2bqaze89"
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
    },
    "uncovered": [
      {
        "origin": "ddb-importer",
        "because": "DDB Importer monster features: world ids and generic identifiers"
      }
    ]
  },

  {
    "identifier": "rhw-carrion-stalker-tentacle",
    "name": "Tentacle",
    "page": null,
    "kind": "monster",
    "status": "played",
    "compendium": {
      "package": "dnd-ravenloft-horrors-within",
      "id": "rhwCarrionStalke.4tM280Qr1ZwMvON4"
    },
    "handledIn": "table",
    "origin": "Carrion Stalker",
    "adds": "A tentacle hit leaves an engine mark for the stalker's hold on that creature; the mark drops once the two tokens stand more than 5 feet apart.",
    "entry": {
      "endsWhen": {
        "apart": {
          "distance": 5,
          "units": "ft",
          "at": "move"
        }
      },
      "triggers": [
        {
          "on": "hit",
          "do": [
            {
              "type": "mark",
              "mark": "rhw-carrion-stalker-attached",
              "label": "Marque.Attache"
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
    "identifier": "rhw-chakuna-barbed-spear",
    "name": "Barbed Spear",
    "page": null,
    "kind": "monster",
    "status": "played",
    "compendium": {
      "package": "dnd-ravenloft-horrors-within",
      "id": "rhwChakuna000000.WSLjCUT20BoUKWpD"
    },
    "handledIn": "table",
    "origin": "Chakuna",
    "adds": "A creature already wounded by a barbed spear gets no second wound from a later hit, and magical healing closes the wound.",
    "entry": {
      "effectsIf": {
        "not": {
          "target.hasEffect": "rhw-chakuna-barbed-spear"
        }
      },
      "endsWhen": {
        "healedByMagic": true
      }
    }
  },

  {
    "identifier": "rhw-cthulhu-multiattack",
    "name": "Multiattack",
    "page": 106,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Cthulhu",
    "adds": "Declares the Multiattack plan: three claw strikes, one of which may be traded for the Tentacle, plus one spell cast on top.",
    "entry": {
      "multiattackPlan": {
        "options": [
          [
            {
              "n": 3,
              "refs": [
                "name:eldritch claw"
              ]
            }
          ]
        ],
        "replace": [
          {
            "n": 1,
            "refs": [
              "name:tentacle"
            ],
            "of": [
              "name:eldritch claw"
            ]
          }
        ],
        "extra": [
          {
            "refs": [
              "name:befuddlement",
              "name:mind spike"
            ]
          }
        ]
      }
    }
  },

  {
    "identifier": "rhw-cthulhu-warp",
    "name": "Warp",
    "page": 106,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Cthulhu",
    "adds": "A failed save knocks a creature Prone only when it is Large or smaller; Huge and Gargantuan ones just take the damage.",
    "entry": {
      "effectsIf": {
        "target.sizeAtMost": "lg"
      }
    }
  },

  {
    "identifier": "rhw-cthulhu-impossible-geometry",
    "name": "Impossible Geometry",
    "page": 106,
    "kind": "monster",
    "status": "validated",
    "handledIn": "table",
    "origin": "Cthulhu",
    "adds": "A creature that starts its turn within the aura takes the item's damage.",
    "entry": {
      "emanation": {
        "on": "turnStart"
      }
    },
    "partial": {
      "no-key": 1
    }
  },

  {
    "identifier": "rhw-deaths-head-tree-overhanging-branches",
    "name": "Overhanging Branches",
    "page": 243,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "adds": "A creature standing inside the tree's own squares carries the item's Half Cover effect, removed as soon as it steps out.",
    "entry": {
      "aura": {
        "radius": 1,
        "units": "ft",
        "affects": "any",
        "includeSelf": false,
        "effect": "HgyNwLjHtjsyLMl2"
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
    "identifier": "rhw-dullahan-headless-wail",
    "name": "Headless Wail",
    "page": 244,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Dullahan",
    "adds": "Construct and Undead creatures are left out of the wail: no save, no psychic damage, no fright.",
    "entry": {
      "targets": {
        "unaffectedIf": {
          "any": [
            {
              "target.creatureType": "construct"
            },
            {
              "target.creatureType": "undead"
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
    "identifier": "rhw-ebonbane-multiattack",
    "name": "Multiattack",
    "page": null,
    "kind": "monster",
    "status": "played",
    "compendium": {
      "package": "dnd-ravenloft-horrors-within",
      "id": "rhwEbonbane00000.GA9PvNBZO0zyXY37"
    },
    "handledIn": "table",
    "origin": "Ebonbane",
    "adds": "Declares the Multiattack plan so one of the three slashes may be traded for the possession feature inside the same action.",
    "entry": {
      "multiattackPlan": {
        "options": [
          [
            {
              "n": 3,
              "refs": [
                "name:darkflame slash"
              ]
            }
          ]
        ],
        "replace": [
          {
            "n": 1,
            "refs": [
              "name:possess dead"
            ]
          }
        ]
      }
    }
  },

  {
    "identifier": "rhw-ebonbane-possess-dead",
    "name": "Possess Dead",
    "page": null,
    "kind": "monster",
    "status": "played",
    "compendium": {
      "package": "dnd-ravenloft-horrors-within",
      "id": "rhwEbonbane00000.A21ssYMMajuZx0yn"
    },
    "handledIn": "table",
    "origin": "Ebonbane",
    "adds": "The speed boost the possession places on the sword is removed by the engine as soon as the sword itself falls to 0 Hit Points.",
    "entry": {
      "endsWhen": {
        "zeroHp": "bearer"
      }
    }
  },

  {
    "identifier": "rhw-ez-davenir-bolster-allies",
    "name": "Bolster Allies",
    "page": 246,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "adds": "The empty advantage effect now grants Advantage on the bearer's first attack roll and is spent by it; both options end when the bearer's following turn ends.",
    "entry": {
      "effectEnds": {
        "SQnh04Wj6bMowLmU": "bearerTurnEnd",
        "aBPveEpwmonjJeco": "bearerTurnEnd"
      },
      "triggers": [
        {
          "on": "preAttackRoll",
          "via": "effect",
          "fromEffect": "SQnh04Wj6bMowLmU",
          "if": {
            "source.hasEffect": "rhw-ez-davenir-bolster-allies"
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
        }
      ]
    }
  },

  {
    "identifier": "rhw-ez-davenir-curse-of-the-all-seeing-eye",
    "name": "Curse of the All-Seeing Eye",
    "page": 246,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "adds": "Using the curse activity again removes every curse it placed before, so only the newest target keeps its vulnerability.",
    "entry": {
      "endsWhen": {
        "reused": true
      }
    }
  },

  {
    "identifier": "rhw-gallows-speaker-howling-wind",
    "name": "Howling Wind",
    "page": null,
    "kind": "monster",
    "status": "played",
    "compendium": {
      "package": "dnd-ravenloft-horrors-within",
      "id": "rhwGallowsSpeake.e0roIguDxJ1VLbNQ"
    },
    "handledIn": "table",
    "origin": "Gallows Speaker",
    "adds": "The fear-and-deafness effect also carries the silenced status, which the engine's legality check reads to stop spells needing a Verbal component.",
    "entry": {
      "effectStatuses": {
        "49rXXBWDl0SA9G5G": [
          "silenced"
        ]
      }
    }
  },

  {
    "identifier": "rhw-gallows-speaker-aura-of-violence",
    "name": "Aura of Violence",
    "page": null,
    "kind": "monster",
    "status": "played",
    "compendium": {
      "package": "dnd-ravenloft-horrors-within",
      "id": "rhwGallowsSpeake.EAivnKOgUiHdrP1L"
    },
    "handledIn": "table",
    "origin": "Gallows Speaker",
    "adds": "When the speaker's turn ends, its Wisdom save activity is played on every hostile creature within the 30-foot aura; its own side is spared.",
    "entry": {
      "emanation": {
        "on": "ownTurnEnd",
        "affects": "enemy"
      }
    }
  },

  {
    "identifier": "rhw-greater-star-spawn-emissary-unearthly-bile",
    "name": "Unearthly Bile",
    "page": null,
    "kind": "monster",
    "status": "played",
    "compendium": {
      "package": "dnd-ravenloft-horrors-within",
      "id": "rhwGreaterStarSp.ObipnuT0vRiBo1lM"
    },
    "handledIn": "table",
    "origin": "Greater Star Spawn Emissary",
    "adds": "A gibbering mouther placed by the item's summon activity joins the running combat with an initiative just below the emissary's, so it acts right after it.",
    "entry": {
      "summon": {
        "initiative": "after"
      }
    }
  },

  {
    "identifier": "rhw-gug-chew",
    "name": "Chew",
    "page": null,
    "kind": "monster",
    "status": "played",
    "compendium": {
      "package": "dnd-ravenloft-horrors-within",
      "id": "rhwGug0000000000.r6g6Z6O7TM7sMgNi"
    },
    "handledIn": "table",
    "origin": "Gug",
    "adds": "The Restrained and half-cover effect this action leaves on a chewed creature is removed once the gug is down to 0 Hit Points.",
    "entry": {
      "endsWhen": {
        "zeroHp": "caster"
      }
    }
  },

  {
    "identifier": "rhw-harkon-lukas-bite-dire-wolf-or-hybrid-form-only",
    "name": "Bite (Dire Wolf or Hybrid Form Only)",
    "page": 124,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Harkon Lukas",
    "adds": "The Cursed effect of the bite's follow-up save lands only on a humanoid; a humanoid that saves is marked for a day, and while marked a failed save leaves it uncursed.",
    "entry": {
      "effectsIf": {
        "target.creatureType": "humanoid",
        "not": {
          "target.hasMark": "immune:harkon-lukas-curse"
        }
      },
      "triggers": [
        {
          "on": "savedSave",
          "if": {
            "target.creatureType": "humanoid"
          },
          "do": [
            {
              "type": "mark",
              "mark": "immune:harkon-lukas-curse",
              "label": "Marque.Immunite",
              "seconds": 86400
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
    }
  },

  {
    "identifier": "rhw-harkon-lukas-multiattack",
    "name": "Multiattack",
    "page": 124,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Harkon Lukas",
    "adds": "Declares the Multiattack plan by the sheet's own feature names: two swipes, one of which may be traded for the bite or the performance.",
    "entry": {
      "multiattackPlan": {
        "options": [
          [
            {
              "n": 2,
              "refs": [
                "name:swipe (dire wolf or hybrid form only)",
                "identifier:swipe"
              ]
            }
          ]
        ],
        "replace": [
          {
            "n": 1,
            "refs": [
              "name:bite (dire wolf or hybrid form only)",
              "identifier:bite",
              "name:enthralling performance (humanoid form only)",
              "identifier:enthralling-performance"
            ]
          }
        ]
      }
    }
  },

  {
    "identifier": "rhw-harkon-lukas-crushing-insult",
    "name": "Crushing Insult",
    "page": 124,
    "kind": "monster",
    "status": "validated",
    "handledIn": "table",
    "origin": "Harkon Lukas",
    "adds": "The insult spares his allies: only creatures he picks must save.",
    "entry": {
      "zoneAffects": "enemy"
    },
    "partial": {
      "form-change": 1,
      "no-key": 1,
      "target-state": 1,
      "use-limit": 1
    }
  },

  {
    "identifier": "rhw-inquisitor-of-the-mind-fire-multiattack",
    "name": "Multiattack",
    "page": 272,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Inquisitor of the Mind Fire",
    "adds": "Declares the Multiattack plan: three sword strikes or three Mind Fire uses, with one slot tradable for a Hold Monster cast.",
    "entry": {
      "multiattackPlan": {
        "options": [
          [
            {
              "n": 3,
              "refs": [
                "name:silvered longsword"
              ]
            }
          ],
          [
            {
              "n": 3,
              "refs": [
                "name:mind fire"
              ]
            }
          ]
        ],
        "replace": [
          {
            "n": 1,
            "refs": [
              "name:hold monster"
            ]
          }
        ]
      }
    }
  },

  {
    "identifier": "rhw-inquisitor-of-the-sword-metabolic-control",
    "name": "Metabolic Control",
    "page": 273,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Inquisitor of the Sword",
    "adds": "When its turn begins with 1 HP or more, the inquisitor plays the item's own 10-point heal and drops one condition it carries.",
    "entry": {
      "endsOwnConditions": {
        "statuses": [
          "petrified",
          "stunned",
          "paralyzed",
          "unconscious",
          "restrained",
          "incapacitated",
          "blinded",
          "frightened",
          "charmed",
          "grappled",
          "poisoned",
          "deafened",
          "prone"
        ],
        "at": "turnStart"
      },
      "turnStartHeal": {
        "activity": "UmkjEVB0DzLjPOGJ"
      }
    }
  },

  {
    "identifier": "rhw-ivan-dilisnya-deadly-contraption",
    "name": "Deadly Contraption",
    "page": 54,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Ivan Dilisnya",
    "adds": "Whatever the save, the target carries a device mark; a willing 5-foot move deals the item's 1d8 slashing and ends it, else it ends when Ivan's turn starts.",
    "entry": {
      "effectEnds": {
        "mark:deadly-contraption": "casterTurnStart"
      },
      "triggers": [
        {
          "on": "failedSave",
          "do": [
            {
              "type": "mark",
              "mark": "deadly-contraption",
              "label": "Marque.DegatsAuDeplacement",
              "seconds": 6
            }
          ]
        },
        {
          "on": "savedSave",
          "do": [
            {
              "type": "mark",
              "mark": "deadly-contraption",
              "label": "Marque.DegatsAuDeplacement",
              "seconds": 6
            }
          ]
        },
        {
          "on": "movesWillingly",
          "via": "effect",
          "fromMark": "deadly-contraption",
          "distance": {
            "value": 5,
            "units": "ft"
          },
          "do": [
            {
              "type": "damage",
              "to": "bearer",
              "activity": "0C0jsxkYopdxtG9M"
            },
            {
              "type": "remove"
            }
          ]
        }
      ]
    }
  },

  {
    "identifier": "rhw-ivan-dilisnya-trapped-ground",
    "name": "Trapped Ground",
    "page": 54,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Ivan Dilisnya",
    "adds": "The caltrops square stays on the map for one round and replays the item's Dexterity save on a creature walking in or ending its turn there, once per turn.",
    "entry": {
      "triggers": [
        {
          "on": [
            "enter",
            "turnEnd"
          ],
          "do": [
            {
              "type": "replay"
            }
          ]
        }
      ],
      "zoneLasts": {
        "seconds": 6
      }
    }
  },

  {
    "identifier": "rhw-loup-garou-bite-dire-wolf-or-hybrid-form-only",
    "name": "Bite (Dire Wolf or Hybrid Form Only)",
    "page": 252,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Loup Garou",
    "adds": "The Cursed effect of the bite's follow-up save lands only on a humanoid; a humanoid that saves is marked for a day, and while marked a failed save leaves it uncursed.",
    "entry": {
      "effectsIf": {
        "target.creatureType": "humanoid",
        "not": {
          "target.hasMark": "immune:loup-garou-curse"
        }
      },
      "triggers": [
        {
          "on": "savedSave",
          "if": {
            "target.creatureType": "humanoid"
          },
          "do": [
            {
              "type": "mark",
              "mark": "immune:loup-garou-curse",
              "label": "Marque.Immunite",
              "seconds": 86400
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
    "identifier": "rhw-loup-garou-multiattack",
    "name": "Multiattack",
    "page": 252,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Loup Garou",
    "adds": "Declares the plan by the sheet's own identifiers: a pair of blade or claw strikes mixed freely, one of them swappable for the bite.",
    "entry": {
      "multiattackPlan": {
        "options": [
          [
            {
              "n": 2,
              "refs": [
                "identifier:longsword",
                "identifier:rend"
              ]
            }
          ]
        ],
        "replace": [
          {
            "n": 1,
            "refs": [
              "identifier:bite"
            ]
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
    "identifier": "rhw-madam-eva-apocalyptic-visions",
    "name": "Apocalyptic Visions",
    "page": 253,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Madam Eva",
    "adds": "The fear placed by a failed save lasts until the start of the user's next turn.",
    "entry": {
      "effectEnds": {
        "BwGRvan6HCMUjzCs": "casterTurnStart"
      }
    }
  },

  {
    "identifier": "rhw-madam-eva-radiant-flame",
    "name": "Radiant Flame",
    "page": 253,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Madam Eva",
    "adds": "The blindness from a hit lasts until the start of the user's next turn.",
    "entry": {
      "effectEnds": {
        "NqUK4BzZvxMA9sK9": "casterTurnStart"
      }
    }
  },

  {
    "identifier": "rhw-mordenheims-monster-violent-leap",
    "name": "Violent Leap",
    "page": null,
    "kind": "monster",
    "status": "played",
    "compendium": {
      "package": "dnd-ravenloft-horrors-within",
      "id": "rhwMordenheimsMo.18iT0VWz1L1t5frJ"
    },
    "handledIn": "table",
    "adds": "In combat, using the leap charges 10 feet against the monster's movement for the turn, refused (forceable) when less is left.",
    "entry": {
      "usageLimits": {
        "psGtgMiQRb04VSAx": {
          "movement": {
            "distance": 10,
            "units": "ft"
          }
        }
      }
    }
  },

  {
    "identifier": "rhw-necrichor-blood-puppeteering",
    "name": "Blood Puppeteering",
    "page": null,
    "kind": "monster",
    "status": "played",
    "compendium": {
      "package": "dnd-ravenloft-horrors-within",
      "id": "rhwNecrichor0000.fiw80gvKH0lptwqZ"
    },
    "handledIn": "table",
    "origin": "Necrichor",
    "adds": "The possession only takes hold of a creature at half its hit points or fewer, and it ends as soon as the possessed creature drops to 0 hit points.",
    "entry": {
      "effectsIf": {
        "target.bloodied": true
      },
      "endsWhen": {
        "zeroHp": "bearer"
      }
    }
  },

  {
    "identifier": "rhw-priest-of-osybus-soul-tattoo",
    "name": "Soul Tattoo",
    "page": null,
    "kind": "monster",
    "status": "played",
    "compendium": {
      "package": "dnd-ravenloft-horrors-within",
      "id": "rhwPriestofOsybu.KKQ4hk8IPs4riPb0"
    },
    "handledIn": "table",
    "origin": "Priest of Osybus",
    "adds": "The shadow joins the fight right after the priest, a new use dismisses the previous shadow, and it leaves when the priest dies or when it is reduced to 0 HP.",
    "entry": {
      "summon": {
        "initiative": "after",
        "replaces": true,
        "vanishesWithCaster": true,
        "vanishesAtZero": true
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
    "identifier": "rhw-ramya-vasavadan-illusory-disguise",
    "name": "Illusory Disguise",
    "page": 116,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Ramya Vasavadan",
    "adds": "A creature frightened by the burst also rolls every saving throw with Disadvantage for as long as that fear lasts.",
    "entry": {
      "effectChanges": {
        "q7Dlvc0CvkhxS34Z": [
          {
            "key": "system.abilities.str.save.roll.mode",
            "type": "add",
            "value": "-1"
          },
          {
            "key": "system.abilities.dex.save.roll.mode",
            "type": "add",
            "value": "-1"
          },
          {
            "key": "system.abilities.con.save.roll.mode",
            "type": "add",
            "value": "-1"
          },
          {
            "key": "system.abilities.int.save.roll.mode",
            "type": "add",
            "value": "-1"
          },
          {
            "key": "system.abilities.wis.save.roll.mode",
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
    }
  },

  {
    "identifier": "rhw-ramya-vasavadan-words-of-silence",
    "name": "Words of Silence",
    "page": 116,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Ramya Vasavadan",
    "adds": "The curse placed on a failed save lasts until the end of the target's next turn.",
    "entry": {
      "effectEnds": {
        "o2pdaKPiO93JrHkI": "bearerTurnEnd"
      }
    },
    "partial": {
      "no-key": 1
    }
  },

  {
    "identifier": "rhw-reanimated-companion-dreadful-swipe",
    "name": "Dreadful Swipe",
    "page": null,
    "kind": "monster",
    "status": "played",
    "compendium": {
      "package": "dnd-ravenloft-horrors-within",
      "id": "rhwReanimatedCom.esYBaygflUwoZ438"
    },
    "handledIn": "table",
    "origin": "Reanimated Companion",
    "adds": "The swipe's damage, which the official item leaves without a type, is rolled as necrotic so resistances and immunities apply.",
    "entry": {
      "untypedDamage": "necrotic"
    },
    "carries": {
      "from": "dreadful-swipe",
      "keys": [
        "dataFixes"
      ]
    }
  },

  {
    "identifier": "rhw-relentless-nightmare-multiattack",
    "name": "Multiattack",
    "page": 263,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Relentless Nightmare",
    "adds": "Declares the Multiattack plan by identifier: two spear attacks, one of which may be traded for the exhausting gaze, whatever apostrophe the spear's name is written with.",
    "entry": {
      "multiattackPlan": {
        "options": [
          [
            {
              "n": 2,
              "refs": [
                "identifier:haunters-spear",
                "name:haunter’s spear",
                "name:haunter's spear"
              ]
            }
          ]
        ],
        "replace": [
          {
            "n": 1,
            "refs": [
              "identifier:exhausting-gaze",
              "name:exhausting gaze"
            ]
          }
        ]
      }
    }
  },

  {
    "identifier": "rhw-rudolph-van-richten-silver-sword-cane",
    "name": "Silver Sword Cane",
    "page": 264,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Rudolph van Richten",
    "adds": "The cane's Poisoned effect lands only on a critical hit, and the bearer loses it when it completes a long rest.",
    "entry": {
      "effectsExpire": "longRest",
      "effectsIf": {
        "hit.critical": true
      }
    }
  },

  {
    "identifier": "rhw-saidra-dhonaire-multiattack",
    "name": "Multiattack",
    "page": 72,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "adds": "Declares the plan: three bursts per Multiattack, one of which may be traded for a casting from her Spellcasting feature.",
    "entry": {
      "multiattackPlan": {
        "options": [
          [
            {
              "n": 3,
              "refs": [
                "name:necrotic burst"
              ]
            }
          ]
        ],
        "replace": [
          {
            "n": 1,
            "refs": [
              "name:spellcasting"
            ]
          }
        ]
      }
    }
  },

  {
    "identifier": "rhw-shoggoth-suction-burst",
    "name": "Suction Burst",
    "page": 266,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Shoggoth",
    "adds": "Holds the stun and deafness effect on the target through its own next turn, ending it when that turn is over.",
    "entry": {
      "effectEnds": {
        "wpXDGfPuQMjlX3nY": "bearerTurnEnd"
      }
    }
  },

  {
    "identifier": "rhw-strahd-von-zarovich-multiattack",
    "name": "Multiattack",
    "page": 42,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Strahd von Zarovich",
    "adds": "Declares the Multiattack plan: two Death Strikes, one of which may be traded for his bite or a Fireball cast, all inside the same action.",
    "entry": {
      "multiattackPlan": {
        "options": [
          [
            {
              "n": 2,
              "refs": [
                "name:death strike"
              ]
            }
          ]
        ],
        "replace": [
          {
            "n": 1,
            "refs": [
              "name:bite (bat or vampire form only)",
              "identifier:bite",
              "name:fireball",
              "identifier:fireball"
            ]
          }
        ]
      }
    }
  },

  {
    "identifier": "rhw-strigoi-protective-swarm",
    "name": "Protective Swarm",
    "page": 270,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Strigoi",
    "adds": "The mosquito cloud stays as a zone on the strigoi: a creature it reaches, that walks in or that ends its turn inside rolls the Con save again, at most once a turn.",
    "entry": {
      "triggers": [
        {
          "on": [
            "enter",
            "turnEnd"
          ],
          "do": [
            {
              "type": "replay"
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
    "identifier": "rhw-vampire-mind-flayer-sunlight-hypersensitivity",
    "name": "Sunlight Hypersensitivity",
    "page": 276,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Vampire Mind Flayer",
    "adds": "When its turn begins while standing in sunlight, the creature is hit by the trait's own radiant damage activity.",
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
    "identifier": "rhw-vampire-nosferatu-sunlight-hypersensitivity",
    "name": "Sunlight Hypersensitivity",
    "page": 275,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Vampire Nosferatu",
    "adds": "When its turn begins while standing in sunlight, the creature is hit by the trait's own radiant damage activity.",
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
    }
  },

  {
    "identifier": "rhw-viktra-mordenheim-syringe",
    "name": "Syringe",
    "page": 132,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Viktra Mordenheim",
    "adds": "The necrotic serum's effect, empty in the item data, now stops its bearer from regaining hit points.",
    "entry": {
      "blocksHealing": [
        "Ozopxf6OO4DyLdBk"
      ]
    }
  },

  {
    "identifier": "rhw-viktra-mordenheim-bolster-inventions",
    "name": "Bolster Inventions",
    "page": 132,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Viktra Mordenheim",
    "adds": "When Viktra's turn ends, her heal activity grants its temporary hit points to friendly Constructs within its 5-foot radius; other creatures and every creature while she is incapacitated get none.",
    "entry": {
      "emanation": {
        "on": "ownTurnEnd",
        "activity": "mDsy1WKnpta30Zzg"
      },
      "targets": {
        "types": [
          "construct"
        ],
        "unaffectedIf": {
          "any": [
            {
              "target.allied": false
            },
            {
              "source.hasStatus": [
                "incapacitated",
                "paralyzed",
                "petrified",
                "stunned",
                "unconscious"
              ]
            }
          ]
        }
      }
    }
  },

  {
    "identifier": "rhw-vladeska-drakov-dreadful-impaling",
    "name": "Dreadful Impaling",
    "page": 80,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Vladeska Drakov",
    "adds": "The Wisdom save area of the legendary action spares Vladeska and creatures on her side; hostile creatures in it are offered, checked in advance.",
    "entry": {
      "zoneAffects": "enemy"
    }
  },

  {
    "identifier": "rhw-waxwork-meltable",
    "name": "Meltable",
    "page": null,
    "kind": "monster",
    "status": "played",
    "compendium": {
      "package": "dnd-ravenloft-horrors-within",
      "id": "rhwWaxwork000000.qezDHCo0SVdY9OGu"
    },
    "handledIn": "table",
    "origin": "Waxwork",
    "adds": "On fire damage the waxwork gets the item slowing effect, now also with Disadvantage on all six saves, lasting through its following turn.",
    "entry": {
      "effectChanges": {
        "3R2OJyxpf7nK3yfG": [
          {
            "key": "system.abilities.str.save.roll.mode",
            "type": "add",
            "value": "-1"
          },
          {
            "key": "system.abilities.dex.save.roll.mode",
            "type": "add",
            "value": "-1"
          },
          {
            "key": "system.abilities.con.save.roll.mode",
            "type": "add",
            "value": "-1"
          },
          {
            "key": "system.abilities.int.save.roll.mode",
            "type": "add",
            "value": "-1"
          },
          {
            "key": "system.abilities.wis.save.roll.mode",
            "type": "add",
            "value": "-1"
          },
          {
            "key": "system.abilities.cha.save.roll.mode",
            "type": "add",
            "value": "-1"
          }
        ]
      },
      "effectEnds": {
        "3R2OJyxpf7nK3yfG": "bearerTurnEnd"
      },
      "onDamageTaken": {
        "types": [
          "fire"
        ],
        "effect": "3R2OJyxpf7nK3yfG"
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
    "identifier": "rhw-wereraven-beak-raven-or-hybrid-form-only",
    "name": "Beak (Raven or Hybrid Form Only)",
    "page": 280,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Wereraven",
    "adds": "The curse from the beak's follow-up save lands only on a humanoid; a humanoid that saves is marked immune for a day, and while marked a failed save leaves it uncursed.",
    "entry": {
      "effectsIf": {
        "target.creatureType": "humanoid",
        "not": {
          "target.hasMark": "immune:wereraven-curse"
        }
      },
      "triggers": [
        {
          "on": "savedSave",
          "if": {
            "target.creatureType": "humanoid"
          },
          "do": [
            {
              "type": "mark",
              "mark": "immune:wereraven-curse",
              "label": "Marque.Immunite",
              "seconds": 86400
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
    "identifier": "rhw-wereraven-multiattack",
    "name": "Multiattack",
    "page": 280,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Wereraven",
    "adds": "Declares the Multiattack plan by the sheet's own items: a pair of claw or bow strikes mixed freely, one of which may be traded for the beak.",
    "entry": {
      "multiattackPlan": {
        "options": [
          [
            {
              "n": 2,
              "refs": [
                "id:tcbEFIdU16LqgcPa",
                "identifier:scratch",
                "name:scratch",
                "id:f7u9YhzSWUjlUqp9",
                "identifier:shortbow",
                "name:shortbow (humanoid or hybrid form only)"
              ]
            }
          ]
        ],
        "replace": [
          {
            "n": 1,
            "refs": [
              "id:ZNTd4mGBAzqn7jkw",
              "identifier:beak",
              "identifier:rhw-wereraven-beak-raven-or-hybrid-form-only",
              "name:beak (raven or hybrid form only)"
            ]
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
    "identifier": "rhw-yithian-mind-swap",
    "name": "Mind Swap",
    "page": 281,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Yithian",
    "adds": "Only Humanoids receive the hold; the stun waits until the hold is removed. A host dropped to 0 HP is freed.",
    "entry": {
      "dropsEffects": [
        "JlZ1oQFInMVDgE5H"
      ],
      "effectThen": {
        "85JrJnm2V1v8ByrJ": "JlZ1oQFInMVDgE5H"
      },
      "effectsIf": {
        "target.creatureType": "humanoid"
      },
      "endsWhen": {
        "zeroHp": "bearer"
      }
    }
  }
]);
