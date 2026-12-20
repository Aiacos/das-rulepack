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
    "identifier": "primordial-bond",
    "name": "Primordial Bond",
    "page": null,
    "kind": "feature",
    "status": "played",
    "compendium": {
      "package": "dnd-world-warcraft",
      "id": "wowbrbPrimorBond"
    },
    "handledIn": "table",
    "origin": "Path of the Elements 10",
    "adds": "The item's three elemental resistances are placed on the barbarian when Rage starts and removed when it ends.",
    "entry": {
      "duringRage": {
        "post": [
          "8BrCWtH3kYbkESmD"
        ],
        "copiesEnd": true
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
    "status": "played",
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
    "identifier": "aura-of-deathly-endurance",
    "name": "Aura of Deathly Endurance",
    "page": null,
    "kind": "feature",
    "status": "played",
    "compendium": {
      "package": "dnd-world-warcraft",
      "id": "wowpdnAuraDeathl"
    },
    "handledIn": "table",
    "origin": "Oath of the Ebon Blade 7",
    "adds": "The paladin and allies inside the paladin's aura radius gain cold, necrotic and psychic Resistance, kept up as they move in and out.",
    "entry": {
      "aura": {
        "includeSelf": true,
        "affects": "ally",
        "radiusFormula": "@scale.paladin.aura",
        "radius": 10,
        "units": "ft",
        "changes": [
          {
            "key": "system.traits.dr.value",
            "value": "cold",
            "type": "add"
          },
          {
            "key": "system.traits.dr.value",
            "value": "necrotic",
            "type": "add"
          },
          {
            "key": "system.traits.dr.value",
            "value": "psychic",
            "type": "add"
          }
        ]
      }
    }
  },

  {
    "identifier": "lightbringers-aura",
    "name": "Lightbringer's Aura",
    "page": null,
    "kind": "feature",
    "status": "played",
    "compendium": {
      "package": "dnd-world-warcraft",
      "id": "wowpdnLightbAura"
    },
    "handledIn": "table",
    "origin": "Oath of the Holy 7",
    "adds": "After the paladin casts any spell that restores hit points, the feature's own d6 heal is offered on one of that spell's targets.",
    "entry": {
      "afterCast": {
        "activity": "E4ZbFUrCN4oEHVvR",
        "does": "heal",
        "target": "spellTarget"
      }
    }
  },

  {
    "identifier": "soul-shatter",
    "name": "Soul Shatter",
    "page": null,
    "kind": "feature",
    "status": "played",
    "compendium": {
      "package": "dnd-world-warcraft",
      "id": "wowrngSoulShatte"
    },
    "handledIn": "table",
    "origin": "Demon Hunter 15",
    "adds": "At the bearer's first Initiative of a combat, Soul Fragments with no use left gets one use back; with one or more left, nothing.",
    "entry": {
      "regainOnInitiative": {
        "item": "soul-fragments",
        "upTo": 1
      }
    }
  },

  {
    "identifier": "soul-fragments",
    "name": "Soul Fragments",
    "page": null,
    "kind": "feature",
    "status": "played",
    "compendium": {
      "package": "dnd-world-warcraft",
      "id": "wowrngSoulFragme"
    },
    "handledIn": "table",
    "origin": "Demon Hunter 3",
    "adds": "A hostile creature the bearer sees drop to 0 HP within 30 ft offers the item's regain activity as a Reaction; the extra +1 fragment the data gave back at every Initiative is removed.",
    "entry": {
      "dataFixes": [
        {
          "path": "system.uses.recovery",
          "from": [
            {
              "period": "lr",
              "type": "recoverAll"
            },
            {
              "period": "initiative",
              "type": "formula",
              "formula": "1"
            }
          ],
          "value": [
            {
              "period": "lr",
              "type": "recoverAll"
            }
          ]
        }
      ],
      "triggers": [
        {
          "on": "seesDrop",
          "if": {
            "target.allied": false,
            "source.nearSelf": {
              "distance": 30,
              "units": "ft"
            }
          },
          "do": [
            {
              "type": "use",
              "activity": "DQB8FITq9o0UjzBh",
              "target": "self"
            }
          ]
        }
      ]
    }
  },

  {
    "identifier": "cinnamon-dragon",
    "name": "Cinnamon Dragon",
    "page": null,
    "kind": "item",
    "status": "played",
    "compendium": {
      "package": "dnd-world-warcraft",
      "id": "wowmnkCinnamDrag"
    },
    "handledIn": "table",
    "adds": "A creature failing the save against the fiery exhalation becomes Poisoned, and the condition drops when its following turn ends.",
    "entry": {
      "triggers": [
        {
          "on": "failedSave",
          "do": [
            {
              "type": "status",
              "status": "poisoned"
            }
          ]
        }
      ],
      "effectEnds": {
        "status:poisoned": "bearerTurnEnd"
      }
    }
  },

  {
    "identifier": "crown-of-the-ogre-king",
    "name": "Crown of the Ogre King",
    "page": null,
    "kind": "item",
    "status": "played",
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
    "identifier": "doomhammer",
    "name": "Doomhammer",
    "page": null,
    "kind": "item",
    "status": "played",
    "compendium": {
      "package": "dnd-world-warcraft",
      "id": "wowDoomhammer000"
    },
    "handledIn": "table",
    "adds": "The doubled-speed effect is put on the bearer when a Rage starts and removed when it ends; copies placed outside Rage are cleared.",
    "entry": {
      "duringRage": {
        "post": [
          "ebxMhGm0o3Iai3kk"
        ],
        "disable": [
          "ebxMhGm0o3Iai3kk"
        ],
        "copiesEnd": true
      }
    }
  },

  {
    "identifier": "drunkards-luck",
    "name": "Drunkard's Luck",
    "page": null,
    "kind": "item",
    "status": "played",
    "compendium": {
      "package": "dnd-world-warcraft",
      "id": "wowmnkDrunkaLuck"
    },
    "handledIn": "table",
    "adds": "Using the plain Drink activity gives the drinker Heroic Inspiration when it has none.",
    "entry": {
      "givesInspiration": {
        "activity": "R2iRjI8MfcNTCMeO",
        "self": true
      }
    }
  },

  {
    "identifier": "flask-of-the-titans",
    "name": "Flask of the Titans",
    "page": null,
    "kind": "item",
    "status": "played",
    "compendium": {
      "package": "dnd-world-warcraft",
      "id": "wowFlaskOfTheTit"
    },
    "handledIn": "table",
    "adds": "The drink's raised maximum lands before its fixed healing, so a drinker already at full health still gains the 30 points.",
    "entry": {
      "effectsFirst": true
    }
  },

  {
    "identifier": "frostmourne",
    "name": "Frostmourne",
    "page": 109,
    "kind": "item",
    "status": "played",
    "handledIn": "table",
    "adds": "A creature the blade drops to 0 hit points is dead at once; a paladin wielder's allies within the paladin aura radius carry the cold immunity copy.",
    "entry": {
      "killsAtZero": true,
      "aura": {
        "affects": "ally",
        "includeSelf": false,
        "effect": "crqMpilHQ6BfNjqx",
        "radiusFormula": "@scale.paladin.aura",
        "units": "ft"
      }
    }
  },

  {
    "identifier": "judgment-armor",
    "name": "Judgment Armor",
    "page": 110,
    "kind": "item",
    "status": "played",
    "handledIn": "table",
    "adds": "While the armor is worn, attacks against its wearer by aberrations, celestials, elementals, fey, fiends and undead have Disadvantage.",
    "entry": {
      "triggers": [
        {
          "on": "preAttackRoll",
          "defends": true,
          "if": {
            "source.creatureType": [
              "aberration",
              "celestial",
              "elemental",
              "fey",
              "fiend",
              "undead"
            ]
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
    "identifier": "rod-of-the-sleepwalker",
    "name": "Rod of the Sleepwalker",
    "page": null,
    "kind": "item",
    "status": "played",
    "compendium": {
      "package": "dnd-world-warcraft",
      "id": "wowRodoftheSlem1"
    },
    "handledIn": "table",
    "adds": "The rod's domination casting has no hold on a creature immune to Exhaustion or one that trances instead of sleeping (elves).",
    "entry": {
      "spellTargets": {
        "ZcPOgZzdlv1FXyvX": {
          "unaffectedIf": {
            "any": [
              {
                "target.immuneTo": "exhaustion"
              },
              {
                "target.hasFeature": "trance"
              }
            ]
          }
        }
      }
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
    "identifier": "wow-akumai-multiattack",
    "name": "Multiattack",
    "page": 177,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "adds": "Declares the Multiattack plan as three Bite strikes, the head count the stat block gives, instead of the open-ended count the engine reads.",
    "entry": {
      "multiattackPlan": {
        "options": [
          [
            {
              "n": 3,
              "refs": [
                "name:bite",
                "identifier:bite"
              ]
            }
          ]
        ]
      }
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
    "identifier": "wow-alleria-windrunner-spatial-rift",
    "name": "Spatial Rift",
    "page": 217,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Alleria Windrunner",
    "adds": "Taking the reaction when struck cuts that attack's damage in half, on top of the hit window and short teleport the engine already reads.",
    "entry": {
      "triggers": [
        {
          "on": "isHit",
          "do": [
            {
              "type": "use",
              "activity": "dfJudeVGQGnOyivh"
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
    ]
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
    "identifier": "wow-arcanist-doan-arcane-bubble",
    "name": "Arcane Bubble",
    "page": 203,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Arcanist Doan",
    "adds": "At 0 Hit Points the engine holds the mage up and asks; yes plays the trait's activity on him (use spent, Legendary Resistance refilled, both effects placed) and sets him to his Hit Point maximum.",
    "entry": {
      "atZero": {
        "activity": "r6KfwuuzKhKVxKC5"
      },
      "revivesFull": true
    }
  },

  {
    "identifier": "wow-baron-ashbury-dark-archangel-form",
    "name": "Dark Archangel Form",
    "page": 209,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Baron Ashbury",
    "adds": "At 0 Hit Points the engine holds the baron up and asks; yes spends the trait's use and sets him back to his Hit Point maximum instead of dying.",
    "entry": {
      "atZero": {
        "activity": "t3j5f74M3jRJvPvc"
      },
      "revivesFull": true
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
    "identifier": "wow-cat-form-pounce",
    "name": "Pounce",
    "page": 24,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Cat Form",
    "adds": "On a hit with this attack the engine's on-hit window offers Pounce; taken, a Large or smaller target is knocked Prone.",
    "entry": {
      "hitRider": {
        "status": "prone",
        "sizeAtMost": "lg",
        "item": "wow-cat-form-pounce"
      }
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
    "identifier": "wow-crimson-proto-whelp-sting",
    "name": "Sting",
    "page": null,
    "kind": "monster",
    "status": "played",
    "compendium": {
      "package": "dnd-world-warcraft",
      "id": "wowCrimsonProtow.mmSting000000000"
    },
    "handledIn": "table",
    "origin": "Crimson Proto-Whelp",
    "adds": "The poison effect of a failed save also knocks the target out; damage to it, or a neighbour spending its action, ends the effect.",
    "entry": {
      "actionEnds": {
        "q8stMoNP0ENULsOn": {
          "by": "other",
          "verb": "wake"
        }
      },
      "effectStatuses": {
        "q8stMoNP0ENULsOn": [
          "unconscious"
        ]
      },
      "triggers": [
        {
          "on": "isDamaged",
          "via": "effect",
          "fromEffect": "q8stMoNP0ENULsOn",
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
    "identifier": "wow-gelihast-multiattack",
    "name": "Multiattack",
    "page": 176,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Gelihast",
    "adds": "Declares the Multiattack plan: four blade strikes, or two strikes plus one net, so the net fits the same action in place of two strikes.",
    "entry": {
      "multiattackPlan": {
        "options": [
          [
            {
              "n": 4,
              "refs": [
                "name:scimitar",
                "identifier:scimitar"
              ]
            }
          ],
          [
            {
              "n": 2,
              "refs": [
                "name:scimitar",
                "identifier:scimitar"
              ]
            },
            {
              "n": 1,
              "refs": [
                "name:sticky net",
                "identifier:sticky-net"
              ]
            }
          ]
        ]
      }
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
    "identifier": "wow-gilnid-repair-prototype",
    "name": "Repair Prototype",
    "page": 182,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Gilnid",
    "adds": "The repair heals only a Construct: any other creature targeted is left unaffected and regains nothing.",
    "entry": {
      "targets": {
        "types": [
          "construct"
        ]
      }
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
    "identifier": "wow-high-inquisitor-sally-whitemane-spirit-guardians",
    "name": "Spirit Guardians",
    "page": 205,
    "kind": "monster",
    "status": "validated",
    "handledIn": "table",
    "origin": "High Inquisitor Sally Whitemane",
    "adds": "Each enemy that begins its turn near her is subjected to the radiant save of the aura.",
    "entry": {
      "emanation": {
        "on": "turnStart",
        "affects": "enemy"
      }
    },
    "carries": {
      "from": "spirit-guardians",
      "keys": [
        "quietPose",
        "triggers",
        "zoneBound"
      ]
    },
    "partial": {
      "no-key": 2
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
    "identifier": "wow-illidan-stormrage-multiattack",
    "name": "Multiattack",
    "page": 232,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Illidan Stormrage",
    "adds": "Declares the Multiattack plan: one Flame Crash and two Warglaive strikes, where Shadow Blast may take the Flame Crash slot only.",
    "entry": {
      "multiattackPlan": {
        "options": [
          [
            {
              "n": 1,
              "refs": [
                "name:flame crash",
                "identifier:flame-crash"
              ]
            },
            {
              "n": 2,
              "refs": [
                "name:warglaive",
                "identifier:warglaive"
              ]
            }
          ]
        ],
        "replace": [
          {
            "n": 1,
            "refs": [
              "name:shadow blast",
              "identifier:shadow-blast"
            ],
            "of": [
              "name:flame crash",
              "identifier:flame-crash"
            ]
          }
        ]
      }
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
    "identifier": "wow-krikthir-the-gatewatcher-multiattack",
    "name": "Multiattack",
    "page": 169,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "adds": "Declares the Multiattack plan: one Bite and two Claw strikes, where Mind Web may take one Claw slot.",
    "entry": {
      "multiattackPlan": {
        "options": [
          [
            {
              "n": 1,
              "refs": [
                "name:bite",
                "identifier:bite"
              ]
            },
            {
              "n": 2,
              "refs": [
                "name:claw",
                "identifier:claw"
              ]
            }
          ]
        ],
        "replace": [
          {
            "n": 1,
            "refs": [
              "name:mind web",
              "identifier:mind-web"
            ],
            "of": [
              "name:claw",
              "identifier:claw"
            ]
          }
        ]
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
    "identifier": "wow-nerubian-warrior-multiattack",
    "name": "Multiattack",
    "page": 242,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Nerubian Warrior",
    "adds": "Declares the Multiattack plan: a bite and two claw strikes in one action, where Web Strand may take the place of one claw strike.",
    "entry": {
      "multiattackPlan": {
        "options": [
          [
            {
              "n": 1,
              "refs": [
                "name:bite",
                "identifier:bite"
              ]
            },
            {
              "n": 2,
              "refs": [
                "name:claw",
                "identifier:claw"
              ]
            }
          ]
        ],
        "replace": [
          {
            "n": 1,
            "refs": [
              "name:web strand",
              "identifier:web-strand"
            ],
            "of": [
              "name:claw",
              "identifier:claw"
            ]
          }
        ]
      }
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
        "dataFixes",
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
    "identifier": "wow-prince-tortheldrin-fel-metamorphosis",
    "name": "Fel Metamorphosis",
    "page": 193,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Prince Tortheldrin",
    "adds": "When damage would drop the prince to 0 HP he stays up at 1 HP instead, spends the trait's once-per-rest use and gains the item's Fel Form effect (Large fiend, fly speed).",
    "entry": {
      "endurance": {
        "effect": "TiXcs0qXSTpBQNoM"
      }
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
    "identifier": "wow-red-dragonflight-dragon-renewing-flame",
    "name": "Renewing Flame",
    "page": 251,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Red Dragonflight Dragon",
    "adds": "After the legendary heal, one listed condition present on the targeted creature is removed, the dragon's owner picking it when several apply.",
    "entry": {
      "cures": [
        "blinded",
        "deafened",
        "paralyzed",
        "poisoned"
      ]
    }
  },

  {
    "identifier": "wow-scarlet-champion-herod-heroic-leap",
    "name": "Heroic Leap",
    "page": 204,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Scarlet Champion Herod",
    "adds": "The bonus action leaves a mark on Herod: while it lasts his jump reaches 30 feet for 10 feet of movement, and his first attack roll gains Advantage and spends it; it ends with his turn.",
    "entry": {
      "jump": {
        "fixed": {
          "distance": 30,
          "cost": 10,
          "from": "effect"
        }
      },
      "trace": {
        "activity": "Ryw1bHmI3613xJDe",
        "show": true
      },
      "triggers": [
        {
          "on": "preAttackRoll",
          "via": "effect",
          "if": {
            "source.hasEffect": "wow-scarlet-champion-herod-heroic-leap"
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
    "identifier": "expendable-minions",
    "name": "Expendable Minions",
    "page": null,
    "kind": "option",
    "status": "played",
    "compendium": {
      "package": "dnd-world-warcraft",
      "id": "wowinvExpendMini"
    },
    "handledIn": "table",
    "adds": "When a creature the warlock summoned drops to 0 HP, a free prompt offers the item's heal, aimed at the warlock",
    "entry": {
      "triggers": [
        {
          "on": "seesDrop",
          "free": true,
          "if": {
            "source.summonedByTarget": true
          },
          "do": [
            {
              "type": "use",
              "target": "self",
              "activity": "3JAVMSE6NX9YDzuO",
              "free": true
            }
          ]
        }
      ]
    }
  },

  {
    "identifier": "pact-of-the-legion",
    "name": "Pact of the Legion",
    "page": null,
    "kind": "option",
    "status": "played",
    "compendium": {
      "package": "dnd-world-warcraft",
      "id": "wowinvPactLegion"
    },
    "handledIn": "table",
    "adds": "The pact's Fel Imp is a familiar to the engine: it joins the running combat on its own Initiative, gets no attacking basic actions, sees, and can go to and come back from its pocket.",
    "entry": {
      "summon": {
        "initiative": "own",
        "familiar": true
      }
    }
  },

  {
    "identifier": "wow-warding-maneuver",
    "name": "Warding Maneuver",
    "page": null,
    "kind": "option",
    "status": "played",
    "compendium": {
      "package": "dnd-world-warcraft",
      "id": "wowmnvWardinMane"
    },
    "handledIn": "table",
    "adds": "Reaction window when the bearer, or a seen creature beside it, is hit: one Superiority Die spent, a d8 raised on the AC against that blow, and half damage if it still lands.",
    "entry": {
      "triggers": [
        {
          "on": "isHit",
          "do": [
            {
              "type": "use",
              "activity": "aYHl0JEVE8QADein",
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
              "activity": "aYHl0JEVE8QADein",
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
    }
  },

  {
    "identifier": "touch-of-the-grave",
    "name": "Touch of the Grave",
    "page": null,
    "kind": "species",
    "status": "played",
    "compendium": {
      "package": "dnd-world-warcraft",
      "id": "wowsptTouchGrave"
    },
    "handledIn": "table",
    "origin": "Forsaken",
    "adds": "After the bearer deals damage with an engine-resolved activity, the item's Necrotic activity is offered on that creature at no action cost, and the bearer regains the Necrotic hit points it deals.",
    "entry": {
      "triggers": [
        {
          "on": "dealsDamage",
          "free": true,
          "if": {
            "not": {
              "activity.id": "H8XsRGtdupPpVDjS"
            }
          },
          "do": [
            {
              "type": "use",
              "activity": "H8XsRGtdupPpVDjS",
              "target": "source",
              "free": true
            }
          ]
        }
      ],
      "lifesteal": {
        "damageType": "necrotic"
      }
    }
  },

  {
    "identifier": "fury-of-the-small",
    "name": "Fury of the Small",
    "page": null,
    "kind": "species",
    "status": "played",
    "compendium": {
      "package": "dnd-world-warcraft",
      "id": "wowsptFurySmall0"
    },
    "handledIn": "table",
    "origin": "Goblin",
    "adds": "On an attack or spell attack that hits a creature bigger than the goblin, the engine offers the Proficiency Bonus as extra damage of the hit's own type, once per turn, spending the activity's use.",
    "entry": {
      "triggers": [
        {
          "on": "preDamageRoll",
          "oncePerTurn": true,
          "ask": {
            "uses": "6YtFBetbUYWlL1Ud"
          },
          "if": {
            "all": [
              {
                "any": [
                  {
                    "activity.isAttack": true
                  },
                  {
                    "activity.isSpell": true
                  }
                ]
              },
              {
                "not": {
                  "target.sizeAtMost": "source"
                }
              }
            ]
          },
          "do": [
            {
              "type": "damage",
              "formula": "@prof",
              "damageType": "weapon"
            }
          ]
        }
      ]
    }
  },

  {
    "identifier": "built-for-success",
    "name": "Built for Success",
    "page": null,
    "kind": "species",
    "status": "played",
    "compendium": {
      "package": "dnd-world-warcraft",
      "id": "wowsptBuiltSucce"
    },
    "handledIn": "table",
    "origin": "Mechagnome",
    "adds": "After a failed attack or save, any ability check, or initiative, the bearer is offered a d4 added to the total; the trait's utility activity pays one use.",
    "entry": {
      "rollBonus": {
        "activity": "zaqNXlt4BWVqagDV",
        "on": [
          "attack",
          "save",
          "check",
          "initiative"
        ],
        "formula": "1d4"
      }
    }
  },

  {
    "identifier": "highmountain-tauren-lineage",
    "name": "Highmountain Tauren",
    "page": null,
    "kind": "species",
    "status": "played",
    "compendium": {
      "package": "dnd-world-warcraft",
      "id": "wowsptHighmouTau"
    },
    "handledIn": "table",
    "origin": "Tauren",
    "adds": "The trample action's save now deals proficiency plus Strength bludgeoning on a failure and nothing on a success, knocks Prone, and frees the turn from Opportunity Attacks.",
    "entry": {
      "noOpportunity": "afterUse",
      "saveDamage": {
        "P4phBA7a93gt7XKG": "none"
      },
      "triggers": [
        {
          "on": "failedSave",
          "if": {
            "activity.id": "P4phBA7a93gt7XKG"
          },
          "do": [
            {
              "type": "status",
              "status": "prone"
            }
          ]
        }
      ],
      "dataFixes": [
        {
          "path": "system.activities.P4phBA7a93gt7XKG.damage.parts",
          "from": [
            {
              "types": [
                "bludgeoning"
              ]
            }
          ],
          "value": [
            {
              "bonus": "@prof+@abilities.str.mod",
              "types": [
                "bludgeoning"
              ]
            }
          ]
        }
      ]
    }
  },

  {
    "identifier": "bloodied-frenzy",
    "name": "Bloodied Frenzy",
    "page": null,
    "kind": "species",
    "status": "played",
    "compendium": {
      "package": "dnd-world-warcraft",
      "id": "wowsptBloodieFre"
    },
    "handledIn": "table",
    "origin": "Troll",
    "adds": "The troll's attack rolls get Advantage only while it carries the Bloodied status; the always-on effect of the item is switched off.",
    "entry": {
      "triggers": [
        {
          "on": "preAttackRoll",
          "if": {
            "source.hasStatus": "bloodied"
          },
          "do": [
            {
              "type": "advantage"
            }
          ]
        }
      ],
      "dataFixes": [
        {
          "effect": "QtlWSr21GxUoat4k",
          "path": "disabled",
          "from": false,
          "value": true
        }
      ]
    }
  },

  {
    "identifier": "blistering-scales",
    "name": "Blistering Scales",
    "page": 31,
    "kind": "spell",
    "status": "played",
    "handledIn": "table",
    "adds": "The bearer of the scales effect, hit by a melee attack, sends the item's 1d8 fire damage activity back at the attacker.",
    "entry": {
      "triggers": [
        {
          "on": "isHit",
          "via": "effect",
          "fromEffect": "wlql2Mgtg11yXIUe",
          "if": {
            "activity.isMelee": true
          },
          "do": [
            {
              "type": "damage",
              "to": "source",
              "activity": "EY7MEHArgBcyHrrL"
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
    "identifier": "consecration",
    "name": "Consecration",
    "page": 49,
    "kind": "spell",
    "status": "played",
    "handledIn": "table",
    "adds": "The cast places a 15 ft zone on the caster, and each enemy that begins its turn inside is hit by the item's radiant damage activity.",
    "entry": {
      "selfZone": {
        "Ej7hAqis4LkQMmUk": {
          "type": "radius",
          "size": 15,
          "units": "ft"
        }
      },
      "zoneAffects": "enemy",
      "triggers": [
        {
          "on": "turnStart",
          "do": [
            {
              "type": "replay",
              "activity": "9lOyuFmsKH1AUpgl"
            }
          ]
        }
      ]
    }
  },

  {
    "identifier": "curse-of-agony",
    "name": "Curse of Agony",
    "page": 64,
    "kind": "spell",
    "status": "played",
    "handledIn": "table",
    "adds": "The cursed creature rolls the Constitution save again when each of its turns ends, and the Cursed effect is removed when it succeeds.",
    "entry": {
      "triggers": [
        {
          "on": "endOfTurn",
          "via": "effect",
          "fromEffect": "pmIT8UTOgSb3kLf7",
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
    "identifier": "demon-spikes",
    "name": "Demon Spikes",
    "page": 19,
    "kind": "spell",
    "status": "played",
    "handledIn": "table",
    "adds": "While the spell's armor effect is on the caster, an adjacent attacker landing a melee hit on it takes a flat 10 piercing back.",
    "entry": {
      "triggers": [
        {
          "on": "isHit",
          "via": "effect",
          "fromEffect": "A90ayf5vMs0Dbg78",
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
              "formula": "10",
              "damageType": "piercing"
            }
          ]
        }
      ]
    }
  },

  {
    "identifier": "divine-shield",
    "name": "Divine Shield",
    "page": 49,
    "kind": "spell",
    "status": "played",
    "handledIn": "table",
    "adds": "While the shield's effect is on the caster, a magical effect placed on it afterwards arrives without its Speed reductions.",
    "entry": {
      "keepsSpeed": true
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
    "identifier": "emerald-blossom",
    "name": "Emerald Blossom",
    "page": 32,
    "kind": "spell",
    "status": "played",
    "handledIn": "table",
    "adds": "Conjure Bulb lays a lasting 10-foot area at a chosen point; each time the caster's turn ends, Healing Pulse heals the caster's allies standing in it.",
    "entry": {
      "selfZone": {
        "4dEvWEKyxOB2L6ED": {
          "type": "radius",
          "size": 10,
          "units": "ft"
        }
      },
      "zoneAffects": "ally",
      "casterPulse": {
        "at": "turnEnd",
        "by": [
          {
            "from": 1,
            "to": 600,
            "activity": "XwmhknjrVSQqqHFs"
          }
        ]
      }
    }
  },

  {
    "identifier": "entropic-embrace",
    "name": "Entropic Embrace",
    "page": null,
    "kind": "spell",
    "status": "played",
    "compendium": {
      "package": "dnd-world-warcraft",
      "id": "wowsplEntropEmbr"
    },
    "handledIn": "table",
    "adds": "Casting leaves a trace of the spell on the caster; while it lasts, damage the caster deals offers Touch Damage on the creature hurt, paid by the item's per-turn use.",
    "entry": {
      "trace": {
        "activity": "WQ9inkHmgdVqJ2rW"
      },
      "triggers": [
        {
          "on": "dealsDamage",
          "free": true,
          "if": {
            "self.hasEffect": "entropic-embrace",
            "not": {
              "activity.id": [
                "I3SOH0EKoV8W5AHr",
                "BzToNaX8EKUQw3av"
              ]
            }
          },
          "do": [
            {
              "type": "use",
              "activity": "I3SOH0EKoV8W5AHr",
              "target": "source",
              "free": true
            }
          ]
        }
      ]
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
    "identifier": "flurry",
    "name": "Flurry",
    "page": 41,
    "kind": "spell",
    "status": "played",
    "handledIn": "table",
    "adds": "One cast fires as many ice shards as the slot level (three at 3rd), each its own spell attack chained by the engine; the item's Restrained lands only on a shard that scores a critical hit.",
    "entry": {
      "projectiles": {
        "count": "@item.level",
        "attack": true
      },
      "effectsIf": {
        "hit.critical": true
      }
    }
  },

  {
    "identifier": "freezing-trap",
    "name": "Freezing Trap",
    "page": 37,
    "kind": "spell",
    "status": "played",
    "handledIn": "table",
    "adds": "Using Detonate ends the caster's concentration on the trap, and the Restrained it places drops as soon as its bearer loses hit points from any source.",
    "entry": {
      "endsOnUse": [
        "qjNZXNuEYVm0x6nP"
      ],
      "triggers": [
        {
          "on": "isDamaged",
          "via": "effect",
          "fromEffect": "9CWmqCXmVgGyxwcm",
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
    "identifier": "guided-prayer",
    "name": "Guided Prayer",
    "page": 49,
    "kind": "spell",
    "status": "played",
    "handledIn": "table",
    "adds": "The cast leaves a mark on the caster that gives Advantage to its first attack roll and is spent by it; unused, the mark goes when the caster's following turn ends.",
    "entry": {
      "trace": true,
      "triggers": [
        {
          "on": "preAttackRoll",
          "via": "effect",
          "if": {
            "source.hasEffect": "guided-prayer"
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
              "type": "remove"
            }
          ]
        }
      ]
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
    "identifier": "wow-mass-polymorph",
    "name": "Mass Polymorph",
    "page": 41,
    "kind": "spell",
    "status": "played",
    "handledIn": "table",
    "adds": "Targets whose creature type is outside Beast, Giant, Humanoid and Monstrosity pass the Wisdom save at once, with no roll.",
    "entry": {
      "saveAutoSuccess": {
        "types": [
          "aberration",
          "celestial",
          "construct",
          "dragon",
          "elemental",
          "fey",
          "fiend",
          "ooze",
          "plant",
          "undead"
        ]
      }
    }
  },

  {
    "identifier": "metamorphosis",
    "name": "Metamorphosis",
    "page": 20,
    "kind": "spell",
    "status": "played",
    "handledIn": "table",
    "adds": "While the Havoc effect is on the caster, each hit with a melee weapon attack adds 1d6 fire to the damage roll by itself.",
    "entry": {
      "triggers": [
        {
          "on": "preDamageRoll",
          "via": "effect",
          "fromEffect": "brX1xoLYHNZ10oXV",
          "if": {
            "activity.isAttack": true,
            "activity.weaponKind": [
              "simpleM",
              "martialM"
            ]
          },
          "do": [
            {
              "type": "damage",
              "formula": "1d6",
              "damageType": "fire"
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
  },

  {
    "identifier": "regrowth",
    "name": "Regrowth",
    "page": 26,
    "kind": "spell",
    "status": "played",
    "handledIn": "table",
    "adds": "At the start of each caster turn while concentration on the spell holds, the engine opens targeting for the item's own ongoing 1d8 heal activity.",
    "entry": {
      "atTurnStart": {
        "activity": "bVxDp4OaKrp2pj4z"
      }
    }
  },

  {
    "identifier": "remorseless-winter",
    "name": "Remorseless Winter",
    "page": 15,
    "kind": "spell",
    "status": "played",
    "handledIn": "table",
    "adds": "The 10-foot speed effect is applied to every creature caught, on a success as well as on a failure; the item's own expiry ends it after the bearer's next turn.",
    "entry": {
      "dataFixes": [
        {
          "path": "system.activities.5sfrMohdMMW3ExmV.effects",
          "from": [
            {
              "_id": "sIPukNxn5pV3VEFE",
              "onSave": false
            }
          ],
          "value": [
            {
              "_id": "sIPukNxn5pV3VEFE",
              "onSave": true
            }
          ]
        }
      ]
    }
  },

  {
    "identifier": "sigil-of-chains",
    "name": "Sigil of Chains",
    "page": 20,
    "kind": "spell",
    "status": "played",
    "handledIn": "table",
    "adds": "Each creature that fails the Dexterity save is dragged 10 ft in a line toward the centre of the sigil's area.",
    "entry": {
      "triggers": [
        {
          "on": "failedSave",
          "do": [
            {
              "type": "move",
              "mode": "pull",
              "distance": 10,
              "units": "ft",
              "toward": "area"
            }
          ]
        }
      ]
    }
  },

  {
    "identifier": "sigil-of-flame",
    "name": "Sigil of Flame",
    "page": 21,
    "kind": "spell",
    "status": "played",
    "handledIn": "table",
    "adds": "When the marked creature starts its next turn it makes the Constitution save again and, if it fails, takes the Heat Burst fire damage at the cast level.",
    "entry": {
      "triggers": [
        {
          "on": "startOfTurn",
          "via": "effect",
          "fromEffect": "iWJiRAhKJhfLVKwX",
          "do": [
            {
              "type": "resave",
              "keep": true
            },
            {
              "type": "damage",
              "to": "bearer",
              "activity": "LRqDj37P38hcltvF"
            }
          ]
        }
      ]
    }
  },

  {
    "identifier": "soul-reap",
    "name": "Soul Reap",
    "page": 21,
    "kind": "spell",
    "status": "played",
    "handledIn": "table",
    "adds": "The spell's ranged attack is judged as if the target had no Half or Three-Quarters Cover; Total Cover still blocks it.",
    "entry": {
      "attackIgnoresCover": true
    }
  },

  {
    "identifier": "starfall",
    "name": "Starfall",
    "page": 26,
    "kind": "spell",
    "status": "played",
    "handledIn": "table",
    "adds": "The field lasts a round: whoever walks in or finishes a turn inside is struck once per turn for radiant damage matching the caster's Druid level.",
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
              "activity": "0eslIFVTQGNcpHrT"
            }
          ]
        },
        {
          "on": "preDamageRoll",
          "if": {
            "activity.id": "0eslIFVTQGNcpHrT"
          },
          "do": [
            {
              "type": "damage",
              "formula": "@classes.druid.levels",
              "damageType": "radiant"
            }
          ]
        }
      ],
      "zoneLasts": {
        "seconds": 6
      },
      "dataFixes": [
        {
          "path": "system.activities.0eslIFVTQGNcpHrT.damage.parts",
          "from": [
            {
              "types": [
                "radiant"
              ]
            }
          ],
          "value": [
            {
              "bonus": "0",
              "types": [
                "radiant"
              ]
            }
          ]
        }
      ]
    }
  },

  {
    "identifier": "tree-of-life",
    "name": "Tree of Life",
    "page": 27,
    "kind": "spell",
    "status": "played",
    "handledIn": "table",
    "adds": "While the caster carries an effect of this spell, its attack rolls with Druid spells are made with Advantage.",
    "entry": {
      "triggers": [
        {
          "on": "preAttackRoll",
          "if": {
            "source.hasEffect": "tree-of-life",
            "activity.classSpell": "druid"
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
    "identifier": "upheaval",
    "name": "Upheaval",
    "page": null,
    "kind": "spell",
    "status": "played",
    "compendium": {
      "package": "dnd-world-warcraft",
      "id": "wowsplUpheaval00"
    },
    "handledIn": "table",
    "adds": "Supplies a 20-foot ground circle when the item has no area of its own, and leaves that ground as difficult terrain until the caster's following turn is over.",
    "entry": {
      "selfZone": {
        "5AGOMBNKfYf0moKp": {
          "type": "circle",
          "size": 20,
          "units": "ft"
        }
      },
      "difficultTerrain": {
        "lingers": "casterNextTurnEnd"
      }
    }
  }
]);
