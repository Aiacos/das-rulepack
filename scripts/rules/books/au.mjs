// Generated from registry/au.json by npm run build:rules — do not edit.
import { book } from "../book.mjs";

export const BOOK = "AU";

export const RULES = book(BOOK, [
  {
    "identifier": "master-transmuter",
    "name": "Master Transmuter",
    "page": null,
    "kind": "feature",
    "status": "played",
    "compendium": {
      "package": "dnd-arcana-unleashed",
      "id": "aunMasterTransmu"
    },
    "handledIn": "table",
    "origin": "Transmuter 14",
    "adds": "Using Panacea removes Poisoned or Petrified from the creature touched; the item's other activities remove nothing.",
    "entry": {
      "cures": [
        "poisoned",
        "petrified"
      ],
      "curesOn": "Rjy8ZFJwwAu7F7LO"
    }
  },

  {
    "identifier": "mages-manacle",
    "name": "Mage's Manacle",
    "page": 120,
    "kind": "item",
    "status": "played",
    "handledIn": "table",
    "adds": "The binding save only reaches a creature of size Large or below that is Grappled or Incapacitated; any other is left unaffected.",
    "entry": {
      "targets": {
        "unaffectedIf": {
          "any": [
            {
              "not": {
                "target.sizeAtMost": "lg"
              }
            },
            {
              "not": {
                "target.hasStatus": [
                  "grappled",
                  "incapacitated",
                  "paralyzed",
                  "petrified",
                  "stunned",
                  "unconscious"
                ]
              }
            }
          ]
        }
      }
    }
  },

  {
    "identifier": "tramontane-armor-enchanted",
    "name": "Tramontane Armor",
    "page": 124,
    "kind": "item",
    "status": "played",
    "handledIn": "table",
    "adds": "A creature failing the armor's tendril save is dragged in a line toward the wearer, as far as 20 ft, the wearer picking the distance.",
    "entry": {
      "triggers": [
        {
          "on": "failedSave",
          "do": [
            {
              "type": "move",
              "mode": "pull",
              "distance": 20,
              "units": "ft",
              "upTo": true
            }
          ]
        }
      ]
    }
  },

  {
    "identifier": "au-illusory-dragon",
    "name": "Illusory Dragon",
    "page": 40,
    "kind": "spell",
    "status": "played",
    "handledIn": "table",
    "adds": "The illusion is a piloted summon with no turn of its own: for a Bonus Action on the caster's turn it moves up to 60 ft and uses one of its activities (the breath); its use in the cast turn is free.",
    "entry": {
      "summon": {
        "initiative": "after",
        "pilot": {
          "cost": "bonus",
          "distance": 60,
          "units": "ft",
          "onCast": "use"
        }
      }
    }
  }
]);
