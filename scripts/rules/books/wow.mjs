// Generated from registry/wow.json by npm run build:rules — do not edit.
import { book } from "../book.mjs";

export const BOOK = "WOW";

export const RULES = book(BOOK, [
  {
    "identifier": "fingers-of-frost",
    "name": "Fingers of Frost",
    "page": null,
    "kind": "feat",
    "status": "played",
    "compendium": {
      "package": "dnd-world-warcraft",
      "id": "wowftFingersFros"
    },
    "handledIn": "table",
    "adds": "Cold damage from the bearer's spells is applied by the engine with the target's cold resistance set aside.",
    "entry": {
      "ignoresResistance": {
        "types": [
          "cold"
        ],
        "if": {
          "activity.isSpell": true
        }
      }
    }
  },

  {
    "identifier": "hot-streak",
    "name": "Hot Streak",
    "page": null,
    "kind": "feat",
    "status": "played",
    "compendium": {
      "package": "dnd-world-warcraft",
      "id": "wowftHotStreak00"
    },
    "handledIn": "table",
    "adds": "Fire damage from any spell the bearer casts is applied in full to a creature that resists fire.",
    "entry": {
      "ignoresResistance": {
        "types": [
          "fire"
        ],
        "if": {
          "activity.isSpell": true
        }
      }
    }
  },

  {
    "identifier": "atonement",
    "name": "Atonement",
    "page": null,
    "kind": "feature",
    "status": "played",
    "compendium": {
      "package": "dnd-world-warcraft",
      "id": "wowclcAtonement0"
    },
    "handledIn": "table",
    "origin": "Discipline Domain 3",
    "adds": "Right after the cleric casts a healing spell of level 1 or higher, the engine offers the feature's blessing activity on one of that spell's targets.",
    "entry": {
      "afterCast": {
        "activity": "xM7giGeGAAUktZYS",
        "target": "spellTarget",
        "does": "heal",
        "minLevel": 1
      }
    }
  },

  {
    "identifier": "devouring-plague",
    "name": "Devouring Plague",
    "page": null,
    "kind": "feature",
    "status": "played",
    "compendium": {
      "package": "dnd-world-warcraft",
      "id": "wowclcDevourPlag"
    },
    "handledIn": "table",
    "origin": "Shadow Domain 3",
    "adds": "The cleric heals by the full Necrotic damage the feature's 1d10 actually deals to its target, resistances counted.",
    "entry": {
      "lifesteal": {
        "damageType": "necrotic"
      }
    }
  },

  {
    "identifier": "shadowform",
    "name": "Shadowform",
    "page": null,
    "kind": "feature",
    "status": "played",
    "compendium": {
      "package": "dnd-world-warcraft",
      "id": "wowclcShadowform"
    },
    "handledIn": "table",
    "origin": "Shadow Domain 3",
    "adds": "The shadowy form the feature switches on for itself is switched off as soon as its cleric becomes Incapacitated.",
    "entry": {
      "endsWhen": {
        "incapacitated": "bearer"
      }
    }
  },

  {
    "identifier": "intoxicated-frenzy",
    "name": "Intoxicated Frenzy",
    "page": null,
    "kind": "feature",
    "status": "validated",
    "compendium": {
      "package": "dnd-world-warcraft",
      "id": "wowmnkIntoxiFren"
    },
    "handledIn": "table",
    "origin": "Warrior of Mystic Brews 17",
    "adds": "A failed Dexterity save after one of the granted strikes leaves the creature prone.",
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
    "partial": {
      "follow-up-action": 1,
      "use-limit": 1
    }
  },

  {
    "identifier": "wow-drunken-technique",
    "name": "Drunken Technique",
    "page": null,
    "kind": "feature",
    "status": "played",
    "compendium": {
      "package": "dnd-world-warcraft",
      "id": "wowmnkDrunkeTech"
    },
    "handledIn": "table",
    "origin": "Warrior of Mystic Brews 3",
    "adds": "The extra 10 feet of Speed the technique places on the monk is removed when the turn it was placed in ends.",
    "entry": {
      "effectEnds": {
        "pUNElObXZsCxFNdS": "currentTurnEnd"
      }
    }
  },

  {
    "identifier": "crown-of-the-ogre-king",
    "name": "Crown of the Ogre King",
    "page": null,
    "kind": "item",
    "status": "validated",
    "compendium": {
      "package": "dnd-world-warcraft",
      "id": "wowCrownOfTheOgr"
    },
    "handledIn": "table",
    "adds": "A failed Strength save shoves the creature 20 feet away and knocks it prone.",
    "entry": {
      "triggers": [
        {
          "on": "failedSave",
          "do": [
            {
              "type": "move",
              "mode": "push",
              "distance": 20,
              "units": "ft"
            },
            {
              "type": "status",
              "status": "prone"
            }
          ]
        }
      ]
    },
    "partial": {
      "out-of-combat": 1
    }
  },

  {
    "identifier": "wow-akumai-caustic-bile",
    "name": "Caustic Bile",
    "page": 177,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "adds": "A creature that fails the save carries an engine mark; when its following turn ends the item's own 1d8 acid activity hits it and the mark goes.",
    "entry": {
      "triggers": [
        {
          "on": "failedSave",
          "do": [
            {
              "type": "mark",
              "mark": "wow-akumai-caustic-bile",
              "label": "Lecture.Mecanique.turnDamage",
              "seconds": 12
            }
          ]
        },
        {
          "on": "endOfTurn",
          "via": "effect",
          "fromMark": "wow-akumai-caustic-bile",
          "do": [
            {
              "type": "damage",
              "to": "bearer",
              "activity": "IJqgEgJahs3ha0OP"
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
    "identifier": "wow-akumai-song-of-nyalotha",
    "name": "Song of Ny’alotha",
    "page": 177,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "adds": "The sleep the song places ends when its bearer takes damage, and a creature beside the sleeper can spend its action to wake it.",
    "entry": {
      "actionEnds": {
        "status:unconscious": {
          "by": "other",
          "verb": "wake"
        }
      },
      "triggers": [
        {
          "on": "isDamaged",
          "via": "effect",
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
    "identifier": "wow-alleria-windrunner-void-stealth",
    "name": "Void Stealth",
    "page": 217,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Alleria Windrunner",
    "adds": "The native teleport is refused when the start or the chosen square is brighter than dim light.",
    "entry": {
      "teleport": {
        "activity": "auHpV3odJmCfUhjB",
        "maxLight": "dim"
      }
    }
  },

  {
    "identifier": "wow-alzzin-the-wildshaper-multiattack",
    "name": "Multiattack",
    "page": 190,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Alzzin the Wildshaper",
    "adds": "Declares the Multiattack plan: two Fel Claw strikes, where one slot may go to Enervation and the other to Wither, both inside one action.",
    "entry": {
      "multiattackPlan": {
        "options": [
          [
            {
              "n": 2,
              "refs": [
                "name:fel claw",
                "identifier:fel-claw"
              ]
            }
          ]
        ],
        "replace": [
          {
            "n": 1,
            "refs": [
              "name:enervation",
              "identifier:enervation"
            ]
          },
          {
            "n": 1,
            "refs": [
              "name:wither",
              "identifier:wither"
            ]
          }
        ]
      }
    }
  },

  {
    "identifier": "wow-alzzin-the-wildshaper-alacrity-of-xoroth",
    "name": "Alacrity of Xoroth",
    "page": 190,
    "kind": "monster",
    "status": "validated",
    "handledIn": "table",
    "origin": "Alzzin the Wildshaper",
    "adds": "His mythic dash draws no opportunity attacks.",
    "entry": {
      "noOpportunity": "afterUse"
    },
    "partial": {
      "no-key": 1,
      "table-ruling": 1
    }
  },

  {
    "identifier": "wow-ancient-of-war-natures-fury",
    "name": "Nature’s Fury",
    "page": 218,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Ancient of War",
    "adds": "Blindness and deafness from the storm end when the ancient's next turn starts.",
    "entry": {
      "effectEnds": {
        "aXBUs1m8sNdpZUhP": "casterTurnStart"
      }
    }
  },

  {
    "identifier": "wow-anti-spell-tome-anti-spell-field",
    "name": "Anti-Spell Field",
    "page": 203,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Anti-Spell Tome",
    "adds": "Hostile creatures within the tome's 10-foot template carry a copy of the field, and while they do the engine flags their spells and action-activated magic items as a forceable legality issue.",
    "entry": {
      "aura": {
        "affects": "enemy",
        "changes": [
          {
            "key": "flags.das-rulepack.antiSpellField",
            "value": "1",
            "type": "override"
          }
        ]
      },
      "noSpells": true
    }
  },

  {
    "identifier": "wow-anubarak-submerge",
    "name": "Submerge",
    "page": 171,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "adds": "While Anub'arak carries the Total Cover effect of his reaction, the engine plays the item's 30-point heal on him whenever his turn begins.",
    "entry": {
      "triggers": [
        {
          "on": "isDamaged",
          "do": [
            {
              "type": "use",
              "activity": "wtlL54hPDGsFzI2S"
            }
          ]
        },
        {
          "on": "startOfTurn",
          "via": "effect",
          "do": [
            {
              "type": "damage",
              "to": "bearer",
              "activity": "jPGrNy2Z2aiV2prc"
            }
          ]
        }
      ]
    }
  },

  {
    "identifier": "wow-anubarak-swarm-aura",
    "name": "Swarm Aura",
    "page": 171,
    "kind": "monster",
    "status": "validated",
    "handledIn": "table",
    "adds": "At the end of each of his turns every creature in the insect aura takes the damage.",
    "entry": {
      "emanation": {
        "on": "ownTurnEnd"
      }
    },
    "partial": {
      "no-key": 1
    }
  },

  {
    "identifier": "wow-baron-silverlaine-odos-blinding-shadows",
    "name": "Odo’s Blinding Shadows",
    "page": 210,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Baron Silverlaine",
    "adds": "A failed Constitution save leaves the target Blinded, removed when the baron's following turn ends.",
    "entry": {
      "effectEnds": {
        "status:blinded": "casterTurnEnd"
      },
      "triggers": [
        {
          "on": "failedSave",
          "do": [
            {
              "type": "status",
              "status": "blinded"
            }
          ]
        }
      ]
    }
  },

  {
    "identifier": "wow-baron-silverlaine-rethilgores-soul-drain",
    "name": "Rethilgore’s Soul Drain",
    "page": 210,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Baron Silverlaine",
    "adds": "A creature that fails the Charisma save is Restrained, and the engine lifts it once the baron's following turn is over.",
    "entry": {
      "effectEnds": {
        "status:restrained": "casterTurnEnd"
      },
      "triggers": [
        {
          "on": "failedSave",
          "do": [
            {
              "type": "status",
              "status": "restrained"
            }
          ]
        }
      ]
    }
  },

  {
    "identifier": "wow-bear-form-growl",
    "name": "Growl",
    "page": 24,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Bear Form",
    "adds": "When a hostile creature it sees attacks someone else standing beside the bear, the bear is offered its Reaction before the roll, and taking it gives that roll Disadvantage.",
    "entry": {
      "triggers": [
        {
          "on": "enemyAttacks",
          "if": {
            "target.nearSelf": {
              "distance": 5,
              "units": "ft"
            },
            "target.isSelf": false,
            "self.seesSource": true
          },
          "do": [
            {
              "type": "use",
              "activity": "VsP8d9X0pQ5njoUX"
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
    "identifier": "wow-black-dragonflight-dragon-pyroclastic-eruption",
    "name": "Pyroclastic Eruption",
    "page": 221,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Black Dragonflight Dragon",
    "adds": "The cylinder left on the ground by the eruption becomes difficult terrain for as long as the area stays (one minute from the activity's data).",
    "entry": {
      "difficultTerrain": {}
    }
  },

  {
    "identifier": "wow-bloodmage-thalnos-spirit-gale",
    "name": "Spirit Gale",
    "page": 202,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Bloodmage Thalnos",
    "adds": "A failed save leaves the target restrained.",
    "entry": {
      "triggers": [
        {
          "on": "failedSave",
          "do": [
            {
              "type": "status",
              "status": "restrained"
            }
          ]
        }
      ]
    },
    "partial": {
      "no-key": 1
    }
  },

  {
    "identifier": "wow-blue-dragonflight-dragon-spellfreeze-breath",
    "name": "Spellfreeze Breath",
    "page": 223,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Blue Dragonflight Dragon",
    "adds": "A creature carrying the breath's Spellfrozen effect is warned off casting spells and off magic item actions while the effect lasts.",
    "entry": {
      "noSpells": true
    }
  },

  {
    "identifier": "wow-blue-dragonflight-drake-spellfreeze-breath",
    "name": "Spellfreeze Breath",
    "page": 222,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Blue Dragonflight Drake",
    "adds": "A creature carrying the drake breath's Spellfrozen effect is warned off casting spells and off magic item actions while the effect lasts.",
    "entry": {
      "noSpells": true
    }
  },

  {
    "identifier": "wow-blue-dragonflight-whelp-spellfreeze-breath",
    "name": "Spellfreeze Breath",
    "page": 222,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Blue Dragonflight Whelp",
    "adds": "A creature carrying the whelp breath's Spellfrozen effect is warned off casting spells and off magic item actions while the effect lasts.",
    "entry": {
      "noSpells": true
    }
  },

  {
    "identifier": "wow-commander-springvale-aura-of-desecration",
    "name": "Aura of Desecration",
    "page": 211,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Commander Springvale",
    "adds": "Every non-Undead creature within 20 feet carries the aura (off while he is Incapacitated) and takes the item's necrotic damage when its own turn ends there.",
    "entry": {
      "aura": {
        "radius": 20,
        "units": "ft",
        "affects": "any",
        "types": [
          "aberration",
          "beast",
          "celestial",
          "construct",
          "dragon",
          "elemental",
          "fey",
          "fiend",
          "giant",
          "humanoid",
          "monstrosity",
          "ooze",
          "plant"
        ],
        "changes": [
          {
            "key": "flags.das-rulepack.auraOfDesecration",
            "value": "1",
            "type": "override"
          }
        ]
      },
      "triggers": [
        {
          "on": "endOfTurn",
          "via": "effect",
          "do": [
            {
              "type": "damage",
              "to": "bearer",
              "activity": "2BEeN2QsgwF176Uj"
            }
          ]
        }
      ]
    }
  },

  {
    "identifier": "wow-edwin-vancleef-scimitar",
    "name": "Scimitar",
    "page": 183,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Edwin VanCleef",
    "adds": "A hit chains the wound save; a foe already wounded gets no second wound; each turn start the wound drains 2d6 via the item's own activity.",
    "entry": {
      "effectsIf": {
        "not": {
          "target.hasEffect": "wow-edwin-vancleef-scimitar"
        }
      },
      "onHit": {
        "save": "uIRE4hOy3ZItytPu"
      }
    }
  },

  {
    "identifier": "wow-felhound-drink-magic",
    "name": "Drink Magic",
    "page": 228,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Felhound",
    "adds": "A creature failing the save carries an engine mark of this feature; while marked, its spells and magic item actions are flagged, and the mark drops as the felhound starts its next turn.",
    "entry": {
      "effectEnds": {
        "mark:wow-felhound-drink-magic": "casterTurnStart"
      },
      "noSpells": true,
      "triggers": [
        {
          "on": "failedSave",
          "do": [
            {
              "type": "mark",
              "mark": "wow-felhound-drink-magic",
              "label": "Marque.DrinkMagic",
              "seconds": 6
            }
          ]
        }
      ]
    }
  },

  {
    "identifier": "wow-felhound-smell-magic",
    "name": "Smell Magic",
    "page": 228,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Felhound",
    "adds": "The felhound knows where any creature carrying magic (a magical effect, or a magic item on it) stands within 120 ft, without seeing it.",
    "entry": {
      "sense": {
        "kind": "locate",
        "range": 120,
        "units": "ft",
        "detects": {
          "target.carriesMagic": true
        }
      }
    }
  },

  {
    "identifier": "wow-foreman-rhahkzor-whirlwind-maul",
    "name": "Whirlwind Maul",
    "page": 181,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "adds": "Those who fail are shoved 10 feet away and fall prone.",
    "entry": {
      "triggers": [
        {
          "on": "failedSave",
          "do": [
            {
              "type": "move",
              "mode": "push",
              "distance": 10,
              "units": "ft"
            },
            {
              "type": "status",
              "status": "prone"
            }
          ]
        }
      ]
    }
  },

  {
    "identifier": "wow-gelihast-sticky-net",
    "name": "Sticky Net",
    "page": 176,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Gelihast",
    "adds": "A Huge or bigger creature succeeds on the net's Dexterity save without rolling, so only Large or smaller targets get held.",
    "entry": {
      "saveAutoSuccess": {
        "sizeAtLeast": "huge"
      }
    }
  },

  {
    "identifier": "wow-gelihast-intercept",
    "name": "Intercept",
    "page": 176,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Gelihast",
    "adds": "The move made with this legendary action draws no opportunity attacks.",
    "entry": {
      "noOpportunity": "afterUse"
    },
    "partial": {
      "follow-up-action": 1,
      "use-limit": 1
    }
  },

  {
    "identifier": "wow-green-dragonflight-dragon-dream-banishment",
    "name": "Dream Banishment",
    "page": 231,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Green Dragonflight Dragon",
    "adds": "A creature that fails the save vanishes from the battlefield (token and combatant hidden) and comes back on its square when the effect ends at the dragon's next turn.",
    "entry": {
      "banishes": [
        "8J39GOTQNSoSSCYC"
      ]
    }
  },

  {
    "identifier": "wow-hadronox-leech-poison",
    "name": "Leech Poison",
    "page": 170,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Hadronox",
    "adds": "A creature left Poisoned by this action takes the item's own 4d6 poison activity at the start of each of its turns while it stays Poisoned.",
    "entry": {
      "triggers": [
        {
          "on": "endOfTurn",
          "via": "effect",
          "do": [
            {
              "type": "resave"
            }
          ]
        },
        {
          "on": "failedSave",
          "do": [
            {
              "type": "status",
              "status": "poisoned"
            }
          ]
        },
        {
          "on": "startOfTurn",
          "via": "effect",
          "do": [
            {
              "type": "damage",
              "to": "bearer",
              "activity": "8kKpAlNdLARdSlVo"
            }
          ]
        }
      ]
    }
  },

  {
    "identifier": "wow-houndmaster-loksey-aura-of-loyalty",
    "name": "Aura of Loyalty",
    "page": 202,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Houndmaster Loksey",
    "adds": "Copies the item's save-advantage effect onto Beasts within 30 feet while the bearer is not incapacitated; a Beast carrying it gains the temp HP roll at turn start and adds 1d10 to attack damage.",
    "entry": {
      "aura": {
        "affects": "any",
        "types": [
          "beast"
        ],
        "effect": "DXbQojl2JL3t8SvI"
      },
      "triggers": [
        {
          "on": "startOfTurn",
          "via": "effect",
          "do": [
            {
              "type": "damage",
              "to": "bearer",
              "activity": "O7RLCbY3bDeTJhp7"
            }
          ]
        },
        {
          "on": "preDamageRoll",
          "via": "effect",
          "if": {
            "activity.isAttack": true
          },
          "do": [
            {
              "type": "damage",
              "formula": "1d10",
              "damageType": "weapon"
            }
          ]
        }
      ]
    }
  },

  {
    "identifier": "wow-illidan-stormrage-agile-movement",
    "name": "Agile Movement",
    "page": 232,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Illidan Stormrage",
    "adds": "Opportunity Attacks offered against the holder are rolled with Disadvantage, as the engine does for Speedy.",
    "entry": {
      "opportunityDisadvantage": true
    }
  },

  {
    "identifier": "wow-jaina-proudmoore-master-of-frost",
    "name": "Master of Frost",
    "page": 234,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Jaina Proudmoore",
    "adds": "Cold damage from her staff, Ice Shard, Shattering Lance and Frost Nova is applied in full to a creature that resists cold.",
    "entry": {
      "ignoresResistance": {
        "types": [
          "cold"
        ],
        "if": {
          "activity.identifier": [
            "staff-of-antonidas",
            "ice-shard",
            "shattering-lance",
            "frost-nova",
            "wow-jaina-proudmoore-staff-of-antonidas",
            "wow-jaina-proudmoore-ice-shard",
            "wow-jaina-proudmoore-shattering-lance",
            "wow-jaina-proudmoore-frost-nova"
          ]
        }
      }
    }
  },

  {
    "identifier": "wow-krikthir-the-gatewatcher-curse-of-fatigue",
    "name": "Curse of Fatigue",
    "page": 169,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "adds": "The curse this legendary action places ends on every bearer as soon as Krik'thir drops to 0 HP, instead of lasting with no end.",
    "entry": {
      "endsWhen": {
        "zeroHp": "caster"
      }
    }
  },

  {
    "identifier": "wow-lich-king-arthas-defile",
    "name": "Defile",
    "page": 235,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Lich King Arthas",
    "adds": "The curse is removed at the close of the bearer's following turn, and its removal fires the burst activity at every creature within 10 feet of the bearer.",
    "entry": {
      "effectEnds": {
        "4Me0ktecGhhqzE0c": "bearerTurnEnd"
      },
      "endActivity": {
        "4Me0ktecGhhqzE0c": {
          "activity": "EqONPihMH9zboMam",
          "radius": 10,
          "units": "ft"
        }
      }
    }
  },

  {
    "identifier": "wow-lord-godfrey-cursed-bullet",
    "name": "Cursed Bullet",
    "page": 213,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Lord Godfrey",
    "adds": "A hit poisons the target, who saves again at the end of each turn to shake it off.",
    "entry": {
      "triggers": [
        {
          "on": "startOfTurn",
          "via": "effect",
          "do": [
            {
              "type": "damage",
              "to": "bearer",
              "activity": "1jZ4cXUPX4ECYjJP"
            }
          ]
        },
        {
          "on": "hit",
          "do": [
            {
              "type": "status",
              "status": "poisoned"
            }
          ]
        },
        {
          "on": "endOfTurn",
          "via": "effect",
          "do": [
            {
              "type": "resave"
            }
          ]
        }
      ]
    }
  },

  {
    "identifier": "wow-nightmare-corrupted-green-dragon-dream-banishment",
    "name": "Dream Banishment",
    "page": 231,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Nightmare-Corrupted Green Dragon",
    "adds": "A creature that fails the save vanishes from the battlefield (token and combatant hidden) and comes back on its square when the effect ends at the dragon's next turn.",
    "entry": {
      "banishes": [
        "8J39GOTQNSoSSCYC"
      ]
    }
  },

  {
    "identifier": "wow-nraqi-faceless-general-draining-whispers",
    "name": "Draining Whispers",
    "page": 245,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "adds": "Only creatures that are currently Stunned are touched by the area; any other creature in it makes no save and gains nothing.",
    "entry": {
      "targets": {
        "unaffectedIf": {
          "not": {
            "target.hasStatus": "stunned"
          }
        }
      }
    }
  },

  {
    "identifier": "wow-old-ironbark-natures-fury",
    "name": "Nature’s Fury",
    "page": 189,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Old Ironbark",
    "adds": "The blinding and deafening from a failed save end as the user's next turn begins.",
    "entry": {
      "effectEnds": {
        "aXBUs1m8sNdpZUhP": "casterTurnStart"
      }
    }
  },

  {
    "identifier": "wow-pandarian-dragon-turtle-bite",
    "name": "Bite",
    "page": 104,
    "kind": "monster",
    "status": "validated",
    "handledIn": "table",
    "origin": "Pandarian Dragon Turtle",
    "adds": "A hit leaves a Large or smaller target grappled.",
    "entry": {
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
            }
          ]
        }
      ]
    },
    "carries": {
      "from": "bite",
      "keys": [
        "drain"
      ]
    }
  },

  {
    "identifier": "wow-prince-tortheldrin-fel-rush",
    "name": "Fel Rush",
    "page": 193,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Prince Tortheldrin",
    "adds": "His movement from this action provokes no opportunity attacks.",
    "entry": {
      "noOpportunity": "afterUse"
    },
    "partial": {
      "no-key": 1
    }
  },

  {
    "identifier": "wow-pustulant-monstrosity-pestilent-pustules",
    "name": "Pestilent Pustules",
    "page": 213,
    "kind": "monster",
    "status": "validated",
    "handledIn": "table",
    "origin": "Pustulant Monstrosity",
    "adds": "A creature landing a melee hit on it takes the poison damage of this feature.",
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
              "activity": "ygrSWyW74qN5CGhi"
            }
          ]
        }
      ]
    }
  },

  {
    "identifier": "wow-ragnaros-magma-blast",
    "name": "Magma Blast",
    "page": 249,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Ragnaros",
    "adds": "A creature that succeeds on the save against the blast is set burning as well, not only one that fails.",
    "entry": {
      "triggers": [
        {
          "on": "savedSave",
          "do": [
            {
              "type": "status",
              "status": "burning"
            }
          ]
        }
      ]
    }
  },

  {
    "identifier": "wow-ragnaros-submerge",
    "name": "Submerge",
    "page": 249,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Ragnaros",
    "adds": "While Ragnaros carries the Submerged effect of his reaction, the engine plays the item's fixed 30-point heal on him each time his turn begins.",
    "entry": {
      "triggers": [
        {
          "on": "isDamaged",
          "do": [
            {
              "type": "use",
              "activity": "oFAuuaf4LbvUTQv2"
            }
          ]
        },
        {
          "on": "startOfTurn",
          "via": "effect",
          "do": [
            {
              "type": "damage",
              "to": "bearer",
              "activity": "fC6U99U5hu4JBeZt"
            }
          ]
        }
      ]
    }
  },

  {
    "identifier": "wow-ragnaros-master-of-flames",
    "name": "Master of Flames",
    "page": 249,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Ragnaros",
    "adds": "Fire damage from Wrath of Ragnaros, Magma Blast, his aura, his hammer smash and his elemental fire lands in full on fire-resistant creatures.",
    "entry": {
      "ignoresResistance": {
        "types": [
          "fire"
        ],
        "if": {
          "activity.identifier": [
            "fire-aura",
            "sulfuras-smash",
            "elemental-fire",
            "magma-blast",
            "wrath-of-ragnaros",
            "wow-ragnaros-fire-aura",
            "wow-ragnaros-sulfuras-smash",
            "wow-ragnaros-elemental-fire",
            "wow-ragnaros-magma-blast",
            "wow-ragnaros-wrath-of-ragnaros"
          ]
        }
      }
    }
  },

  {
    "identifier": "wow-scarlet-commander-mograine-consecrated-aura",
    "name": "Consecrated Aura",
    "page": 205,
    "kind": "monster",
    "status": "validated",
    "handledIn": "table",
    "origin": "Scarlet Commander Mograine",
    "adds": "At the end of each of its turns, every creature close by takes the aura's radiant damage.",
    "entry": {
      "emanation": {
        "on": "ownTurnEnd",
        "activity": "WekLVYAhiX1OTXox"
      }
    },
    "partial": {
      "no-key": 1
    }
  },

  {
    "identifier": "wow-springvales-specter-screams-of-the-past",
    "name": "Screams of the Past",
    "page": 211,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "adds": "Each creature that fails the specter's Constitution save has its Concentration ended by the engine, on top of the psychic damage the item already deals.",
    "entry": {
      "triggers": [
        {
          "on": "failedSave",
          "do": [
            {
              "type": "breakConcentration"
            }
          ]
        }
      ]
    }
  },

  {
    "identifier": "wow-sylvanas-windrunner-veil-of-darkness",
    "name": "Veil of Darkness",
    "page": 254,
    "kind": "monster",
    "status": "validated",
    "handledIn": "table",
    "origin": "Sylvanas Windrunner",
    "adds": "A creature entering the dark sphere or starting its turn inside it makes the save again.",
    "entry": {
      "triggers": [
        {
          "on": [
            "enter",
            "turnStart"
          ],
          "do": [
            {
              "type": "replay",
              "activity": "jEKn9hlP2ADZQwxe"
            }
          ]
        }
      ]
    },
    "partial": {
      "no-key": 3,
      "use-limit": 1
    }
  },

  {
    "identifier": "wow-thrall-spirit-wolf-strike",
    "name": "Spirit Wolf Strike",
    "page": 255,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Thrall",
    "adds": "A creature failing the save carries an engine mark of this feature; Thrall's attack rolls against a marked creature get Advantage, and the mark drops when his next turn ends.",
    "entry": {
      "effectEnds": {
        "mark:wow-thrall-spirit-wolf-strike": "casterTurnEnd"
      },
      "triggers": [
        {
          "on": "failedSave",
          "do": [
            {
              "type": "mark",
              "mark": "wow-thrall-spirit-wolf-strike",
              "label": "Marque.WolfStrike",
              "seconds": 12
            }
          ]
        },
        {
          "on": "preAttackRoll",
          "if": {
            "target.hasMark": "wow-thrall-spirit-wolf-strike"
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
    "identifier": "breath-of-eons",
    "name": "Breath of Eons",
    "page": null,
    "kind": "spell",
    "status": "validated",
    "compendium": {
      "package": "dnd-world-warcraft",
      "id": "wowsplBreathEons"
    },
    "handledIn": "table",
    "adds": "While the spell's flight effect is on the caster, its movement draws no opportunity attacks.",
    "entry": {
      "noOpportunity": "whileEffect"
    },
    "partial": {
      "ongoing-effect": 1,
      "table-ruling": 1,
      "use-limit": 1
    }
  },

  {
    "identifier": "dream-flight",
    "name": "Dream Flight",
    "page": 31,
    "kind": "spell",
    "status": "validated",
    "handledIn": "table",
    "adds": "While the spell's flight effect is on the caster, its movement draws no opportunity attacks.",
    "entry": {
      "noOpportunity": "whileEffect"
    },
    "partial": {
      "table-ruling": 1,
      "use-limit": 1
    }
  },

  {
    "identifier": "eruption",
    "name": "Eruption",
    "page": 32,
    "kind": "spell",
    "status": "validated",
    "handledIn": "table",
    "adds": "Places the 20-foot sphere and leaves its ground hard to cross until the end of the caster's next turn.",
    "entry": {
      "selfZone": {
        "XST23YKVvvXOrXoa": {
          "type": "sphere",
          "size": 20,
          "units": "ft"
        }
      },
      "difficultTerrain": {
        "lingers": "casterNextTurnEnd"
      }
    }
  },

  {
    "identifier": "hand-of-guldan",
    "name": "Hand of Gul'dan",
    "page": 65,
    "kind": "spell",
    "status": "validated",
    "handledIn": "table",
    "adds": "Entering the sphere or ending a turn there forces the spirit save, once a turn.",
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
              "activity": "OViUGo29ghlddB21"
            }
          ]
        }
      ]
    }
  },

  {
    "identifier": "rain-of-fire",
    "name": "Rain of Fire",
    "page": 65,
    "kind": "spell",
    "status": "validated",
    "handledIn": "table",
    "adds": "A creature entering the burning area or ending its turn in it saves again, once per turn.",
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
              "activity": "53hD1qnuFp9nctJP"
            }
          ]
        }
      ]
    },
    "partial": {
      "no-key": 2
    }
  }
]);
