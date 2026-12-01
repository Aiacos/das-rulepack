// Generated from registry/rhw.json by npm run build:rules — do not edit.
import { book } from "../book.mjs";

export const BOOK = "RHW";

export const RULES = book(BOOK, [
  {
    "identifier": "rhw-azalin-rex-paralyzing-touch",
    "name": "Paralyzing Touch",
    "page": 62,
    "kind": "monster",
    "status": "validated",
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
    "identifier": "rhw-madam-eva-apocalyptic-visions",
    "name": "Apocalyptic Visions",
    "page": 253,
    "kind": "monster",
    "status": "validated",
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
    "status": "validated",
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
    "identifier": "rhw-ramya-vasavadan-words-of-silence",
    "name": "Words of Silence",
    "page": 116,
    "kind": "monster",
    "status": "validated",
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
  }
]);
