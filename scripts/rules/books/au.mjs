// Generated from registry/au.json by npm run build:rules — do not edit.
import { book } from "../book.mjs";

export const BOOK = "AU";

export const RULES = book(BOOK, [
  {
    "identifier": "catnap",
    "name": "Catnap",
    "page": 37,
    "kind": "spell",
    "status": "validated",
    "handledIn": "table",
    "adds": "Another creature can use its action to wake a sleeping target, ending the effect on it.",
    "entry": {
      "actionEnds": {
        "f3Jeh6DvzX1HEpFL": {
          "by": "other",
          "verb": "wake"
        }
      }
    },
    "partial": {
      "immunity-after-save": 1,
      "no-key": 1,
      "out-of-combat": 1
    }
  }
]);
