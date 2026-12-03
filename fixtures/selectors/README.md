# Selector fixtures

What DAS · Core's role selectors (`@save`, `@save:wis`, `@effect:restrained`, `@save:2`…) must resolve to on the same item as
two tools bring it into a world. One file per origin and per book; the shape was agreed with the Core's maintainer on 2026-12-01.

| File | Book | Kind | Origin | Version read |
|---|---|---|---|---|
| `official.json` | *Player's Handbook* (2024) | 12 spells, 8 items | the official Foundry module | 3.0.0 |
| `ddb-importer.json` | the same | the same | DDB Importer | 7.5.11 |
| `official.monster-manual.json` | *Monster Manual* (2025) | 12 creature features | the official Foundry module | 1.4.0 |
| `ddb-importer.monster-manual.json` | the same | the same | DDB Importer | 7.5.11 |
| `official.dungeon-masters-guide.json` | *Dungeon Master's Guide* (2024) | 12 magic items | the official Foundry module | 3.0.0 |
| `ddb-importer.dungeon-masters-guide.json` | the same | the same | DDB Importer | 7.5.11 |

| `official.players-handbook.character-options.json` | *Player's Handbook* (2024) | 14 feats, 23 class and subclass features | the official Foundry module | 3.0.0 |
| `plutonium.players-handbook.character-options.json` | the same | the same | Plutonium (5etools data) | 2.20.6 |

One pair of files per book: `originVersion` is the version of that book's module, and `book` names it. The two files of the
*Player's Handbook* keep their first names. Feats and class features are a `part` of that book with files of their own,
because their second origin is not the same (see below).

The files hold document ids, activity and effect types, and the data a selector discriminates on (save and check abilities,
damage types, attack type and classification, statuses). No name, no description, nothing from the books.

`expects` gives, for each selector, the id it must resolve to on that origin; `null` means it must not resolve there (no
match, or several). Every item asks the same selectors on every origin. The grammar is the maintainer's (2026-12-01):

`@head[:word…][:rank][/effect[:status]]`

- **head** — an activity type, `any` (every type) or `effect`.
- **words** — what the activity must show, all of them: the ability of a save or check (`@save:wis`), a damage type from its
  damage parts or the healing type of a heal (`@damage:thunder`, `@save:fire`, `@any:force`), the attack kind and
  classification (`@attack:ranged`, `@attack:melee:spell`).
- **rank** — always the last segment (`@save:2`, `@save:wis:2`): the Nth match in sheet order (`sort`, then data order).
- **no rank** — resolves only when exactly one activity or effect matches.
- **`/effect`** — the effect that activity applies: the only one (`@save/effect`) or the only one carrying a status
  (`@save/effect:prone`).
- **`@effect`**, `@effect:status` — the same over the item's own effects.

Words are read from the stored data. One consequence shows in `produce-flame`: the official module leaves the attack's
classification empty (dnd5e fills it in when it prepares a spell), so `@attack:spell` is expected not to resolve there. If the
engine reads prepared data, that expectation is the one to change.

Arrays are in data order; each row carries its `sort`. Only the 2024 version of each item is present: items are keyed by
identifier, so one file cannot hold two editions of the same spell. The 2014 items will come as files of their own.

## What is in, and what is not

Every item was chosen among the identifiers that carry a role fallback in the Core (`content/roles.mjs`) and that both origins
hold, mixing layouts that agree with layouts that differ (an activity split in two, merged, or of another type).

- **Items** are the documents of the equipment packs.
- **Creature features** are items embedded in a creature. The same feature sits on several creatures: on the official side
  every copy is the same document (same ids), and an identifier whose copies differ was left out; on the DDB Importer side
  every copy has the same layout, with ids of its own, and the file holds the first one.
- **Feats and class features** have Plutonium as their second origin, not DDB Importer. DDB Importer fills no compendium
  with them: they arrive only with an imported character, and none was available to read. Plutonium imports them from the
  5etools data; its shapes were read with a data-only import, which creates nothing in the world. Three things differ from
  the other files:
  - Plutonium stores no identifier on most of them. The key is the official identifier of the same feature, matched by the
    slug of its name; whether the engine recognises the imported item under it is not something these files say.
  - Its activity ids are fixed (`dnd5eactivity000`…), and so are the ids of the effects an activity applies. An effect no
    activity applies has no id until the item is created, and Foundry then gives it a random one: the file carries a
    placeholder, `plutoniumeffect0`, numbered by position.
  - An identifier that two official features share was left out.
- **Names are not carried.** The engine also reads the name of an activity or effect (`@utility:create-ward`); the fixtures
  hold no name, so no expectation asks for one, and a fallback written with a name cannot be checked here.
- **Stored data, unrepaired.** An official activity may apply an effect that is not on its item: the Net's save (the Core
  repairs it with a data fix) and several class features, whose activities point at ids ending in `REMOTE`. The files keep
  the stored reference, so a `/effect` selector is expected not to resolve there.
- A word the grammar cannot write (a status in camelCase) is never asked.
