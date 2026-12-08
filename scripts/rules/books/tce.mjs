// Generated from registry/tce.json by npm run build:rules — do not edit.
/**
 * Tasha's Cauldron of Everything (2020).
 *
 * The activity and effect ids are those of the items imported by DDB Importer (its ids are stable from one import to the next);
 * an item from another source keeps the general rules of the engine, and the parts of a rule that name an id do nothing on it.
 */
import { book } from "../book.mjs";

export const BOOK = "TCE";

export const RULES = book(BOOK, [
  {
    "identifier": "green-flame-blade",
    "name": "Green-Flame Blade",
    "page": 107,
    "kind": "spell",
    "status": "played",
    "handledIn": "code",
    "adds": "Casting it makes one melee attack with a weapon you hold. From 5th level the attack adds 1d8 fire on a hit (2d8 at 11th, 3d8 at 17th). On a hit you choose a creature within 5 feet of the target: it takes fire damage equal to your spellcasting modifier, plus the same dice.",
    "code": "scripts/blade-cantrips.mjs"
  },

  // Lightning Lure (TCE p.107, SCAG): a failed save pulls the target up to 10 ft toward the caster. The damage is
  // left as rolled: the engine applies it wherever the target ends. The imported item gives the save an area of
  // size zero, so no creature is ever in it: the target is corrected to one creature in the item's data (by the
  // active GM when the item is created, and by the world diagnostic for items already on a sheet).
  {
    "identifier": "lightning-lure",
    "name": "Lightning Lure",
    "page": 107,
    "kind": "spell",
    "status": "played",
    "handledIn": "table",
    "adds": "On a failed save the target is pulled up to 10 ft toward the caster. The imported item's target (a \"0-foot emanation\" that never contains anyone) is corrected to one creature.",
    "entry": {
      "dataFixes": [
        {
          "path": "system.target.template.type",
          "from": "radius",
          "value": ""
        },
        {
          "path": "system.target.affects.type",
          "from": "",
          "value": "creature"
        }
      ],
      "triggers": [
        {
          "on": "failedSave",
          "do": [
            {
              "type": "move",
              "mode": "pull",
              "distance": 10,
              "units": "ft",
              "upTo": true
            }
          ]
        }
      ]
    }
  },

  // Tasha's Mind Whip (TCE p.115): the effect takes away its bearer's reactions and holds it to an action OR a
  // bonus action, and ends at the end of the bearer's turn. Giving both up to move instead is left to the table.
  {
    "identifier": "tashas-mind-whip",
    "name": "Tasha's Mind Whip",
    "page": 115,
    "kind": "spell",
    "status": "played",
    "handledIn": "table",
    "adds": "No reactions until the end of the target's next turn; on that turn, an action or a bonus action, not both.",
    "entry": {
      "noReactions": true,
      "actionOrBonus": true,
      "effectEnds": {
        "cX99599Nv7wRWKFn": "bearerTurnEnd"
      }
    }
  },

  // Tasha's Caustic Brew (TCE p.115): no damage on the cast. The item's data puts the 2d4 on the saving throw: it
  // is rolled at the start of each of the bearer's turns instead, and the bearer can spend an action to end the
  // effect.
  {
    "identifier": "tashas-caustic-brew",
    "name": "Tasha's Caustic Brew",
    "page": 115,
    "kind": "spell",
    "status": "played",
    "handledIn": "table",
    "adds": "No damage on the cast; 2d4 acid at the start of each of the target's turns; an action ends it.",
    "entry": {
      "noDamage": [
        "saveTashCausBrew"
      ],
      "actionEnds": {
        "2LQhIQp9u4KZrcSj": {
          "by": "bearer"
        }
      },
      "triggers": [
        {
          "on": "startOfTurn",
          "via": "effect",
          "fromEffect": "2LQhIQp9u4KZrcSj",
          "do": [
            {
              "type": "damage",
              "to": "bearer",
              "activity": "saveTashCausBrew"
            }
          ]
        }
      ]
    }
  },

  {
    "identifier": "gunner",
    "name": "Gunner",
    "page": 80,
    "kind": "feat",
    "status": "played",
    "handledIn": "table",
    "adds": "The feat's holder shoots with ranged weapons at no penalty when a foe stands next to them.",
    "entry": {
      "rangedFeat": {
        "kind": "weapon",
        "closeCombat": true
      }
    }
  },

  {
    "identifier": "tce-chemical-mastery",
    "name": "Chemical Mastery",
    "page": 14,
    "kind": "feature",
    "status": "played",
    "handledIn": "table",
    "origin": "Alchemist 15",
    "adds": "While the feature is on the sheet the actor resists Acid and Poison damage and cannot be Poisoned; the item itself carries no effect for these.",
    "entry": {
      "grantsResistances": [
        "acid",
        "poison"
      ],
      "grantsConditionImmunities": [
        "poisoned"
      ]
    }
  },

  {
    "identifier": "tce-alchemical-savant",
    "name": "Alchemical Savant",
    "page": 14,
    "kind": "feature",
    "status": "played",
    "handledIn": "table",
    "origin": "Alchemist 5",
    "adds": "Once per cast, an Artificer spell dealing acid, fire, necrotic or poison damage gets an extra part of the Intelligence modifier (at least 1) on its damage roll.",
    "entry": {
      "triggers": [
        {
          "on": "preDamageRoll",
          "oncePerCast": true,
          "if": {
            "activity.classSpell": "artificer",
            "activity.dealsType": [
              "acid",
              "fire",
              "necrotic",
              "poison"
            ]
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
    "identifier": "tce-eldritch-cannon",
    "name": "Eldritch Cannon",
    "page": 17,
    "kind": "feature",
    "status": "played",
    "handledIn": "table",
    "origin": "Artillerist 3",
    "adds": "The created cannon takes no place in the turn order, is removed when its hit points reach 0, and is gone once an hour of world time has passed.",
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
    "identifier": "tce-arcane-firearm",
    "name": "Arcane Firearm",
    "page": 17,
    "kind": "feature",
    "status": "played",
    "handledIn": "table",
    "origin": "Artillerist 5",
    "adds": "Each Artificer spell its holder casts gets one extra d8, of the spell's own damage type, on a single damage roll of that cast.",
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
    "identifier": "tce-steel-defender",
    "name": "Steel Defender",
    "page": 18,
    "kind": "feature",
    "status": "played",
    "handledIn": "table",
    "origin": "Battle Smith 3",
    "adds": "The summoned defender acts right after its maker in a running combat, a fresh summon removes the earlier one, and it is gone when the maker dies.",
    "entry": {
      "summon": {
        "initiative": "after",
        "replaces": true,
        "vanishesWithCaster": true
      }
    }
  },

  {
    "identifier": "tce-arcane-jolt",
    "name": "Arcane Jolt",
    "page": 18,
    "kind": "feature",
    "status": "played",
    "handledIn": "table",
    "origin": "Battle Smith 9",
    "adds": "When the artificer lands an attack, the engine offers the item's force dice for one of its uses, at most once in a turn.",
    "entry": {
      "hitRider": {
        "damage": "zQ5cebwS7cvqyhBW",
        "oncePerTurn": true
      }
    }
  },

  {
    "identifier": "call-the-hunt",
    "name": "Call the Hunt",
    "page": 24,
    "kind": "feature",
    "status": "played",
    "handledIn": "table",
    "origin": "Beast 14",
    "adds": "A creature marked by the Hunting Party effect adds 1d6 of the weapon's type to its first attack damage roll on each of its own turns; the marking use is refused outside Rage.",
    "entry": {
      "usageLimits": {
        "Dz19KRzWnKWKW9xn": {
          "whileEffect": "rage"
        }
      },
      "triggers": [
        {
          "on": "preDamageRoll",
          "via": "effect",
          "fromEffect": "2H2oZFQ1fjbnuQ4U",
          "oncePerTurn": true,
          "if": {
            "activity.isAttack": true,
            "source.onOwnTurn": true
          },
          "do": [
            {
              "type": "damage",
              "formula": "1d6",
              "damageType": "weapon"
            }
          ]
        }
      ]
    }
  },

  {
    "identifier": "form-of-the-beast",
    "name": "Form of the Beast",
    "page": 24,
    "kind": "feature",
    "status": "played",
    "handledIn": "table",
    "origin": "Beast 3",
    "adds": "The bite, claw and tail attacks are refused (forceable) unless the barbarian carries the Rage effect.",
    "entry": {
      "usageLimits": {
        "NNlzWCLqW12iWUrf": {
          "whileEffect": "rage"
        },
        "va1EB0JJHZiNb26z": {
          "whileEffect": "rage"
        },
        "TIPLrpLB6igzjr9o": {
          "whileEffect": "rage"
        }
      }
    }
  },

  {
    "identifier": "bestial-soul",
    "name": "Bestial Soul",
    "page": 24,
    "kind": "feature",
    "status": "played",
    "handledIn": "table",
    "origin": "Beast 6",
    "adds": "The rest activity places only the one adaptation chosen; the aquatic one gives a swim speed and the arboreal one a climb speed equal to walking speed; it ends at the next rest.",
    "entry": {
      "choice": {
        "effects": "one"
      },
      "effectChanges": {
        "CgjFC0BXGqeW5dUL": [
          {
            "key": "system.attributes.movement.swim",
            "type": "upgrade",
            "value": "@walk"
          }
        ],
        "YQFHCSrTE8Ljoj7n": [
          {
            "key": "system.attributes.movement.climb",
            "type": "upgrade",
            "value": "@walk"
          }
        ]
      },
      "effectsExpire": "shortRest"
    }
  },

  {
    "identifier": "animating-performance",
    "name": "Animating Performance",
    "page": 27,
    "kind": "feature",
    "status": "played",
    "handledIn": "table",
    "origin": "Creation 6",
    "adds": "The animated object joins a running combat right after the bard, a new animation dismisses the earlier one, and it is gone after one hour, at 0 hit points or when the bard dies.",
    "entry": {
      "summon": {
        "initiative": "after",
        "replaces": true,
        "vanishesAtZero": true,
        "vanishesWithCaster": true,
        "lasts": {
          "value": 1,
          "units": "hour"
        }
      }
    }
  },

  {
    "identifier": "silver-tongue",
    "name": "Silver Tongue",
    "page": 29,
    "kind": "feature",
    "status": "played",
    "handledIn": "table",
    "origin": "Eloquence 3",
    "adds": "The feature's passive effect now sets a d20 floor of 10 on the bearer's Persuasion and Deception checks, which dnd5e applies when the check is rolled.",
    "entry": {
      "dataFixes": [
        {
          "effect": "o6Ysa3KmoPAUqtl9",
          "path": "system.changes",
          "from": [],
          "value": [
            {
              "key": "system.skills.per.roll.min",
              "value": 10,
              "type": "upgrade"
            },
            {
              "key": "system.skills.dec.roll.min",
              "value": 10,
              "type": "upgrade"
            }
          ]
        }
      ]
    }
  },

  {
    "identifier": "embodiment-of-the-law",
    "name": "Embodiment of the Law",
    "page": 31,
    "kind": "feature",
    "status": "played",
    "handledIn": "table",
    "origin": "Order 6",
    "adds": "Using the feature holds a quickening for the cleric's next spell: a one-action spell then costs the Bonus Action.",
    "entry": {
      "metamagic": {
        "activity": "2gWFIUSEq9NVIxGc",
        "kind": "quickened"
      }
    }
  },

  {
    "identifier": "emboldening-bond",
    "name": "Emboldening Bond",
    "page": 32,
    "kind": "feature",
    "status": "played",
    "handledIn": "table",
    "origin": "Peace 1",
    "adds": "A new use of the bond ends the bond effects the former use placed, on every creature of the scene.",
    "entry": {
      "endsWhen": {
        "reused": true
      }
    }
  },

  {
    "identifier": "channel-divinity-balm-of-peace",
    "name": "Channel Divinity: Balm of Peace",
    "page": 32,
    "kind": "feature",
    "status": "validated",
    "handledIn": "table",
    "origin": "Peace 2",
    "adds": "The cleric's move with this action provokes no opportunity attacks.",
    "entry": {
      "noOpportunity": "afterUse"
    },
    "partial": {
      "table-ruling": 1
    }
  },

  {
    "identifier": "steps-of-night",
    "name": "Steps of Night",
    "page": 34,
    "kind": "feature",
    "status": "played",
    "handledIn": "table",
    "origin": "Twilight 6",
    "adds": "Its bonus-action use is refused (forceable) unless the cleric stands in dim light or darkness.",
    "entry": {
      "usageLimits": {
        "DCllxOV2vMMuQXGD": {
          "light": [
            "dim",
            "dark"
          ]
        }
      }
    }
  },

  {
    "identifier": "fungal-body",
    "name": "Fungal Body",
    "page": 36,
    "kind": "feature",
    "status": "played",
    "handledIn": "table",
    "origin": "Spores 14",
    "adds": "The holder is immune to the Blinded, Deafened, Frightened and Poisoned conditions, which the official item carries no effect for.",
    "entry": {
      "grantsConditionImmunities": [
        "blinded",
        "deafened",
        "frightened",
        "poisoned"
      ]
    }
  },

  {
    "identifier": "symbiotic-entity",
    "name": "Symbiotic Entity",
    "page": 36,
    "kind": "feature",
    "status": "played",
    "handledIn": "table",
    "origin": "Spores 2",
    "adds": "The awakened-spores effect the feature places on the druid ends as soon as the druid's temporary hit points reach zero.",
    "entry": {
      "endsWhen": {
        "tempHpGone": true
      }
    }
  },

  {
    "identifier": "fungal-infestation",
    "name": "Fungal Infestation",
    "page": 36,
    "kind": "feature",
    "status": "played",
    "handledIn": "table",
    "origin": "Spores 6",
    "adds": "A beast or humanoid seen falling to 0 HP within 10 feet opens a reaction window offering the item's zombie summon; in a running combat the zombie acts right after the druid.",
    "entry": {
      "triggers": [
        {
          "on": "seesDrop",
          "if": {
            "source.creatureType": [
              "beast",
              "humanoid"
            ],
            "source.nearSelf": {
              "distance": 10,
              "units": "ft"
            }
          },
          "do": [
            {
              "type": "use",
              "activity": "sf4hqYiQAVeIFtdr",
              "target": "self"
            }
          ]
        }
      ],
      "summon": {
        "initiative": "after"
      }
    }
  },

  {
    "identifier": "chalice",
    "name": "Chalice",
    "page": 38,
    "kind": "feature",
    "status": "played",
    "handledIn": "table",
    "origin": "Stars 2",
    "adds": "Right after the druid casts a healing spell from a slot, the engine asks which seen creature within 30 feet, the druid included, receives the item's 1d8 plus Wisdom heal.",
    "entry": {
      "afterCast": {
        "activity": "FIYleIizuNqhO5T3",
        "target": "creature",
        "slot": true,
        "does": "heal"
      }
    }
  },

  {
    "identifier": "dragon",
    "name": "Dragon",
    "page": 38,
    "kind": "feature",
    "status": "played",
    "handledIn": "table",
    "origin": "Stars 2",
    "adds": "The constellation effect the Dragon activity places now gives a d20 floor of 10 to Intelligence and Wisdom checks and to concentration saves, applied by dnd5e at the roll.",
    "entry": {
      "dataFixes": [
        {
          "effect": "UgnBfC6Iibi7Nvdj",
          "path": "system.changes",
          "from": [],
          "value": [
            {
              "key": "system.abilities.int.check.roll.min",
              "value": 10,
              "type": "upgrade"
            },
            {
              "key": "system.abilities.wis.check.roll.min",
              "value": 10,
              "type": "upgrade"
            },
            {
              "key": "system.attributes.concentration.roll.min",
              "value": 10,
              "type": "upgrade"
            }
          ]
        }
      ]
    }
  },

  {
    "identifier": "blazing-revival",
    "name": "Blazing Revival",
    "page": 39,
    "kind": "feature",
    "status": "played",
    "handledIn": "table",
    "origin": "Wildfire 14",
    "adds": "Dropping to 0 Hit Points without dying, the druid is asked whether to revive; yes spends the long-rest use and plays the item's heal for half the maximum, standing.",
    "entry": {
      "atZero": {
        "activity": "9k3qpQgr3cZ2DPnY"
      }
    }
  },

  {
    "identifier": "summon-wildfire-spirit",
    "name": "Summon Wildfire Spirit",
    "page": 39,
    "kind": "feature",
    "status": "validated",
    "handledIn": "table",
    "origin": "Wildfire 2",
    "adds": "The blast around the arriving spirit deals fire damage on a failed Dexterity save.",
    "entry": {
      "dataFixes": [
        {
          "path": "system.activities.7NjKxyElPM4EiH9P.damage.parts",
          "from": [
            {
              "number": 2,
              "denomination": "6",
              "types": []
            }
          ],
          "value": [
            {
              "number": 2,
              "denomination": 6,
              "types": [
                "fire"
              ]
            }
          ]
        }
      ]
    },
    "partial": {
      "no-key": 3,
      "table-ruling": 1
    }
  },

  {
    "identifier": "tce-bulwark-of-force",
    "name": "Bulwark of Force",
    "page": 42,
    "kind": "feature",
    "status": "played",
    "handledIn": "table",
    "origin": "Psi Warrior 15",
    "adds": "The half cover this feature put on its chosen creatures is removed at once when the psi warrior who granted it becomes Incapacitated.",
    "entry": {
      "endsWhen": {
        "incapacitated": "caster"
      }
    }
  },

  {
    "identifier": "protective-field",
    "name": "Protective Field",
    "page": 42,
    "kind": "feature",
    "status": "played",
    "handledIn": "table",
    "origin": "Psi Warrior 3",
    "adds": "Before damage lands on the psi warrior, or when a seen ally within 30 feet is hit, the reaction is offered: its heal roll comes off the damage and one Psionic Energy die is spent.",
    "entry": {
      "triggers": [
        {
          "on": "takesDamage",
          "do": [
            {
              "type": "use",
              "activity": "Et7gfRbBAX0A1li6",
              "target": "self"
            },
            {
              "type": "reduce"
            }
          ]
        },
        {
          "on": "allyIsHit",
          "if": {
            "target.nearSelf": {
              "distance": 30,
              "units": "ft"
            },
            "target.isSelf": false,
            "self.seesTarget": true
          },
          "do": [
            {
              "type": "use",
              "activity": "Et7gfRbBAX0A1li6",
              "target": "target"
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
    "identifier": "psionic-strike",
    "name": "Psionic Strike",
    "page": 42,
    "kind": "feature",
    "status": "played",
    "handledIn": "table",
    "origin": "Psi Warrior 3",
    "adds": "A weapon hit opens the engine's on-hit offer once per turn; taken, one use of the Psionic Power pool is spent and the item's own Force damage roll joins the hit's damage.",
    "entry": {
      "hitRider": {
        "pays": "psionic-power",
        "damage": "dnd5eactivity000",
        "oncePerTurn": true,
        "weapons": [
          "simpleM",
          "simpleR",
          "martialM",
          "martialR",
          "improv"
        ]
      }
    }
  },

  {
    "identifier": "psi-powered-leap",
    "name": "Psi-Powered Leap",
    "page": 42,
    "kind": "feature",
    "status": "played",
    "handledIn": "table",
    "origin": "Psi Warrior 7",
    "adds": "The paid leap activity is stopped by the engine's forceable warning while the feature's own free rest use is still unspent.",
    "entry": {
      "usageLimits": {
        "2H3JFDOVAoderq89": {
          "whenEmpty": "psi-powered-leap"
        }
      }
    }
  },

  {
    "identifier": "giants-might",
    "name": "Giant's Might",
    "page": 44,
    "kind": "feature",
    "status": "played",
    "handledIn": "table",
    "origin": "Rune Knight 3",
    "adds": "While the rune knight carries the item's effect, its first weapon or unarmed hit on its own turn adds a die of the weapon's type: d6, d8 with Great Stature, d10 with Runic Juggernaut.",
    "entry": {
      "triggers": [
        {
          "on": "preDamageRoll",
          "oncePerTurn": true,
          "if": {
            "activity.isAttack": true,
            "activity.isWeapon": true,
            "source.onOwnTurn": true,
            "source.hasEffect": "giants-might",
            "not": {
              "any": [
                {
                  "source.hasFeature": "great-stature"
                },
                {
                  "source.hasFeature": "runic-juggernaut"
                }
              ]
            }
          },
          "do": [
            {
              "type": "damage",
              "formula": "1d6",
              "damageType": "weapon"
            }
          ]
        },
        {
          "on": "preDamageRoll",
          "oncePerTurn": true,
          "if": {
            "activity.isAttack": true,
            "activity.isWeapon": true,
            "source.onOwnTurn": true,
            "source.hasEffect": "giants-might",
            "source.hasFeature": "great-stature",
            "not": {
              "source.hasFeature": "runic-juggernaut"
            }
          },
          "do": [
            {
              "type": "damage",
              "formula": "1d8",
              "damageType": "weapon"
            }
          ]
        },
        {
          "on": "preDamageRoll",
          "oncePerTurn": true,
          "if": {
            "activity.isAttack": true,
            "activity.isWeapon": true,
            "source.onOwnTurn": true,
            "source.hasEffect": "giants-might",
            "source.hasFeature": "runic-juggernaut"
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
    "identifier": "runic-shield",
    "name": "Runic Shield",
    "page": 44,
    "kind": "feature",
    "status": "played",
    "handledIn": "table",
    "origin": "Rune Knight 7",
    "adds": "When a creature the knight sees within 60 feet is hit, the engine offers the feature's reaction; taken, the attack roll is rolled again and the new total decides the hit.",
    "entry": {
      "triggers": [
        {
          "on": "allyIsHit",
          "if": {
            "target.nearSelf": {
              "distance": 60,
              "units": "ft"
            },
            "target.isSelf": false,
            "self.seesTarget": true
          },
          "do": [
            {
              "type": "use",
              "activity": "Rgx0fGGb6ygXDHoc",
              "target": "target"
            },
            {
              "type": "reroll"
            }
          ]
        }
      ]
    }
  },

  {
    "identifier": "visage-of-the-astral-self",
    "name": "Visage of the Astral Self",
    "page": 50,
    "kind": "feature",
    "status": "played",
    "handledIn": "table",
    "origin": "Astral Self 6",
    "adds": "While the visage effect lasts: a 120 ft sight that works in dark and magical darkness in place of Truesight, advantage on Insight and Intimidation, and the effect ends on Incapacitated.",
    "entry": {
      "dataFixes": [
        {
          "effect": "R6JJ8IScwXNbppLJ",
          "path": "system.changes",
          "from": [
            {
              "key": "system.attributes.senses.truesight",
              "value": 120
            }
          ],
          "value": [
            {
              "key": "system.skills.ins.roll.mode",
              "type": "add",
              "value": 1
            },
            {
              "key": "system.skills.itm.roll.mode",
              "type": "add",
              "value": 1
            }
          ]
        }
      ],
      "sense": {
        "kind": "sight",
        "range": 120,
        "units": "ft",
        "via": "effect",
        "fromEffect": "R6JJ8IScwXNbppLJ",
        "through": [
          "darkness"
        ],
        "needs": "sight"
      },
      "endsWhen": {
        "incapacitated": "bearer"
      }
    }
  },

  {
    "identifier": "tce-hand-of-harm",
    "name": "Hand of Harm",
    "page": 49,
    "kind": "feature",
    "status": "played",
    "handledIn": "table",
    "origin": "Mercy 3",
    "adds": "An unarmed strike that hits offers the feature once per turn: one Ki use is spent and the item's own Necrotic damage roll joins the hit's damage.",
    "entry": {
      "hitRider": {
        "pays": "monks-focus",
        "damage": "8kT7HYNwBUKvLnjZ",
        "unarmed": true,
        "oncePerTurn": true
      }
    }
  },

  {
    "identifier": "tce-glorious-defense",
    "name": "Glorious Defense",
    "page": 53,
    "kind": "feature",
    "status": "played",
    "handledIn": "table",
    "origin": "Glory 15",
    "adds": "When an attack hits the paladin or a seen creature within 10 feet, the reaction is offered; taken, the Charisma modifier (minimum 1) joins that AC and the roll is judged again.",
    "entry": {
      "triggers": [
        {
          "on": "isHit",
          "do": [
            {
              "type": "use",
              "activity": "3WTJIePN0OEsedx0"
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
              "activity": "3WTJIePN0OEsedx0",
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
    "identifier": "living-legend",
    "name": "Living Legend",
    "page": 53,
    "kind": "feature",
    "status": "played",
    "handledIn": "table",
    "origin": "Glory 20",
    "adds": "The one-minute effect the official item places, empty in its data, now gives Advantage on the bearer's Charisma ability checks.",
    "entry": {
      "effectChanges": {
        "U3fCZBYRT5ED425i": [
          {
            "key": "system.abilities.cha.check.roll.mode",
            "type": "add",
            "value": "1"
          }
        ]
      }
    }
  },

  {
    "identifier": "mortal-bulwark",
    "name": "Mortal Bulwark",
    "page": 54,
    "kind": "feature",
    "status": "played",
    "handledIn": "table",
    "origin": "Watchers 20",
    "adds": "Under the bulwark's effect: Advantage against five extraplanar creature types; a damaging attack offers the item's Charisma save, a failure banishes, a success gives a day of immunity.",
    "entry": {
      "triggers": [
        {
          "on": "preAttackRoll",
          "if": {
            "source.hasEffect": "mortal-bulwark",
            "target.creatureType": [
              "aberration",
              "celestial",
              "elemental",
              "fey",
              "fiend"
            ]
          },
          "do": [
            {
              "type": "advantage"
            }
          ]
        },
        {
          "on": "dealsDamage",
          "free": true,
          "if": {
            "activity.isAttack": true,
            "self.hasEffect": "mortal-bulwark"
          },
          "do": [
            {
              "type": "use",
              "activity": "H9F22YdjxhpHDFB7",
              "target": "source",
              "free": true
            }
          ]
        },
        {
          "on": "failedSave",
          "if": {
            "activity.id": "H9F22YdjxhpHDFB7"
          },
          "do": [
            {
              "type": "banish"
            }
          ]
        },
        {
          "on": "savedSave",
          "if": {
            "activity.id": "H9F22YdjxhpHDFB7"
          },
          "do": [
            {
              "type": "mark",
              "mark": "immune:mortal-bulwark",
              "label": "Marque.Immunite",
              "seconds": 86400
            }
          ]
        }
      ],
      "targets": {
        "unaffectedIf": {
          "activity.id": "H9F22YdjxhpHDFB7",
          "target.hasMark": "immune:mortal-bulwark"
        }
      }
    }
  },

  {
    "identifier": "aura-of-the-sentinel",
    "name": "Aura of the Sentinel",
    "page": 54,
    "kind": "feature",
    "status": "played",
    "handledIn": "table",
    "origin": "Watchers 7",
    "adds": "The paladin and allies within 10 feet (30 from paladin level 18) carry the item's initiative effect, fixed at the paladin's proficiency bonus; off while the paladin is Incapacitated.",
    "entry": {
      "aura": {
        "includeSelf": true,
        "affects": "ally",
        "radius": 10,
        "units": "ft",
        "radiusFormula": "10 + 20 * min(1, floor(@classes.paladin.levels / 18))",
        "effect": "dxvZIzmOG5wZLOZH"
      }
    }
  },

  {
    "identifier": "favored-foe",
    "name": "Favored Foe",
    "page": 56,
    "kind": "feature",
    "status": "played",
    "handledIn": "table",
    "origin": "Ranger 1",
    "adds": "On the ranger's turn, the first attack damage roll against its marked foe gains one die of the attack's type (d4; d6 at ranger 6, d8 at 14); the mark's own roll uses up that turn.",
    "entry": {
      "triggers": [
        {
          "on": "preDamageRoll",
          "oncePerTurn": true,
          "if": {
            "activity.isAttack": true,
            "source.onOwnTurn": true,
            "target.hasEffectFrom": "favored-foe"
          },
          "do": [
            {
              "type": "damage",
              "formula": "1d(4 + 2 * min(1, floor(@classes.ranger.levels / 6)) + 2 * min(1, floor(@classes.ranger.levels / 14)))",
              "damageType": "weapon"
            }
          ]
        },
        {
          "on": "preDamageRoll",
          "oncePerTurn": true,
          "if": {
            "activity.id": "Sltzj5dNESmsWXZs"
          },
          "do": [
            {
              "type": "damage",
              "formula": "0d4",
              "damageType": "force"
            }
          ]
        }
      ]
    }
  },

  {
    "identifier": "writhing-tide",
    "name": "Writhing Tide",
    "page": 59,
    "kind": "feature",
    "status": "played",
    "handledIn": "table",
    "origin": "Swarmkeeper 7",
    "adds": "The flying and hovering effect placed by the bonus action ends as soon as its bearer becomes Incapacitated.",
    "entry": {
      "endsWhen": {
        "incapacitated": "bearer"
      }
    }
  },

  {
    "identifier": "tokens-of-the-departed",
    "name": "Tokens of the Departed",
    "page": 62,
    "kind": "feature",
    "status": "played",
    "handledIn": "table",
    "origin": "Phantom 9",
    "adds": "When a creature the phantom sees falls to 0 HP within 30 ft, a reaction window offers the item's trinket activity; taking it spends the Reaction and counts one trinket on the item's uses.",
    "entry": {
      "triggers": [
        {
          "on": "seesDrop",
          "if": {
            "source.nearSelf": {
              "distance": 30,
              "units": "ft"
            }
          },
          "do": [
            {
              "type": "use",
              "activity": "f2NnmpNFl40cIXOW",
              "target": "self"
            }
          ]
        }
      ]
    }
  },

  {
    "identifier": "psi-bolstered-knack",
    "name": "Psi-Bolstered Knack",
    "page": 63,
    "kind": "feature",
    "status": "played",
    "handledIn": "table",
    "origin": "Soulknife 3",
    "adds": "After an ability check that misses its known DC, the engine offers the knack's Psionic Energy die; if the total still falls short, the spent pool use is given back.",
    "entry": {
      "rollBonus": {
        "activity": "XyMqIMhALh8AoDDN",
        "on": [
          "check"
        ],
        "failRefund": true
      }
    }
  },

  {
    "identifier": "homing-strikes",
    "name": "Homing Strikes",
    "page": 63,
    "kind": "feature",
    "status": "played",
    "handledIn": "table",
    "origin": "Soulknife 9",
    "adds": "On a missed attack the engine offers the item's activity: a Psionic Energy die is spent, rolled and added, and given back when the attack still misses.",
    "entry": {
      "rollBonus": {
        "activity": "HPqYEBnKF1Bbld9O",
        "on": [
          "attack"
        ],
        "failRefund": true
      }
    }
  },

  {
    "identifier": "magical-guidance",
    "name": "Magical Guidance",
    "page": 65,
    "kind": "feature",
    "status": "played",
    "handledIn": "table",
    "origin": "Sorcerer 5",
    "adds": "After a failed ability check whose DC the roll carries, the engine offers a d20 reroll paid by one sorcery point; the new roll replaces the old one.",
    "entry": {
      "rollBonus": {
        "activity": "SCGrFfyBmAPunQRP",
        "on": [
          "check"
        ],
        "reroll": {}
      }
    }
  },

  {
    "identifier": "tentacle-of-the-deeps",
    "name": "Tentacle of the Deeps",
    "page": 72,
    "kind": "feature",
    "status": "played",
    "handledIn": "table",
    "origin": "Fathomless 1",
    "adds": "A hit by the tentacle's attack places the item's 10 ft speed penalty, removed at the warlock's next turn start; the tentacle stays out of initiative and a new one dismisses the old.",
    "entry": {
      "dataFixes": [
        {
          "path": "system.activities.vogig2zFkNBwRk72.effects",
          "from": [],
          "value": [
            {
              "_id": "exyeWOvVhTafsDDJ"
            }
          ]
        }
      ],
      "effectEnds": {
        "exyeWOvVhTafsDDJ": "casterTurnStart"
      },
      "summon": {
        "initiative": "none",
        "replaces": true
      }
    }
  },

  {
    "identifier": "grasping-tentacles",
    "name": "Grasping Tentacles",
    "page": 72,
    "kind": "feature",
    "status": "played",
    "handledIn": "table",
    "origin": "Fathomless 10",
    "adds": "While the warlock's only concentration is on Black Tentacles, taking damage asks for no Concentration save.",
    "entry": {
      "keepsConcentration": [
        "evards-black-tentacles",
        "black-tentacles"
      ]
    }
  },

  {
    "identifier": "genies-wrath",
    "name": "Genie's Wrath",
    "page": 73,
    "kind": "feature",
    "status": "played",
    "handledIn": "table",
    "origin": "Genie 1",
    "adds": "The first attack hit the warlock lands on its own turn adds damage equal to its proficiency bonus, of a type picked before the roll among the four genie kinds.",
    "entry": {
      "triggers": [
        {
          "on": "preDamageRoll",
          "oncePerTurn": true,
          "if": {
            "activity.isAttack": true,
            "source.onOwnTurn": true
          },
          "do": [
            {
              "type": "damage",
              "formula": "@prof",
              "damageType": [
                "bludgeoning",
                "thunder",
                "fire",
                "cold"
              ]
            }
          ]
        }
      ]
    }
  },

  {
    "identifier": "limited-wish",
    "name": "Limited Wish",
    "page": 73,
    "kind": "feature",
    "status": "played",
    "handledIn": "table",
    "origin": "Genie 14",
    "adds": "Using the feature holds a free cast: the next spell of level 6 or lower the warlock casts that turn spends no slot and no further action.",
    "entry": {
      "freeCast": {
        "activity": "dnd5eactivity000",
        "maxLevel": 6
      }
    }
  },

  {
    "identifier": "elemental-gift",
    "name": "Elemental Gift",
    "page": 73,
    "kind": "feature",
    "status": "played",
    "handledIn": "table",
    "origin": "Genie 6",
    "adds": "Each use of the bonus action spends one of the item's proficiency-bonus uses, and the flight effect it places also lets the warlock hover.",
    "entry": {
      "dataFixes": [
        {
          "path": "system.activities.tny42J8P90AiHMjs.consumption.targets",
          "from": [],
          "value": [
            {
              "type": "itemUses",
              "value": "1"
            }
          ]
        }
      ],
      "effectChanges": {
        "1n5h7rmZUzjU2X4W": [
          {
            "key": "system.attributes.movement.hover",
            "type": "override",
            "value": true
          }
        ]
      }
    }
  },

  {
    "identifier": "song-of-defense",
    "name": "Song of Defense",
    "page": 76,
    "kind": "feature",
    "status": "played",
    "handledIn": "table",
    "origin": "Bladesinging 10",
    "adds": "While the Bladesong effect is on the wizard, damage the engine is about to apply opens a reaction window; taken, the item's slot-paid roll comes off that damage instead of healing.",
    "entry": {
      "triggers": [
        {
          "on": "takesDamage",
          "if": {
            "any": [
              {
                "self.hasEffect": "tce-bladesong"
              },
              {
                "self.hasEffect": "bladesong"
              }
            ]
          },
          "do": [
            {
              "type": "use",
              "activity": "E6zqssxB6Fl0XNq9",
              "target": "self"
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
    "identifier": "song-of-victory",
    "name": "Song of Victory",
    "page": 76,
    "kind": "feature",
    "status": "played",
    "handledIn": "table",
    "origin": "Bladesinging 14",
    "adds": "While a Bladesong effect is on the wizard, each melee weapon damage roll gets an extra part of the weapon's type equal to the Intelligence modifier, never below 1.",
    "entry": {
      "triggers": [
        {
          "on": "preDamageRoll",
          "if": {
            "activity.isWeapon": true,
            "activity.isMelee": true,
            "any": [
              {
                "source.hasEffect": "tce-bladesong"
              },
              {
                "source.hasEffect": "bladesong"
              }
            ]
          },
          "do": [
            {
              "type": "damage",
              "formula": "max(@abilities.int.mod, 1)",
              "damageType": "weapon"
            }
          ]
        }
      ]
    }
  },

  {
    "identifier": "tce-bladesong",
    "name": "Bladesong",
    "page": 76,
    "kind": "feature",
    "status": "played",
    "handledIn": "table",
    "origin": "Bladesinging 2",
    "adds": "The engine removes the active Bladesong effect when its wizard equips heavy armor or gains a condition that incapacitates.",
    "entry": {
      "endsWhen": {
        "armor": "heavy",
        "incapacitated": "bearer"
      }
    }
  },

  {
    "identifier": "awakened-spellbook",
    "name": "Awakened Spellbook",
    "page": 77,
    "kind": "feature",
    "status": "played",
    "handledIn": "table",
    "origin": "Scribes 2",
    "adds": "Before the damage roll of a damaging wizard spell, the engine offers the spell's own type first and every other damage type, and rolls the one picked.",
    "entry": {
      "spellDamageTypes": {
        "class": "wizard",
        "types": [
          "acid",
          "bludgeoning",
          "cold",
          "fire",
          "force",
          "lightning",
          "necrotic",
          "piercing",
          "poison",
          "psychic",
          "radiant",
          "slashing",
          "thunder"
        ]
      }
    }
  },

  {
    "identifier": "manifest-mind",
    "name": "Manifest Mind",
    "page": 78,
    "kind": "feature",
    "status": "played",
    "handledIn": "table",
    "origin": "Scribes 6",
    "adds": "The spectral mind stays out of initiative, spell range is also measured from its square, a bonus-action command moves it 30 ft (no space taken, kept within 300 ft), and it goes when the wizard dies.",
    "entry": {
      "summon": {
        "initiative": "none",
        "castFrom": true,
        "vanishesWithCaster": true,
        "pilot": {
          "cost": "bonus",
          "distance": 30,
          "units": "ft",
          "occupies": false,
          "tether": {
            "distance": 300,
            "units": "ft"
          }
        }
      }
    }
  },

  {
    "identifier": "moon-sickle-1",
    "name": "+1 Moon Sickle",
    "page": 133,
    "kind": "item",
    "status": "played",
    "handledIn": "table",
    "adds": "A healing roll of a spell its bearer casts gets an extra 1d4 healing part.",
    "entry": {
      "triggers": [
        {
          "on": "preDamageRoll",
          "if": {
            "activity.isSpell": true,
            "activity.type": "heal"
          },
          "do": [
            {
              "type": "damage",
              "formula": "1d4",
              "damageType": "healing"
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
    "identifier": "moon-sickle-2",
    "name": "+2 Moon Sickle",
    "page": 133,
    "kind": "item",
    "status": "played",
    "handledIn": "table",
    "adds": "A healing roll of a spell its bearer casts gets an extra 1d4 healing part.",
    "entry": {
      "triggers": [
        {
          "on": "preDamageRoll",
          "if": {
            "activity.isSpell": true,
            "activity.type": "heal"
          },
          "do": [
            {
              "type": "damage",
              "formula": "1d4",
              "damageType": "healing"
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
    "identifier": "moon-sickle-3",
    "name": "+3 Moon Sickle",
    "page": 133,
    "kind": "item",
    "status": "played",
    "handledIn": "table",
    "adds": "A healing roll of a spell its bearer casts gets an extra 1d4 healing part.",
    "entry": {
      "triggers": [
        {
          "on": "preDamageRoll",
          "if": {
            "activity.isSpell": true,
            "activity.type": "heal"
          },
          "do": [
            {
              "type": "damage",
              "formula": "1d4",
              "damageType": "healing"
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
    "identifier": "rhythm-makers-drum-3",
    "name": "+3 Rhythm-Maker's Drum",
    "page": 134,
    "kind": "item",
    "status": "played",
    "handledIn": "table",
    "adds": "Corrects the official +3 drum's carried effect, which grants only +1, so spell DCs and spell attacks rise by 3.",
    "entry": {
      "dataFixes": [
        {
          "effect": "y7TgdqtXJ5zppR54",
          "path": "system.changes",
          "from": [
            {
              "key": "system.bonuses.spell.dc",
              "value": 1
            },
            {
              "key": "system.bonuses.rsak.attack",
              "value": 1
            },
            {
              "key": "system.bonuses.msak.attack",
              "value": 1
            }
          ],
          "value": [
            {
              "key": "system.bonuses.spell.dc",
              "type": "add",
              "value": 3
            },
            {
              "key": "system.bonuses.rsak.attack",
              "type": "add",
              "value": 3
            },
            {
              "key": "system.bonuses.msak.attack",
              "type": "add",
              "value": 3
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
    "identifier": "astromancy-archive",
    "name": "Astromancy Archive",
    "page": 120,
    "kind": "item",
    "status": "played",
    "handledIn": "table",
    "adds": "When a seen attacker within 30 ft hits the bearer or a creature on its side, the bearer may spend a charge and its Reaction to cut a d4 from that attack roll.",
    "entry": {
      "triggers": [
        {
          "on": "isHit",
          "if": {
            "target.within": {
              "distance": 30,
              "units": "ft"
            },
            "target.seesSource": true
          },
          "do": [
            {
              "type": "use",
              "activity": "ZW6CFbMvBNG4s3Cz",
              "target": "source"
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
            "target.isSelf": false,
            "source.nearSelf": {
              "distance": 30,
              "units": "ft"
            },
            "self.seesSource": true
          },
          "do": [
            {
              "type": "use",
              "activity": "ZW6CFbMvBNG4s3Cz",
              "target": "source"
            },
            {
              "type": "penalty",
              "formula": "1d4"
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
    "identifier": "guardian-emblem",
    "name": "Guardian Emblem",
    "page": 128,
    "kind": "item",
    "status": "played",
    "handledIn": "table",
    "adds": "When the wearer is hit, the emblem's reaction is offered; taken, a critical hit against the wearer is judged as an ordinary hit and one charge goes.",
    "entry": {
      "triggers": [
        {
          "on": "isHit",
          "do": [
            {
              "type": "use",
              "activity": "dnd5eactivity000"
            },
            {
              "type": "uncrit"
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
    "identifier": "heart-weavers-primer",
    "name": "Heart Weaver's Primer",
    "page": 128,
    "kind": "item",
    "status": "played",
    "handledIn": "table",
    "adds": "Before a hostile creature saves against an Enchantment spell, the bearer may spend a charge, without its Reaction, to give that save Disadvantage.",
    "entry": {
      "triggers": [
        {
          "on": "enemySaves",
          "free": true,
          "if": {
            "activity.isSpell": true,
            "activity.school": "enc"
          },
          "do": [
            {
              "type": "use",
              "activity": "dnd5eactivity000",
              "free": true
            },
            {
              "type": "disadvantage"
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
    "identifier": "natures-mantle",
    "name": "Nature's Mantle",
    "page": 133,
    "kind": "item",
    "status": "played",
    "handledIn": "table",
    "adds": "The cloak bonus-action activity takes the Hide action, and outside dim light or darkness the engine warns before it is used.",
    "entry": {
      "basicActions": {
        "dnd5eactivity000": "hide"
      },
      "usageLimits": {
        "dnd5eactivity000": {
          "light": [
            "dim",
            "dark"
          ]
        }
      }
    }
  },

  {
    "identifier": "planecallers-codex",
    "name": "Planecaller's Codex",
    "page": 134,
    "kind": "item",
    "status": "played",
    "handledIn": "table",
    "adds": "The Planecalled effect the charge activity places now gives its bearer Advantage on attack rolls.",
    "entry": {
      "effectChanges": {
        "uO4mXpzWnTwghox8": [
          {
            "key": "system.abilities.str.attack.roll.mode",
            "type": "add",
            "value": "1"
          },
          {
            "key": "system.abilities.dex.attack.roll.mode",
            "type": "add",
            "value": "1"
          },
          {
            "key": "system.abilities.con.attack.roll.mode",
            "type": "add",
            "value": "1"
          },
          {
            "key": "system.abilities.int.attack.roll.mode",
            "type": "add",
            "value": "1"
          },
          {
            "key": "system.abilities.wis.attack.roll.mode",
            "type": "add",
            "value": "1"
          },
          {
            "key": "system.abilities.cha.attack.roll.mode",
            "type": "add",
            "value": "1"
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
  },

  {
    "identifier": "protective-verses",
    "name": "Protective Verses",
    "page": 134,
    "kind": "item",
    "status": "played",
    "handledIn": "table",
    "adds": "Right after its bearer casts an Abjuration spell, the engine offers the book's temporary hit point activity on a seen creature in its range, paid with one charge.",
    "entry": {
      "afterCast": {
        "activity": "dnd5eactivity000",
        "school": "abj",
        "target": "creature"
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
    "identifier": "shadowfell-shard",
    "name": "Shadowfell Shard",
    "page": 135,
    "kind": "item",
    "status": "played",
    "handledIn": "table",
    "adds": "The curse activity places only the one ability curse chosen, that curse gives Disadvantage on the ability's checks and saves, and it lasts until the bearer's next turn ends.",
    "entry": {
      "choice": {
        "effects": "one"
      },
      "effectChanges": {
        "nhjneZTfpgRwmace": [
          {
            "key": "system.abilities.str.check.roll.mode",
            "type": "add",
            "value": "-1"
          },
          {
            "key": "system.abilities.str.save.roll.mode",
            "type": "add",
            "value": "-1"
          }
        ],
        "iAc2Fe16jXphdJwI": [
          {
            "key": "system.abilities.dex.check.roll.mode",
            "type": "add",
            "value": "-1"
          },
          {
            "key": "system.abilities.dex.save.roll.mode",
            "type": "add",
            "value": "-1"
          }
        ],
        "6DW6R5Rnhy798YDp": [
          {
            "key": "system.abilities.con.check.roll.mode",
            "type": "add",
            "value": "-1"
          },
          {
            "key": "system.abilities.con.save.roll.mode",
            "type": "add",
            "value": "-1"
          }
        ],
        "xtSGArF3DQkwe4Ep": [
          {
            "key": "system.abilities.int.check.roll.mode",
            "type": "add",
            "value": "-1"
          },
          {
            "key": "system.abilities.int.save.roll.mode",
            "type": "add",
            "value": "-1"
          }
        ],
        "f18efpVeupGEwedx": [
          {
            "key": "system.abilities.wis.check.roll.mode",
            "type": "add",
            "value": "-1"
          },
          {
            "key": "system.abilities.wis.save.roll.mode",
            "type": "add",
            "value": "-1"
          }
        ],
        "dyn6QTgQxmn1U5lf": [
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
      },
      "effectEnds": {
        "nhjneZTfpgRwmace": "casterTurnEnd",
        "iAc2Fe16jXphdJwI": "casterTurnEnd",
        "6DW6R5Rnhy798YDp": "casterTurnEnd",
        "xtSGArF3DQkwe4Ep": "casterTurnEnd",
        "f18efpVeupGEwedx": "casterTurnEnd",
        "dyn6QTgQxmn1U5lf": "casterTurnEnd"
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
    "identifier": "tce-beast-of-the-land-charge",
    "name": "Charge",
    "page": 61,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Beast of the Land",
    "adds": "A Maul hit offers the feature: its d6 of slashing joins the hit's damage, then its Strength save is played and a failure leaves the target Prone.",
    "entry": {
      "hitRider": {
        "damage": "dnd5eactivity000",
        "save": "dnd5eactivity000",
        "item": "maul"
      },
      "noDamage": [
        "dnd5eactivity000"
      ],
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
    }
  },

  {
    "identifier": "tce-dancing-item-irrepressible-dance",
    "name": "Irrepressible Dance",
    "page": 29,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Dancing Item",
    "adds": "Each creature that begins its turn within the item's 10 ft reach gets the item's speed card, and the item picks the faster or the slower of its two effects; off while the item is Incapacitated.",
    "entry": {
      "choice": {
        "effects": "one"
      },
      "emanation": {
        "on": "turnStart",
        "activity": "dnd5eactivity000"
      }
    }
  },

  {
    "identifier": "tce-steel-defender-deflect-attack",
    "name": "Deflect Attack",
    "page": 19,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Steel Defender",
    "adds": "When a hostile creature next to the defender is about to attack someone else, the defender is offered its Reaction, and taking it puts Disadvantage on that roll.",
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
              "activity": "dnd5eactivity000"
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
    "identifier": "tce-wildfire-spirit-fiery-teleportation",
    "name": "Fiery Teleportation",
    "page": 40,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Wildfire Spirit",
    "adds": "Using the action teleports the spirit up to the activity's 15 ft range, with the fire burst laid on the square it vacates (spirit excluded); a passed save takes no damage.",
    "entry": {
      "saveDamage": {
        "dnd5eactivity000": "none"
      },
      "teleport": {
        "activity": "dnd5eactivity000",
        "area": "left"
      }
    }
  },

  {
    "identifier": "armor-of-magical-strength-enchanted",
    "name": "Armor of Magical Strength",
    "page": 20,
    "kind": "option",
    "status": "played",
    "handledIn": "table",
    "adds": "When the wearer of the infused armor becomes Prone, it is offered its Reaction: one of the armor's six charges is spent and the Prone condition is removed.",
    "entry": {
      "triggers": [
        {
          "on": "gainsCondition",
          "if": {
            "condition.gained": "prone"
          },
          "do": [
            {
              "type": "use",
              "activity": "@utility:expend-magical-strength-charge"
            },
            {
              "type": "endCondition"
            }
          ]
        }
      ]
    }
  },

  {
    "identifier": "cloud-rune-enchanted",
    "name": "Cloud Rune",
    "page": 44,
    "kind": "option",
    "status": "played",
    "handledIn": "table",
    "adds": "When an attack roll hits the bearer of the item the rune is inscribed on, its Invoke Rune reaction is offered; taken, it spends the use and the hit on the bearer becomes a miss before any damage.",
    "entry": {
      "triggers": [
        {
          "on": "isHit",
          "do": [
            {
              "type": "use",
              "activity": "@utility:invoke-rune"
            },
            {
              "type": "miss"
            }
          ]
        }
      ]
    }
  },

  {
    "identifier": "fire-rune-enchanted",
    "name": "Fire Rune",
    "page": 44,
    "kind": "option",
    "status": "played",
    "handledIn": "table",
    "adds": "On a weapon hit by the bearer of the inscribed item, its rune is offered against the creature hit; while held by it, that creature burns as each of its turns starts and saves again as each ends.",
    "entry": {
      "triggers": [
        {
          "on": "attackHits",
          "free": true,
          "if": {
            "activity.isWeapon": true
          },
          "do": [
            {
              "type": "use",
              "activity": "@save:str",
              "target": "source",
              "free": true
            }
          ]
        },
        {
          "on": "startOfTurn",
          "via": "effect",
          "fromEffect": "@effect:restrained",
          "do": [
            {
              "type": "damage",
              "to": "bearer",
              "activity": "@save:str"
            }
          ]
        },
        {
          "on": "endOfTurn",
          "via": "effect",
          "fromEffect": "@effect:restrained",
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
    "identifier": "tce-homunculus-servant",
    "name": "Homunculus Servant",
    "page": 21,
    "kind": "option",
    "status": "played",
    "handledIn": "table",
    "adds": "The summoned homunculus joins a running combat right after its artificer, and its token is removed when it drops to 0 HP or the artificer dies.",
    "entry": {
      "summon": {
        "initiative": "after",
        "vanishesAtZero": true,
        "vanishesWithCaster": true
      }
    }
  },

  {
    "identifier": "mind-sharpener-enchanted",
    "name": "Mind Sharpener",
    "page": 22,
    "kind": "option",
    "status": "played",
    "handledIn": "table",
    "adds": "After a failed Concentration save, offers the wearer of the infused item its Sharpen Reaction activity; accepted, one of its four charges is spent and the save counts as made, so the spell holds.",
    "entry": {
      "rollBonus": {
        "activity": "@utility:sharpen-reaction",
        "on": [
          "concentration"
        ],
        "succeed": true
      }
    }
  },

  {
    "identifier": "pact-of-the-talisman",
    "name": "Pact of the Talisman",
    "page": 71,
    "kind": "option",
    "status": "played",
    "handledIn": "table",
    "adds": "Right after one of its ability checks, offers the warlock the talisman's activity: one use (proficiency bonus per long rest) is spent and its die is rolled and added to the total.",
    "entry": {
      "rollBonus": {
        "activity": "dnd5eactivity000",
        "on": [
          "check"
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
    "identifier": "protection-of-the-talisman",
    "name": "Protection of the Talisman",
    "page": 71,
    "kind": "option",
    "status": "played",
    "handledIn": "table",
    "adds": "After a save the engine judges failed, Concentration saves included, offers the warlock the talisman's activity: one use is spent and its die added to the total, which may make it a success.",
    "entry": {
      "rollBonus": {
        "activity": "SHdM3kSPKEH35fBa",
        "on": [
          "save",
          "concentration"
        ]
      }
    }
  },

  {
    "identifier": "radiant-weapon-enchanted",
    "name": "Radiant Weapon",
    "page": 22,
    "kind": "option",
    "status": "played",
    "handledIn": "table",
    "adds": "Hit by an attack, the holder of the infused weapon is offered its reaction (one charge, Constitution save) against the attacker; the blindness ends at the attacker's next turn end.",
    "entry": {
      "triggers": [
        {
          "on": "isHit",
          "do": [
            {
              "type": "use",
              "activity": "@save:con",
              "target": "source"
            }
          ]
        }
      ],
      "effectEnds": {
        "@save:con/effect": "bearerTurnEnd"
      }
    }
  },

  {
    "identifier": "rebuke-of-the-talisman",
    "name": "Rebuke of the Talisman",
    "page": 71,
    "kind": "option",
    "status": "played",
    "handledIn": "table",
    "adds": "When the warlock or a non-hostile creature is hit by a seen attacker within 30 ft of the warlock, the reaction is offered and deals the warlock's proficiency bonus as psychic damage to it.",
    "entry": {
      "triggers": [
        {
          "on": "isHit",
          "if": {
            "target.within": {
              "distance": 30,
              "units": "ft"
            },
            "target.seesSource": true
          },
          "do": [
            {
              "type": "use",
              "activity": "ovWSSSwhcriNpTcF",
              "target": "source"
            }
          ]
        },
        {
          "on": "allyIsHit",
          "if": {
            "target.isSelf": false,
            "source.nearSelf": {
              "distance": 30,
              "units": "ft"
            },
            "self.seesSource": true
          },
          "do": [
            {
              "type": "use",
              "activity": "ovWSSSwhcriNpTcF",
              "target": "source"
            }
          ]
        }
      ],
      "dataFixes": [
        {
          "path": "system.activities.ovWSSSwhcriNpTcF.damage.parts",
          "from": [
            {
              "types": []
            }
          ],
          "value": [
            {
              "bonus": "@prof",
              "types": [
                "psychic"
              ]
            }
          ]
        }
      ]
    }
  },

  {
    "identifier": "repulsion-shield-enchanted",
    "name": "Repulsion Shield",
    "page": 23,
    "kind": "option",
    "status": "played",
    "handledIn": "table",
    "adds": "When a melee attack lands on the wielder of the infused shield, its Repulse reaction is offered against the attacker and spends one of the shield's four charges.",
    "entry": {
      "triggers": [
        {
          "on": "isHit",
          "if": {
            "activity.isMelee": true
          },
          "do": [
            {
              "type": "use",
              "activity": "@utility:repulse",
              "target": "source"
            }
          ]
        }
      ]
    }
  },

  {
    "identifier": "stone-rune-enchanted",
    "name": "Stone Rune",
    "page": 45,
    "kind": "option",
    "status": "played",
    "handledIn": "table",
    "adds": "When a hostile creature the bearer of the inscribed item sees finishes its turn within 30 feet, the rune's reaction is offered against it; the charmed creature saves again as each of its turns ends.",
    "entry": {
      "triggers": [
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
              "activity": "@save:wis",
              "target": "source"
            }
          ]
        },
        {
          "on": "endOfTurn",
          "via": "effect",
          "fromEffect": "@effect:charmed",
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
    "identifier": "tashas-otherworldly-guise",
    "name": "Tasha's Otherworldly Guise",
    "page": 116,
    "kind": "spell",
    "status": "validated",
    "handledIn": "table",
    "adds": "At casting the caster picks Upper or Lower Planes and gets only that set of benefits; the Lower set no longer applies passively.",
    "entry": {
      "choice": {
        "effects": "one"
      },
      "dataFixes": [
        {
          "effect": "QMLyaPOTslUqGwnN",
          "path": "transfer",
          "from": true,
          "value": false
        }
      ]
    },
    "uncovered": [
      {
        "origin": "ddb-importer",
        "because": "its plane effects are enchantments renaming its own cast activity, not the benefits; the data fix is official only"
      }
    ],
    "partial": {
      "follow-up-action": 1,
      "no-key": 2
    }
  }
]);
