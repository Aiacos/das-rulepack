// Generated from registry/frhof.json by npm run build:rules — do not edit.
import { book } from "../book.mjs";

export const BOOK = "FRHOF";

export const RULES = book(BOOK, [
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
    "identifier": "doomtide",
    "name": "Doomtide",
    "page": 144,
    "kind": "spell",
    "status": "validated",
    "handledIn": "table",
    "adds": "Creatures entering the fog or ending a turn in it save again; the save penalty ends after the target's next turn.",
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
      "effectEnds": {
        "7Nj8ryyHdxKpoEQe": "bearerTurnEnd"
      }
    },
    "uncovered": [
      {
        "origin": "ddb-importer",
        "because": "the area and replay are set on the official activity only"
      }
    ],
    "partial": {
      "no-key": 2,
      "out-of-combat": 1
    }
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
  }
]);
