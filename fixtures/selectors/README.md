# Selector fixtures

What DAS · Core's role selectors (`@save`, `@save:wis`, `@effect:restrained`, `@save:2`…) must resolve to on the same item as
two tools bring it into a world. One file per origin; the shape was agreed with the Core's maintainer on 2026-12-01.

| File | Origin | Version read |
|---|---|---|
| `official.json` | the official *Player's Handbook* (2024) Foundry module | 3.0.0 |
| `ddb-importer.json` | DDB Importer | 7.5.11 |

The files hold document ids, activity and effect types, and the data a selector discriminates on (save and check abilities,
damage types, attack type and classification, statuses). No name, no description, nothing from the books.

`expects` gives, for each selector, the id it must resolve to on that origin; `null` means it must not resolve there (no
match, or several). Every item asks the same selectors on every origin. How the pack read the selectors:

- `@type` — the only activity of that type; `@effect` — the only effect.
- `@type:N` — the Nth activity of that type in sheet order (`sort`, then data order).
- `@save:abi`, `@check:abi` — the only save or check activity asking that ability.
- `@effect:status` — the only effect carrying that status.

Arrays are in data order; each row carries its `sort`. Only the 2024 version of each item is present: items are keyed by
identifier, so one file cannot hold two editions of the same spell.
