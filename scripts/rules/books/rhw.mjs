// Generated from registry/rhw.json by npm run build:rules — do not edit.
import { book } from "../book.mjs";

export const BOOK = "RHW";

export const RULES = book(BOOK, [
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
  }
]);
