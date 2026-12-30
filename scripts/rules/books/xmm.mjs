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
    "identifier": "xmm-ancient-brass-dragon-sleep-breath",
    "name": "Sleep Breath",
    "page": 56,
    "kind": "monster",
    "status": "played",
    "handledIn": "table",
    "origin": "Ancient Brass Dragon",
    "adds": "The sleep lasts ten minutes rather than the item's one, and a neighbour can spend its action to wake the sleeper.",
    "entry": {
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
  }
]);
