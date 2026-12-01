// Generated from registry/wow.json by npm run build:rules — do not edit.
import { book } from "../book.mjs";

export const BOOK = "WOW";

export const RULES = book(BOOK, [
  {
    "identifier": "wow-anubarak-swarm-aura",
    "name": "Swarm Aura",
    "page": 171,
    "kind": "monster",
    "status": "validated",
    "handledIn": "table",
    "adds": "At the end of each of his turns every creature in the insect aura takes the damage.",
    "entry": {
      "emanation": {
        "on": "ownTurnEnd"
      }
    },
    "partial": {
      "no-key": 1
    }
  },

  {
    "identifier": "wow-bloodmage-thalnos-spirit-gale",
    "name": "Spirit Gale",
    "page": 202,
    "kind": "monster",
    "status": "validated",
    "handledIn": "table",
    "origin": "Bloodmage Thalnos",
    "adds": "A failed save leaves the target restrained.",
    "entry": {
      "triggers": [
        {
          "on": "failedSave",
          "do": [
            {
              "type": "status",
              "status": "restrained"
            }
          ]
        }
      ]
    },
    "partial": {
      "no-key": 1
    }
  },

  {
    "identifier": "wow-gelihast-intercept",
    "name": "Intercept",
    "page": 176,
    "kind": "monster",
    "status": "validated",
    "handledIn": "table",
    "origin": "Gelihast",
    "adds": "The move made with this legendary action draws no opportunity attacks.",
    "entry": {
      "noOpportunity": "afterUse"
    },
    "partial": {
      "follow-up-action": 1,
      "use-limit": 1
    }
  },

  {
    "identifier": "wow-old-ironbark-natures-fury",
    "name": "Nature’s Fury",
    "page": 189,
    "kind": "monster",
    "status": "validated",
    "handledIn": "table",
    "origin": "Old Ironbark",
    "adds": "The blinding and deafening from a failed save end as the user's next turn begins.",
    "entry": {
      "effectEnds": {
        "aXBUs1m8sNdpZUhP": "casterTurnStart"
      }
    }
  },

  {
    "identifier": "wow-pandarian-dragon-turtle-bite",
    "name": "Bite",
    "page": 104,
    "kind": "monster",
    "status": "validated",
    "handledIn": "table",
    "origin": "Pandarian Dragon Turtle",
    "adds": "A hit leaves a Large or smaller target grappled.",
    "entry": {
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
            }
          ]
        }
      ]
    },
    "carries": {
      "from": "bite",
      "keys": [
        "drain"
      ]
    }
  },

  {
    "identifier": "wow-prince-tortheldrin-fel-rush",
    "name": "Fel Rush",
    "page": 193,
    "kind": "monster",
    "status": "validated",
    "handledIn": "table",
    "origin": "Prince Tortheldrin",
    "adds": "His movement from this action provokes no opportunity attacks.",
    "entry": {
      "noOpportunity": "afterUse"
    },
    "partial": {
      "no-key": 1
    }
  },

  {
    "identifier": "wow-pustulant-monstrosity-pestilent-pustules",
    "name": "Pestilent Pustules",
    "page": 213,
    "kind": "monster",
    "status": "validated",
    "handledIn": "table",
    "origin": "Pustulant Monstrosity",
    "adds": "A creature landing a melee hit on it takes the poison damage of this feature.",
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
              "activity": "ygrSWyW74qN5CGhi"
            }
          ]
        }
      ]
    }
  },

  {
    "identifier": "wow-scarlet-commander-mograine-consecrated-aura",
    "name": "Consecrated Aura",
    "page": 205,
    "kind": "monster",
    "status": "validated",
    "handledIn": "table",
    "origin": "Scarlet Commander Mograine",
    "adds": "At the end of each of its turns, every creature close by takes the aura's radiant damage.",
    "entry": {
      "emanation": {
        "on": "ownTurnEnd",
        "activity": "WekLVYAhiX1OTXox"
      }
    },
    "partial": {
      "no-key": 1
    }
  },

  {
    "identifier": "dream-flight",
    "name": "Dream Flight",
    "page": 31,
    "kind": "spell",
    "status": "validated",
    "handledIn": "table",
    "adds": "While the spell's flight effect is on the caster, its movement draws no opportunity attacks.",
    "entry": {
      "noOpportunity": "whileEffect"
    },
    "partial": {
      "table-ruling": 1,
      "use-limit": 1
    }
  },

  {
    "identifier": "hand-of-guldan",
    "name": "Hand of Gul'dan",
    "page": 65,
    "kind": "spell",
    "status": "validated",
    "handledIn": "table",
    "adds": "Entering the sphere or ending a turn there forces the spirit save, once a turn.",
    "entry": {
      "triggers": [
        {
          "on": [
            "enter",
            "turnEnd"
          ],
          "do": [
            {
              "type": "replay",
              "activity": "OViUGo29ghlddB21"
            }
          ]
        }
      ]
    }
  },

  {
    "identifier": "rain-of-fire",
    "name": "Rain of Fire",
    "page": 65,
    "kind": "spell",
    "status": "validated",
    "handledIn": "table",
    "adds": "A creature entering the burning area or ending its turn in it saves again, once per turn.",
    "entry": {
      "triggers": [
        {
          "on": [
            "enter",
            "turnEnd"
          ],
          "do": [
            {
              "type": "replay",
              "activity": "53hD1qnuFp9nctJP"
            }
          ]
        }
      ]
    },
    "partial": {
      "no-key": 2
    }
  }
]);
