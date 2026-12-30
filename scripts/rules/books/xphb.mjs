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
  }
]);
