// Generated from registry/frhof.json by npm run build:rules — do not edit.
import { book } from "../book.mjs";

export const BOOK = "FRHOF";

export const RULES = book(BOOK, [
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
  }
]);
