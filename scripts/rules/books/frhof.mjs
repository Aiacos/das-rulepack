// Generated from registry/frhof.json by npm run build:rules — do not edit.
import { book } from "../book.mjs";

export const BOOK = "FRHOF";

export const RULES = book(BOOK, [
  {
    "identifier": "boon-of-bloodshed",
    "name": "Boon of Bloodshed",
    "page": 42,
    "kind": "feat",
    "status": "played",
    "handledIn": "table",
    "adds": "A foe seen falling to 0 HP offers the item's mark, spent for Advantage on the next attack; while Bloodied, one hit per turn adds the proficiency bonus in the attack's type.",
    "entry": {
      "triggers": [
        {
          "on": "seesDrop",
          "free": true,
          "if": {
            "target.allied": false
          },
          "do": [
            {
              "type": "use",
              "activity": "3gyjbKRgDdAwgylP",
              "target": "self",
              "free": true
            }
          ]
        },
        {
          "on": "preAttackRoll",
          "via": "effect",
          "fromEffect": "ocEMVTgsH9KIajRG",
          "if": {
            "source.hasEffect": {
              "item": "boon-of-bloodshed",
              "effect": "ocEMVTgsH9KIajRG"
            }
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
          "on": "preDamageRoll",
          "oncePerTurn": true,
          "if": {
            "activity.isAttack": true,
            "source.hasStatus": "bloodied"
          },
          "do": [
            {
              "type": "damage",
              "formula": "@prof",
              "damageType": "weapon"
            }
          ]
        }
      ],
      "effectEnds": {
        "ocEMVTgsH9KIajRG": "bearerTurnEnd"
      }
    }
  },

  {
    "identifier": "boon-of-fortunes-favor",
    "name": "Boon of Fortune's Favor",
    "page": 43,
    "kind": "feat",
    "status": "played",
    "handledIn": "table",
    "adds": "After a failed saving throw the engine offers a d20 reroll paid by the boon's use; the new roll is kept.",
    "entry": {
      "rollBonus": {
        "activity": "cxUusaGrqSj5pmFo",
        "on": [
          "save"
        ],
        "reroll": {}
      }
    }
  },

  {
    "identifier": "boon-of-poison-mastery",
    "name": "Boon of Poison Mastery",
    "page": 43,
    "kind": "feat",
    "status": "played",
    "handledIn": "table",
    "adds": "The bearer of the boon is immune to the Poisoned condition, held by the engine as an effect on the actor while the feat is there.",
    "entry": {
      "grantsConditionImmunities": [
        "poisoned"
      ]
    }
  },

  {
    "identifier": "boon-of-revelry",
    "name": "Boon of Revelry",
    "page": 43,
    "kind": "feat",
    "status": "played",
    "handledIn": "table",
    "adds": "Damage asks the bearer for no Constitution save while all it concentrates on is Otto's dance spell (official and DDB identifiers).",
    "entry": {
      "keepsConcentration": [
        "ottos-irresistible-dance",
        "irresistible-dance"
      ]
    }
  },

  {
    "identifier": "boon-of-terror",
    "name": "Boon of Terror",
    "page": 43,
    "kind": "feat",
    "status": "played",
    "handledIn": "table",
    "adds": "The bearer of the boon is immune to the Frightened condition, held by the engine as an effect on the actor while the feat is there.",
    "entry": {
      "grantsConditionImmunities": [
        "frightened"
      ]
    }
  },

  {
    "identifier": "boon-of-the-bright-sun",
    "name": "Boon of the Bright Sun",
    "page": 43,
    "kind": "feat",
    "status": "played",
    "handledIn": "table",
    "adds": "The toggled presence (the item's enchantment of itself) is switched off when its bearer gains an incapacitating condition or dies.",
    "entry": {
      "endsWhen": {
        "incapacitated": "bearer"
      }
    }
  },

  {
    "identifier": "boon-of-the-furious-storm",
    "name": "Boon of the Furious Storm",
    "page": 43,
    "kind": "feat",
    "status": "played",
    "handledIn": "table",
    "adds": "The bearer always resists lightning and thunder damage, held by an engine effect the official item lacks.",
    "entry": {
      "grantsResistances": [
        "lightning",
        "thunder"
      ]
    }
  },

  {
    "identifier": "boon-of-the-soul-drinker",
    "name": "Boon of the Soul Drinker",
    "page": 43,
    "kind": "feat",
    "status": "played",
    "handledIn": "table",
    "adds": "Standing cold and necrotic resistance, and a reaction offer of the item's 50-point self-heal when a hostile creature within 120 feet drops to 0.",
    "entry": {
      "grantsResistances": [
        "cold",
        "necrotic"
      ],
      "triggers": [
        {
          "on": "seesDrop",
          "if": {
            "target.allied": false,
            "target.within": {
              "distance": 120,
              "units": "ft"
            }
          },
          "do": [
            {
              "type": "use",
              "activity": "ZbAvOPqYaoo6k7QZ",
              "target": "self"
            }
          ]
        }
      ]
    }
  },

  {
    "identifier": "cult-of-the-dragon-initiate",
    "name": "Cult of the Dragon Initiate",
    "page": 37,
    "kind": "feat",
    "status": "validated",
    "handledIn": "table",
    "adds": "The fright from a failed save ends at the close of the user's following turn.",
    "entry": {
      "effectEnds": {
        "jSQuIMh5gK6vbvk2": "casterTurnEnd"
      }
    },
    "partial": {
      "immunity-after-save": 1,
      "no-key": 1
    }
  },

  {
    "identifier": "dragonscarred",
    "name": "Dragonscarred",
    "page": 39,
    "kind": "feat",
    "status": "played",
    "handledIn": "table",
    "adds": "After the bearer damages a creature with an attack or a spell, its frightening save is offered for a Bonus Action; the fright lasts to the end of the bearer's next turn.",
    "entry": {
      "triggers": [
        {
          "on": "dealsDamage",
          "free": true,
          "if": {
            "any": [
              {
                "activity.isAttack": true
              },
              {
                "activity.isSpell": true
              }
            ]
          },
          "do": [
            {
              "type": "use",
              "activity": "6C9A5iicR111v7El",
              "target": "source",
              "cost": "bonus"
            }
          ]
        }
      ],
      "effectEnds": {
        "1nBVBMyc9aJceZPe": "casterTurnEnd"
      }
    }
  },

  {
    "identifier": "fairy-trickster",
    "name": "Fairy Trickster",
    "page": 39,
    "kind": "feat",
    "status": "validated",
    "handledIn": "table",
    "adds": "A flustered target rolls its saves at a disadvantage until the user's following turn is over.",
    "entry": {
      "effectEnds": {
        "qcGxA9i7QOy0g0Ak": "casterTurnEnd"
      }
    },
    "partial": {
      "no-key": 1,
      "table-ruling": 1
    }
  },

  {
    "identifier": "genie-magic",
    "name": "Genie Magic",
    "page": 39,
    "kind": "feat",
    "status": "played",
    "handledIn": "table",
    "adds": "Using Wish Magic holds a free cast: the next level 1 spell goes off with no slot and no further action cost.",
    "entry": {
      "freeCast": {
        "activity": "ZR8HE1j8bA1IO8JV",
        "maxLevel": 1
      }
    }
  },

  {
    "identifier": "harper-teamwork",
    "name": "Harper Teamwork",
    "page": 39,
    "kind": "feat",
    "status": "played",
    "handledIn": "table",
    "adds": "The Withering Wordplay mark is spent by the marked creature's first saving throw, and ends at the start of the bearer's next turn at the latest.",
    "entry": {
      "breaksOn": [
        "save"
      ],
      "effectEnds": {
        "BaE0kAZ4BsdIqdx6": "casterTurnStart"
      }
    }
  },

  {
    "identifier": "lordly-resolve",
    "name": "Lordly Resolve",
    "page": 40,
    "kind": "feat",
    "status": "played",
    "handledIn": "table",
    "adds": "Each Prone target of Standard Bearer is asked whether to spend its Reaction to get up, and the bolster ends on every target once the bearer is Incapacitated.",
    "entry": {
      "standsWithReaction": true,
      "endsWhen": {
        "incapacitated": "caster"
      }
    }
  },

  {
    "identifier": "orders-resilience",
    "name": "Order's Resilience",
    "page": 40,
    "kind": "feat",
    "status": "played",
    "handledIn": "table",
    "adds": "Allies standing next to the bearer roll Strength saves with Advantage while the bearer is not Incapacitated, and the bearer gets up from Prone for 5 feet of movement.",
    "entry": {
      "aura": {
        "radius": 5,
        "units": "ft",
        "affects": "ally",
        "includeSelf": false,
        "changes": [
          {
            "key": "system.abilities.str.save.roll.mode",
            "value": "1",
            "type": "add"
          }
        ]
      },
      "quickStand": {
        "value": 5,
        "units": "ft"
      }
    }
  },

  {
    "identifier": "purple-dragon-commandant",
    "name": "Purple Dragon Commandant",
    "page": 40,
    "kind": "feat",
    "status": "played",
    "handledIn": "table",
    "adds": "The bearer's attack rolls get Advantage whenever it carries the Bloodied status.",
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
      ]
    }
  },

  {
    "identifier": "purple-dragon-rook",
    "name": "Purple Dragon Rook",
    "page": 38,
    "kind": "feat",
    "status": "played",
    "handledIn": "table",
    "adds": "Using the Rallying Cry activity gives Heroic Inspiration to each player character it targets.",
    "entry": {
      "givesInspiration": {
        "activity": "x7pM3AZJgz3lZZBx"
      }
    }
  },

  {
    "identifier": "spellfire-adept",
    "name": "Spellfire Adept",
    "page": 41,
    "kind": "feat",
    "status": "played",
    "handledIn": "table",
    "adds": "Radiant damage the bearer deals through the engine bypasses the target's radiant resistance.",
    "entry": {
      "ignoresResistance": {
        "types": [
          "radiant"
        ]
      }
    }
  },

  {
    "identifier": "spellfire-spark",
    "name": "Spellfire Spark",
    "page": 38,
    "kind": "feat",
    "status": "played",
    "handledIn": "table",
    "adds": "Before spell damage the engine applies lands on the bearer, it may roll the feat's d4 activity and take that much off, at no Reaction cost; not offered while Incapacitated.",
    "entry": {
      "triggers": [
        {
          "on": "takesDamage",
          "free": true,
          "if": {
            "activity.isSpell": true
          },
          "do": [
            {
              "type": "use",
              "activity": "DInyOSZxvesVfd08",
              "target": "self",
              "free": true
            },
            {
              "type": "reduce"
            }
          ]
        }
      ]
    }
  },

  {
    "identifier": "tyro-of-the-gauntlet",
    "name": "Tyro of the Gauntlet",
    "page": 38,
    "kind": "feat",
    "status": "played",
    "handledIn": "table",
    "adds": "While the Vigilant effect the feat places is on its bearer, the first attack roll against that bearer has Disadvantage, and the effect is then spent.",
    "entry": {
      "triggers": [
        {
          "on": "preAttackRoll",
          "via": "effect",
          "fromEffect": "zpSGM6XvTaDTCMFw",
          "if": {
            "target.hasEffect": "tyro-of-the-gauntlet"
          },
          "do": [
            {
              "type": "disadvantage"
            },
            {
              "type": "consume",
              "side": "target"
            }
          ]
        }
      ]
    }
  },

  {
    "identifier": "zhentarim-tactics",
    "name": "Zhentarim Tactics",
    "page": 41,
    "kind": "feat",
    "status": "played",
    "handledIn": "table",
    "adds": "When an adjacent foe lands a melee attack on the bearer, a reaction window offers a weapon attack back at that foe.",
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
              "target": "source",
              "weapon": true
            }
          ]
        }
      ]
    }
  },

  {
    "identifier": "mind-magic",
    "name": "Mind Magic",
    "page": 18,
    "kind": "feature",
    "status": "played",
    "handledIn": "table",
    "origin": "Knowledge 3",
    "adds": "Using the feature holds a free cast: the next cleric spell of level 5 or lower goes off with no slot and no further action cost.",
    "entry": {
      "freeCast": {
        "activity": "Ts5TP2YdViveWsE5",
        "maxLevel": 5,
        "class": "cleric"
      }
    }
  },

  {
    "identifier": "rallying-surge",
    "name": "Rallying Surge",
    "page": 19,
    "kind": "feature",
    "status": "played",
    "handledIn": "table",
    "origin": "Banneret 10",
    "adds": "Using the feature on an ally lets that ally's next weapon or unarmed attack this turn be paid with its Reaction instead of its action.",
    "entry": {
      "commandStrike": {
        "activity": "f2S9cHcG1bVxZVeE"
      }
    }
  },

  {
    "identifier": "shared-resilience",
    "name": "Shared Resilience",
    "page": 20,
    "kind": "feature",
    "status": "played",
    "handledIn": "table",
    "origin": "Banneret 15",
    "adds": "An ally in sight within 60 ft that fails a save is offered the bearer's reaction: Indomitable is spent and the save is rolled again plus Fighter level, kept.",
    "entry": {
      "rollBonus": {
        "activity": "odvr99wLYvE8pPWI",
        "on": [
          "save"
        ],
        "reroll": {
          "bonus": "@classes.fighter.levels"
        },
        "others": {
          "range": 60,
          "units": "ft",
          "allies": true
        }
      }
    }
  },

  {
    "identifier": "inspiring-commander",
    "name": "Inspiring Commander",
    "page": 20,
    "kind": "feature",
    "status": "played",
    "handledIn": "table",
    "origin": "Banneret 18",
    "adds": "Keeps immunity to Charmed and Frightened on the fighter while the feature is on the sheet.",
    "entry": {
      "grantsConditionImmunities": [
        "charmed",
        "frightened"
      ]
    }
  },

  {
    "identifier": "elemental-rebuke",
    "name": "Elemental Rebuke",
    "page": 21,
    "kind": "feature",
    "status": "played",
    "handledIn": "table",
    "origin": "Noble Genies 15",
    "adds": "Offers the feature as a Reaction when an attack roll hits the paladin: the hit's damage is halved and the attacker makes the item's Dexterity save.",
    "entry": {
      "triggers": [
        {
          "on": "isHit",
          "do": [
            {
              "type": "use",
              "activity": "ohQMuz3UieZNqcFZ",
              "target": "source"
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
    "identifier": "frigid-explorer",
    "name": "Frigid Explorer",
    "page": 21,
    "kind": "feature",
    "status": "played",
    "handledIn": "table",
    "origin": "Winter Walker 3",
    "adds": "The ranger resists cold; cold from its weapon attacks, ranger spells and this feature goes through cold resistance; a weapon hit adds 1d4 cold (1d6 from ranger 11), once a turn.",
    "entry": {
      "grantsResistances": [
        "cold"
      ],
      "ignoresResistance": {
        "types": [
          "cold"
        ],
        "if": {
          "any": [
            {
              "activity.isWeapon": true,
              "activity.isAttack": true
            },
            {
              "activity.classSpell": "ranger"
            },
            {
              "activity.identifier": "frigid-explorer"
            }
          ]
        }
      },
      "triggers": [
        {
          "on": "preDamageRoll",
          "oncePerTurn": true,
          "if": {
            "activity.isWeapon": true,
            "activity.isAttack": true
          },
          "do": [
            {
              "type": "damage",
              "formula": "1d(4 + 2 * min(1, floor(@classes.ranger.levels / 11)))",
              "damageType": "cold"
            }
          ]
        }
      ]
    }
  },

  {
    "identifier": "fortifying-soul",
    "name": "Fortifying Soul",
    "page": 22,
    "kind": "feature",
    "status": "played",
    "handledIn": "table",
    "origin": "Winter Walker 7",
    "adds": "Each creature that receives the feature's hour-long effect saves with Advantage against engine-resolved activities that impose Frightened.",
    "entry": {
      "effectChanges": {
        "yOsSorHfe1rU5lnT": [
          {
            "key": "flags.dnd5e-combat.saveAdvantage.frightened",
            "type": "override",
            "value": true
          }
        ]
      }
    }
  },

  {
    "identifier": "bloodthirst",
    "name": "Bloodthirst",
    "page": 23,
    "kind": "feature",
    "status": "played",
    "handledIn": "table",
    "origin": "Scion of the Three 3",
    "adds": "Using the feature's reaction opens a self-teleport whose landing square must lie within 5 feet of a seen creature, the targeted foe first.",
    "entry": {
      "teleport": {
        "activity": "YUD3OCJ4g10rkgsy",
        "destination": {
          "near": "creature",
          "within": 5,
          "units": "ft",
          "trigger": true
        }
      }
    }
  },

  {
    "identifier": "strike-fear",
    "name": "Strike Fear",
    "page": 23,
    "kind": "feature",
    "status": "played",
    "handledIn": "table",
    "origin": "Scion of the Three 9",
    "adds": "Terrify joins the Cunning Strike choices for one Sneak Attack die; the scared creature saves again after each of its turns, and the rogue attacks it with Advantage meanwhile.",
    "entry": {
      "cunningStrikes": {
        "terrify": {
          "cost": 1,
          "activity": "p0Sf2KiK0hWXSc6x"
        }
      },
      "triggers": [
        {
          "on": "endOfTurn",
          "via": "effect",
          "fromEffect": "QCrtOB3YmjifFdTO",
          "do": [
            {
              "type": "resave"
            }
          ]
        },
        {
          "on": "preAttackRoll",
          "if": {
            "target.hasEffectFrom": {
              "item": "strike-fear",
              "effect": "QCrtOB3YmjifFdTO"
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
    "identifier": "bladesong",
    "name": "Bladesong",
    "page": 26,
    "kind": "feature",
    "status": "played",
    "handledIn": "table",
    "origin": "Bladesinger 3",
    "adds": "The engine removes the active Bladesong effect when its wizard puts on body armor or gains an incapacitating condition.",
    "entry": {
      "endsWhen": {
        "armor": "any",
        "incapacitated": "bearer"
      }
    }
  },

  {
    "identifier": "mooncloak",
    "name": "Alustriel's Mooncloak",
    "page": 142,
    "kind": "spell",
    "status": "played",
    "handledIn": "table",
    "adds": "While concentration holds, the caster and allies within 20 ft carry cold, lightning and radiant resistance; using Liberation or Respite ends the spell.",
    "entry": {
      "aura": {
        "whileActive": true,
        "includeSelf": true,
        "affects": "ally",
        "radius": 20,
        "units": "ft",
        "changes": [
          {
            "key": "system.traits.dr.value",
            "value": "cold",
            "type": "add"
          },
          {
            "key": "system.traits.dr.value",
            "value": "lightning",
            "type": "add"
          },
          {
            "key": "system.traits.dr.value",
            "value": "radiant",
            "type": "add"
          }
        ]
      },
      "endsOnUse": [
        "u7YrWJiA4zbcZxIl",
        "95HbnfbFvxge1NHP"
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
    "identifier": "cacophonic-shield",
    "name": "Cacophonic Shield",
    "page": 143,
    "kind": "spell",
    "status": "played",
    "handledIn": "table",
    "adds": "The cast lays a 10-foot ring on the caster that replays the Constitution save on foes entering it or ending a turn there, once per turn, and ranged attacks at the shielded caster get Disadvantage.",
    "entry": {
      "selfZone": {
        "Kp4FocISru3OyCeK": {
          "type": "radius",
          "size": 10,
          "units": "ft"
        }
      },
      "zoneAffects": "enemy",
      "triggers": [
        {
          "on": [
            "enter",
            "turnEnd"
          ],
          "do": [
            {
              "type": "replay",
              "activity": "lLOy0jFLtFX4TtFv"
            }
          ]
        },
        {
          "on": "preAttackRoll",
          "via": "effect",
          "fromEffect": "mFaLCt7nvzFRKyJG",
          "if": {
            "target.hasEffect": {
              "item": "cacophonic-shield",
              "effect": "mFaLCt7nvzFRKyJG"
            },
            "activity.isAttack": true,
            "activity.isMelee": false
          },
          "do": [
            {
              "type": "disadvantage"
            }
          ]
        }
      ],
      "dropsEffects": [
        "mFaLCt7nvzFRKyJG"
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
    "identifier": "dirge",
    "name": "Dirge",
    "page": 144,
    "kind": "spell",
    "status": "played",
    "handledIn": "table",
    "adds": "The cast lays a 60-foot ring on the caster that does nothing at once, then replays the Constitution save on foes entering or ending a turn in it, once per turn; slowing lands only on a success.",
    "entry": {
      "selfZone": {
        "6AEnf6WomTBwbtPX": {
          "type": "radius",
          "size": 60,
          "units": "ft"
        }
      },
      "quietPose": true,
      "zoneAffects": "enemy",
      "savedEffects": [
        "VS69LzoYn6mQrNVz"
      ],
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
        "because": "engineered against the official item only (Ruling R43)"
      }
    ]
  },

  {
    "identifier": "doomtide",
    "name": "Doomtide",
    "page": 144,
    "kind": "spell",
    "status": "played",
    "handledIn": "table",
    "adds": "The fog stays as a lasting zone of magical darkness, replays the Wisdom save on creatures entering it or ending a turn inside, once per turn, and drifts 10 feet from the caster each caster turn.",
    "entry": {
      "selfZone": {
        "1IG4whzRRbDvWzxo": {
          "type": "sphere",
          "size": 20,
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
              "type": "replay"
            }
          ]
        }
      ],
      "casterPulse": {
        "at": "turnStart",
        "by": [],
        "away": {
          "distance": 10,
          "units": "ft"
        }
      },
      "light": {
        "on": "area",
        "darkness": true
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
    "identifier": "effulgent-spheres",
    "name": "Elminster's Effulgent Spheres",
    "page": 144,
    "kind": "spell",
    "status": "played",
    "handledIn": "table",
    "adds": "Absorbing energy places the one resistance sphere the caster picks instead of all five, and both sphere activities are refused once the orbiting effect of the cast is gone.",
    "entry": {
      "choice": {
        "effects": "one"
      },
      "usageLimits": {
        "DgArj81LsdVxGk2q": {
          "whileEffect": "A9xO0s6vBbdsnF8i"
        },
        "waTx1EQN0rVbAgQs": {
          "whileEffect": "A9xO0s6vBbdsnF8i"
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
    "identifier": "elusion",
    "name": "Elminster's Elusion",
    "page": 144,
    "kind": "spell",
    "status": "played",
    "handledIn": "table",
    "adds": "The creature carrying the cast ward rolls its saves against spells and magic effects with Advantage.",
    "entry": {
      "saveAdvantage": [
        "magic"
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
    "identifier": "elemental-suffusion",
    "name": "Songal's Elemental Suffusion",
    "page": 145,
    "kind": "spell",
    "status": "validated",
    "handledIn": "table",
    "adds": "Each of the caster's turns starts with a burst that makes chosen creatures nearby save or be knocked prone.",
    "entry": {
      "emanation": {
        "on": "ownTurnStart",
        "activity": "rdmRNL63QtA7zh1S",
        "affects": "enemy"
      }
    },
    "uncovered": [
      {
        "origin": "ddb-importer",
        "because": "the emanation names one activity id; the official item holds it"
      }
    ],
    "partial": {
      "no-key": 1,
      "use-time-choice": 2
    }
  },

  {
    "identifier": "spellfire-flare",
    "name": "Spellfire Flare",
    "page": 146,
    "kind": "spell",
    "status": "played",
    "handledIn": "table",
    "adds": "The flare's spell attack is judged with the target's half and three-quarters cover set aside; total cover still applies.",
    "entry": {
      "attackIgnoresCover": true
    },
    "uncovered": [
      {
        "origin": "ddb-importer",
        "because": "engineered against the official item only (Ruling R43)"
      }
    ]
  },

  {
    "identifier": "spellfire-storm",
    "name": "Spellfire Storm",
    "page": 146,
    "kind": "spell",
    "status": "played",
    "handledIn": "table",
    "adds": "A creature entering the storm or ending its turn in it repeats the radiant save once per turn, the caster's allies are spared by default, and the area sheds 20 feet of bright light.",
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
      "zoneAffects": "enemy",
      "light": {
        "on": "area",
        "bright": 20,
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
    "identifier": "sylunes-viper",
    "name": "Syluné's Viper",
    "page": 147,
    "kind": "spell",
    "status": "played",
    "handledIn": "table",
    "adds": "The snake effect on the caster ends as soon as the caster's Temporary Hit Points run out, and the bite is refused once that effect is gone.",
    "entry": {
      "endsWhen": {
        "tempHpGone": true
      },
      "usageLimits": {
        "f1nWOZVSG7Tv13yz": {
          "whileEffect": "06YjZvu9VuRCT46b"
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
    "identifier": "wardaway",
    "name": "Wardaway",
    "page": 147,
    "kind": "spell",
    "status": "played",
    "handledIn": "table",
    "adds": "Undead and construct targets pass the Constitution save without rolling; a creature carrying the spell's slowing effect is held to one action or one Bonus Action per turn.",
    "entry": {
      "saveAutoSuccess": {
        "types": [
          "construct",
          "undead"
        ]
      },
      "actionOrBonus": true
    },
    "uncovered": [
      {
        "origin": "ddb-importer",
        "because": "engineered against the official item only (Ruling R43)"
      }
    ]
  }
]);
