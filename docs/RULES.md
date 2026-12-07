# ✨ What it covers

Every rule of DAS · Rule Pack, book by book. Back to the [README](../README.md).

"Played" means the rule was exercised in a running world (Foundry 14.370, dnd5e 6.1.0, DAS · Core 0.283.0, items imported by
DDB Importer 7.6.0), on the GM's client, through the engine's own testing interface. "Validated" means the rule passes the
engine's validator and uses the same building block as a rule that was played (the repeated save at the end of a turn is the
one played with Psychic Scream), but has not been played itself. Nothing was played from a player's client.

"Pending" means the rule is written for a key that no released DAS · Core knows yet (the `sense` block): it is registered,
and rejected by an older engine without harm, but was neither validated by this repository's tests nor played.

The tables below are generated from the rules themselves (`scripts/rules/books/`, `npm run books`; do not edit them by hand), book by book: first the
books published as an official Foundry VTT module, then the others, by year.

<!-- auto:rules -->
### TCE · Tasha's Cauldron of Everything (2020)

Published as an official Foundry VTT module (`dnd-tashas-cauldron`).

| Rule | Kind | Page | What the module adds | Handled in | Status |
|---|---|---|---|---|---|
| Green-Flame Blade | Spell | p.107 | Casting it makes one melee attack with a weapon you hold. From 5th level the attack adds 1d8 fire on a hit (2d8 at 11th, 3d8 at 17th). On a hit you choose a creature within 5 feet of the target: it takes fire damage equal to your spellcasting modifier, plus the same dice. Not checked on official (the rule predates it). | code | Played |
| Lightning Lure | Spell | p.107 | On a failed save the target is pulled up to 10 ft toward the caster. The imported item's target (a "0-foot emanation" that never contains anyone) is corrected to one creature. Not checked on official (the rule predates it). | table | Played |
| Tasha's Mind Whip | Spell | p.115 | No reactions until the end of the target's next turn; on that turn, an action or a bonus action, not both. Not checked on official (the rule predates it). | table | Played |
| Tasha's Caustic Brew | Spell | p.115 | No damage on the cast; 2d4 acid at the start of each of the target's turns; an action ends it. Not checked on official (the rule predates it). | table | Played |
| Channel Divinity: Balm of Peace (Peace 2) | Feature | p.32 | The cleric's move with this action provokes no opportunity attacks. Partial: 1 expectation left to the table (table-ruling 1). | table, partial | Validated |
| Summon Wildfire Spirit (Wildfire 2) | Feature | p.39 | The blast around the arriving spirit deals fire damage on a failed Dexterity save. Partial: 4 expectations left to the table (no-key 3, table-ruling 1). | table, partial | Validated |
| Tasha's Otherworldly Guise | Spell | p.116 | At casting the caster picks Upper or Lower Planes and gets only that set of benefits; the Lower set no longer applies passively. Not covered on ddb-importer: its plane effects are enchantments renaming its own cast activity, not the benefits; the data fix is official only. Partial: 3 expectations left to the table (follow-up-action 1, no-key 2). | table, partial | Validated |

Held for a person (Ruling R27): gated, not registered with DAS · Core until a person settles them.

| Held rule | Kind | Page | Status |
|---|---|---|---|
| Infectious Fury (Beast 10) | Feature | p.24 | Held: reviewer unsure |
| Channel Divinity: Order's Demand (Order 2) | Feature | p.31 | Held: review disagrees |
| Guarded Mind (Psi Warrior 10) | Feature | p.42 | Held: review disagrees |
| Swarming Dispersal (Swarmkeeper 15) | Feature | p.59 | Held: not reviewed yet |
| Atlas of Endless Horizons | Item | p.120 | Held: not reviewed yet |
| Libram of Souls and Flesh | Item | p.129 | Held: review disagrees |
| Fire Rune | Option | p.44 | Held: review disagrees |
| Hill Rune | Option | p.45 | Held: reviewer could not express it |
| Stone Rune | Option | p.45 | Held: review disagrees |

### XDMG · Dungeon Master's Guide (2024)

Published as an official Foundry VTT module (`dnd-dungeon-masters-guide`).

| Rule | Kind | Page | What the module adds | Handled in | Status |
|---|---|---|---|---|---|
| Book of Vile Darkness | Item | p.238 | A Fiend or an Undead is left unaffected by the book's speech. Not covered on ddb-importer: engineered against the official item only (Ruling R43). Engineered (Ruling R43): proven by one recorded play of a hand-written scenario, not reviewed; for the owner's eye. Left to the table: The damage the speaker takes on each use, who stands within 15 feet, and the book's other properties (attunement save, lore, ability scores) stay with the GM. | table | Played |
| Sword of Answering | Item | p.313 | Hurt by an adjacent creature, the wielder is offered the sword's reaction attack on it, rolled with Advantage. Not covered on ddb-importer: engineered against the official item only (Ruling R43). Engineered (Ruling R43): proven by one recorded play of a hand-written scenario, not reviewed; for the owner's eye. Left to the table: Ignoring the target's Immunity or Resistance, and a reach longer than 5 feet, are left to the GM. | table | Played |

Held for a person (Ruling R27): gated, not registered with DAS · Core until a person settles them.

| Held rule | Kind | Page | Status |
|---|---|---|---|
| Cloak of Invisibility | Item | p.244 | Held: review disagrees |
| Rival Coin | Item | p.296 | Held: review disagrees |

### XPHB · Player's Handbook (2024)

Published as an official Foundry VTT module (`dnd-players-handbook`).

| Rule | Kind | Page | What the module adds | Handled in | Status |
|---|---|---|---|---|---|
| Psychic Veil (Soulknife 13) | Feature | p.135 | A missed attack no longer drops the invisibility; an attack that hits and deals damage still does. | code + table | Played |
| Inspiring Smite (Oath of Glory 3) | Feature | p.114 | The Temporary Hit Points are divided among the chosen creatures as the paladin likes, where the engine splits them evenly. | table | Played |
| Dreadful Strikes (Fey Wanderer 3) | Feature | p.124 | The extra Psychic die is once per turn for each target, not once per turn for the ranger. | code + table | Played |
| Power of the Wilds (Wild Heart 14) | Feature | p.55 | The option taken lasts only while the barbarian rages, and a second option in the same Rage is warned against. Engineered (Ruling R43): proven by one recorded play of a hand-written scenario, not reviewed; for the owner's eye. Left to the table: The Lion's Disadvantage, the Ram's Prone on a hit and the Falcon's no-armor condition are applied by hand. | table | Played |
| Rage of the Gods (Zealot 14) | Feature | p.57 | The divine form can only be taken while the barbarian rages (forceable warning otherwise) and its effect is removed when the barbarian falls to 0 HP. Engineered (Ruling R43): proven by one recorded play of a hand-written scenario, not reviewed; for the owner's eye. Left to the table: Revivification (reaction setting a nearby creature's HP instead of dropping to 0) is by hand; taking the form later in a Rage than its start is not refused. | table | Played |
| Inspiring Movement (Dance 6) | Feature | p.64 | The bard is offered this reaction as soon as a visible adjacent foe finishes a turn. Engineered (Ruling R43): proven by one recorded play of a hand-written scenario, not reviewed; for the owner's eye. Left to the table: Both half-Speed moves, the ally's reaction and their freedom from opportunity attacks are left to the players. | table | Played |
| Tandem Footwork (Dance 6) | Feature | p.64 | When the bard first gets an Initiative value, the engine offers the item's activity: it spends a Bardic Inspiration use, rolls the die and adds it to the bard's Initiative. Engineered (Ruling R43): proven by one recorded play of a hand-written scenario, not reviewed; for the owner's eye. Left to the table: Adding the same rolled number to allies within 30 ft who can see or hear the bard, and refusing the offer while the bard is Incapacitated, stay with the table. | table | Played |
| Unbreakable Majesty (Glamour 14) | Feature | p.66 | While the presence is on the bard, a hit on the bard offers the Recoil Save to the attacker at no Reaction cost; a failed save turns the hit into a miss; Incapacitated ends the presence. Engineered (Ruling R43): proven by one recorded play of a hand-written scenario, not reviewed; for the owner's eye. Left to the table: The window opens on every hit while the presence lasts: only the first hit on the bard in a given turn should get it, so later hits that turn are declined at the table. | table | Played |
| Battle Magic (Valor 14) | Feature | p.67 | Right after the bard casts a one-action spell on its turn, the feature's Bonus Action is offered; taken, it opens one free weapon attack. Engineered (Ruling R43): proven by one recorded play of a hand-written scenario, not reviewed; for the owner's eye. Left to the table: The item's Bonus Action can still be used by hand on a turn with no one-action spell cast; the table refuses it then. | table | Played |
| Radiance of the Dawn (Light 3) | Feature | p.74 | The flash dispels the magical darkness its area covers. Engineered (Ruling R43): proven by one recorded play of a hand-written scenario, not reviewed; for the owner's eye. Left to the table: The flash is written as a dim light on its zone, lasting as long as the zone; whom the cleric chooses stays with the player; save and damage are the item's own. | table | Played |
| Improved Duplicity (Trickery 17) | Feature | p.76 | The cleric's attacks get Advantage against a foe standing next to the Invoke Duplicity illusion, wherever the cleric is. Engineered (Ruling R43): proven by one recorded play of a hand-written scenario, not reviewed; for the owner's eye. Left to the table: Advantage for allies' attacks near the illusion, and the heal when the illusion ends (the item's heal activity, used by hand). | table | Played |
| Arcane Charge (Eldritch Knight 15) | Feature | p.98 | Using the feature lets the fighter pick a destination at once and teleports them there, up to 30 feet away. Engineered (Ruling R43): proven by one recorded play of a hand-written scenario, not reviewed; for the owner's eye. Left to the table: The link with Action Surge is the player's: the feature is used by hand when the surge is. | table | Played |
| Bulwark of Force (Psi Warrior 15) | Feature | p.99 | The cover the feature gives ends at once when the psi warrior who gave it becomes Incapacitated. Engineered (Ruling R43): proven by one recorded play of a hand-written scenario, not reviewed; for the owner's eye. Left to the table: Restoring the use with a Psionic Energy Die is done by hand with the item's second activity. | table | Played |
| Psi-Powered Leap (Psi Warrior 7) | Feature | p.99 | The leap's flying speed is removed when the turn it was used in ends. | table | Validated |
| Hand of Harm (Mercy 3) | Feature | p.104 | On an Unarmed Strike that hits, the monk is offered the extra Necrotic damage for 1 Focus Point, once per turn. Engineered (Ruling R43): proven by one recorded play of a hand-written scenario, not reviewed; for the owner's eye. Left to the table: The Poisoned rider a later Mercy feature adds to this strike is applied by hand. | table | Played |
| Cloak of Shadows (Shadow 17) | Feature | p.105 | The shroud can only be raised in Dim Light or Darkness, and it ends when the monk becomes Incapacitated. Engineered (Ruling R43): proven by one recorded play of a hand-written scenario, not reviewed; for the owner's eye. Left to the table: Ending a turn in Bright Light, moving through occupied spaces and the free Flurry of Blows stay with the table. | table | Played |
| Shadow Step (Shadow 6) | Feature | p.105 | The teleport is only allowed from and to a space in Dim Light or Darkness, up to 60 feet away. Engineered (Ruling R43): proven by one recorded play of a hand-written scenario, not reviewed; for the owner's eye. Left to the table: Advantage on the next melee attack this turn is applied by hand. | table | Played |
| Undying Sentinel (Ancients 15) | Feature | p.116 | At 0 Hit Points the paladin is asked whether to rise; the feature then spends its use and heals them. Engineered (Ruling R43): proven by one recorded play of a hand-written scenario, not reviewed; for the owner's eye. Left to the table: The item heals from zero, one point short of the book: add 1 Hit Point by hand. Agelessness is narrative. | table | Played |
| Glorious Defense (Glory 15) | Feature | p.115 | The paladin is offered this reaction on a hit against itself or a seen creature within 10 feet; the attack loses its Charisma modifier. Engineered (Ruling R43): proven by one recorded play of a hand-written scenario, not reviewed; for the owner's eye. Left to the table: The weapon attack on the attacker after a resulting miss is left to the player. | table | Played |
| Relentless Avenger (Vengeance 7) | Feature | p.117 | An Opportunity Attack of the paladin that hits puts the feature's Speed 0 effect on the creature hit. Engineered (Ruling R43): proven by one recorded play of a hand-written scenario, not reviewed; for the owner's eye. Left to the table: The paladin's own move of half their Speed within the same Reaction is made by hand. | table | Played |
| Spell Thief (Arcane Trickster 17) | Feature | p.133 | When a spell attack hits the rogue, its reaction is offered: the caster rolls the feature's Intelligence save, and a failure turns the hit into a miss. Engineered (Ruling R43): proven by one recorded play of a hand-written scenario, not reviewed; for the owner's eye. Left to the table: Spells that reach the rogue without an attack roll (saves, areas, automatic effects), learning the stolen spell for 8 hours and barring the caster from it stay at the table. | table | Played |
| Envenom Weapons (Assassin 13) | Feature | p.134 | The envenomed poison damage is dealt through any poison resistance. | table | Validated |
| Warping Implosion (Aberrant 18) | Feature | p.146 | Using Implode teleports the sorcerer up to 120 ft, its area stays on the vacated space, foes failing the save are pulled toward it; it costs the action and the use. Engineered (Ruling R43): proven by one recorded play of a hand-written scenario, not reviewed; for the owner's eye. Left to the table: The pull stops beside the sorcerer if the save resolves before the jump; using Warp alone still teleports with no implosion; restoring the use with Sorcery Points stays as in the data. | table | Played |
| Tides of Chaos (Wild Magic 3) | Feature | p.149 | Before each of its own attack rolls the holder is offered the feature's use, costing no Reaction, for Advantage; a leveled spell cast with a slot then gives the spent use back. Engineered (Ruling R43): proven by one recorded play of a hand-written scenario, not reviewed; for the owner's eye. Left to the table: Advantage on ability checks and saving throws, the forced Wild Magic Surge roll after the recharging cast, and the Sorcerer-spell limit on that cast stay with the table. | table | Played |
| Bend Luck (Wild Magic 6) | Feature | p.149 | When a seen attacker hits the sorcerer or another creature, the reaction is offered: paid with a Sorcery Point, a d4 is subtracted and the hit rejudged. Engineered (Ruling R43): proven by one recorded play of a hand-written scenario, not reviewed; for the owner's eye. Left to the table: The d4 added as a bonus to another creature's roll, and the penalty on saves, ability checks or attacks that missed, stay with the table. | table | Played |
| Thought Shield (Great Old One 10) | Feature | p.163 | The bearer resists Psychic damage, and whoever deals it some takes as much as the bearer took. Engineered (Ruling R43): proven by one recorded play of a hand-written scenario, not reviewed; for the owner's eye. Left to the table: Shielding thoughts from telepathy is left to the GM. | table | Played |
| Expert Divination (Diviner 6) | Feature | p.173 | After a Divination spell cast from a slot of level 2 or higher, the engine offers the item's slot-refund activity. Engineered (Ruling R43): proven by one recorded play of a hand-written scenario, not reviewed; for the owner's eye. Left to the table: The offer always refunds a level 1 slot (the activity at its base); to recover a higher slot (still below the one spent, at most 5) answer No and use the activity by hand. | table | Played |
| Whispering Aura (Mind Flayer Only) (Aberrant Spirit) | Monster feature | p.322 | At the start of the spirit's turn, nearby creatures make the psychic save. Not covered on ddb-importer: DDB Importer monster features: world ids and generic identifiers. Partial: 2 expectations left to the table (no-key 1, trigger-filter 1). | table, partial | Validated |
| Heated Body (Metal Only) (Construct Spirit) | Monster feature | p.324 | A creature landing a melee hit on the spirit takes its fire damage. Not covered on ddb-importer: DDB Importer monster features: world ids and generic identifiers. Partial: 1 expectation left to the table (target-state 1). | table, partial | Validated |
| Leomund's Tiny Hut | Spell | p.291 | Casting leaves a timed mark on the caster; while it lasts, spells of level 3 or lower cast from outside 10 feet of the caster cannot affect anyone within that radius. Not covered on ddb-importer: engineered against the official item only (Ruling R43). Engineered (Ruling R43): proven by one recorded play of a hand-written scenario, not reviewed; for the owner's eye. Left to the table: Barring outsiders, one-way opacity, interior light and weather, failing when too small, and ending when the caster steps out or recasts stay with the GM. | table | Played |
| Magic Jar | Spell | p.294 | The casting activity puts the Catatonic effect on the caster with no target picked; while it lasts the caster has Speed 0 and cannot react. Not covered on ddb-importer: engineered against the official item only (Ruling R43). Engineered (Ruling R43): proven by one recorded play of a hand-written scenario, not reviewed; for the owner's eye. Left to the table: Possession and control of the host, swapped hit points and physical scores, the 24-hour immunity, range checks, the return, host death and the container's fate stay with the table. | table | Played |

Held for a person (Ruling R27): gated, not registered with DAS · Core until a person settles them.

| Held rule | Kind | Page | Status |
|---|---|---|---|
| Stony Lethargy (Stone Only) (Construct Spirit) | Monster feature | p.324 | Held: review disagrees |
| Festering Aura (Putrid Only) (Undead Spirit) | Monster feature | p.328 | Held: review disagrees |

### EFA · Eberron: Forge of the Artificer (2025)

Published as an official Foundry VTT module (`dnd-forge-artificer`).

| Rule | Kind | Page | What the module adds | Handled in | Status |
|---|---|---|---|---|---|
| Greater Aberrant Mark | Feat | p.43 | The use of the Aberrant Dragonmark feat comes back on a Short Rest too. Engineered (Ruling R43): proven by one recorded play of a hand-written scenario, not reviewed; for the owner's eye. Left to the table: The larger die is the item's own effect; the temporary hit points gained on casting a cantrip are used by hand from the item's activity. | table | Played |
| Greater Mark of Handling | Feat | p.43 | The command takes only a Beast or a Monstrosity. Engineered (Ruling R43): proven by one recorded play of a hand-written scenario, not reviewed; for the owner's eye. Left to the table: When the fright ends is left to the GM (the engine leaves a Frightened state behind when the item's effect ends); the mount's Reaction stays with the players; the larger die is the item's own effect. | table | Played |
| Eldritch Cannon (Artillerist 3) | Feature | p.16 | The cannon stays out of the turn order, is removed at 0 Hit Points, and goes after one hour. Engineered (Ruling R43): proven by one recorded play of a hand-written scenario, not reviewed; for the owner's eye. Left to the table: One cannon at a time, dismissing it early and aiming its options from the cannon's own space are the table's. | table | Played |
| Steel Defender (Battle Smith 3) | Feature | p.18 | The defender joins a running combat right after its maker, a new one sends the earlier away, and it goes if the maker dies. Engineered (Ruling R43): proven by one recorded play of a hand-written scenario, not reviewed; for the owner's eye. Left to the table: Dodge unless commanded with a Bonus Action, acting freely while the maker is Incapacitated, and the revival timing are manual. | table | Played |
| Arcane Jolt (Battle Smith 9) | Feature | p.19 | On an attack that hits, the artificer is offered the extra Force damage for one use of the feature, once per turn. Engineered (Ruling R43): proven by one recorded play of a hand-written scenario, not reviewed; for the owner's eye. Left to the table: The magic-weapon requirement, hits by the Steel Defender and the healing option are handled by hand. | table | Played |
| Mapping Magic (Cartographer 3) | Feature | p.21 | The jump takes its bearer to a free space up to 10 feet away, and no farther. Engineered (Ruling R43): proven by one recorded play of a hand-written scenario, not reviewed; for the owner's eye. Left to the table: The movement the jump costs, the arrival beside a map holder, the ban at Speed 0 and the free castings of the feature stay with the player and the GM. | table | Played |
| Guided Precision (Cartographer 5) | Feature | p.21 | Damage taken asks for no Concentration save while Faerie Fire is the only spell the artificer concentrates on. Engineered (Ruling R43): proven by one recorded play of a hand-written scenario, not reviewed; for the owner's eye. Left to the table: The Intelligence bonus to one damage roll each turn is added by hand with the item's activity. | table | Played |
| Boots of the Winding Path | Item | p.112 | Using the boots lets the wearer pick a destination at once and teleports them there, up to 15 feet away. Not covered on ddb-importer: engineered against the official item only (Ruling R43). Engineered (Ruling R43): proven by one recorded play of a hand-written scenario, not reviewed; for the owner's eye. Left to the table: That the wearer stood in the arrival space earlier this turn is the table's to check. | table | Played |
| Flail (Emerald Claw Commander) | Monster feature | p.90 | The hit's marker effect on the target lasts until the start of the user's next turn. Partial: 2 expectations left to the table (no-key 1, trigger-filter 1). | table, partial | Validated |
| Flail (Emerald Claw Knight) | Monster feature | p.90 | The hit's marker effect on the target lasts until the start of the user's next turn. Partial: 2 expectations left to the table (no-key 1, trigger-filter 1). | table, partial | Validated |
| Construct Resilience (Warforged) | Species trait | p.38 | The bearer rolls with Advantage a saving throw against anything that would give the Poisoned condition. Engineered (Ruling R43): proven by one recorded play of a hand-written scenario, not reviewed; for the owner's eye. Left to the table: A save made later only to END the Poisoned condition is rolled with Advantage by hand. | table | Played |
| Homunculus Servant | Spell | p.21 | The homunculus joins a running combat right after its caster, and casting again removes the earlier one. Not covered on ddb-importer: engineered against the official item only (Ruling R43). Engineered (Ruling R43): proven by one recorded play of a hand-written scenario, not reviewed; for the owner's eye. Left to the table: Its Dodge and its moving out of danger when given no command are played by hand. | table | Played |

Held for a person (Ruling R27): gated, not registered with DAS · Core until a person settles them.

| Held rule | Kind | Page | Status |
|---|---|---|---|
| Mark of Sentinel | Feat | p.41 | Held: not reviewed yet |
| Ingenious Movement (Cartographer 9) | Feature | p.21 | Held: reviewer unsure |
| Primal Fear (Dreaming Dark Mindkiller) | Monster feature | p.60 | Held: review disagrees |
| Shadow Cloak (Shadow-Marked Agent) | Monster feature | p.84 | Held: review disagrees |

### FRAIF · Forgotten Realms: Adventures in Faerûn (2025)

Published as an official Foundry VTT module (`dnd-adventures-faerun`).

| Rule | Kind | Page | What the module adds | Handled in | Status |
|---|---|---|---|---|---|
| Calimemnon Crystal | Item | p.243 | The cold aura stays around the wearer and hits creatures that come in or finish a turn inside; the damage ray deals radiant. Not covered on ddb-importer: its aura is a utility activity with a separate damage activity; triggers and fixes bind the official ids only. Partial: 3 expectations left to the table (no-key 2, use-time-choice 1). | table, partial | Validated |
| Deathdance | Item | p.237 | Humanoid targets succeed on the Constitution save automatically. | table | Validated |
| Orb of Damara | Item | p.246 | Foes beginning their turn near the bearer roll the fear save; frightened lasts until that foe's next turn begins. Not covered on ddb-importer: emanation holds a single activity id; the importer item splits the aura into its own utility and save activities. Partial: 7 expectations left to the table (form-change 1, immunity-after-save 1, no-key 2, out-of-combat 1, table-ruling 1, use-time-choice 1). | table, partial | Validated |
| Ulcrun | Item | p.237 | A successful save deals no damage at all. Partial: 1 expectation left to the table (no-key 1). | table, partial | Played |
| Spore Salvo (Adult Deep Dragon) | Monster feature | p.258 | The poisoning lasts at most one minute; repeat saves come from the engine. Not covered on ddb-importer: DDB Importer monster features: world ids and generic identifiers. Partial: 1 expectation left to the table (use-limit 1). | table, partial | Validated |
| Unearth Ruins (Adult Spirit Dragon) | Monster feature | p.278 | The ground in the raised area becomes difficult terrain. Not covered on ddb-importer: DDB Importer monster features: world ids and generic identifiers. Partial: 1 expectation left to the table (use-limit 1). | table, partial | Validated |
| Spore Salvo (Ancient Deep Dragon) | Monster feature | p.259 | The poisoning lasts at most one minute; repeat saves come from the engine. Not covered on ddb-importer: DDB Importer monster features: world ids and generic identifiers. Partial: 1 expectation left to the table (use-limit 1). | table, partial | Validated |
| Unearth Ruins (Ancient Spirit Dragon) | Monster feature | p.279 | The ground in the raised area becomes difficult terrain. Not covered on ddb-importer: DDB Importer monster features: world ids and generic identifiers. Partial: 1 expectation left to the table (use-limit 1). | table, partial | Validated |
| Withdraw (Karas Chembryl) | Monster feature | p.263 | Her movement after using this bonus action provokes no opportunity attacks. Partial: 1 expectation left to the table (no-key 1). | table, partial | Validated |
| Deathly Teleport (Sammaster (Lich Form)) | Monster feature | p.276 | Using the action teleports him up to 60 feet to a space he picks. Partial: 1 expectation left to the table (no-key 1). Carries over 1 engine key (magical). | table, partial | Validated |

Held for a person (Ruling R27): gated, not registered with DAS · Core until a person settles them.

| Held rule | Kind | Page | Status |
|---|---|---|---|
| Crown of Horns | Item | p.243 | Held: review disagrees |
| Prespra | Item | p.237 | Held: review disagrees |
| Legendary Resistance (Adult Deep Dragon) | Monster feature | p.258 | Held: reviewer could not express it |
| Time-Warping Breath (Adult Spirit Dragon) | Monster feature | p.278 | Held: reviewer could not express it |
| Legendary Resistance (Adult Spirit Dragon) | Monster feature | p.278 | Held: reviewer could not express it |
| Legendary Resistance (Ancient Deep Dragon) | Monster feature | p.259 | Held: reviewer could not express it |
| Time-Warping Breath (Ancient Spirit Dragon) | Monster feature | p.279 | Held: reviewer could not express it |
| Legendary Resistance (Ancient Spirit Dragon) | Monster feature | p.279 | Held: reviewer could not express it |
| Legendary Resistance (Beast of Malar) | Monster feature | p.251 | Held: reviewer could not express it |
| Legendary Resistance (Biha Babir) | Monster feature | p.253 | Held: reviewer could not express it |
| Legendary Resistance (Dead Three Scion) | Monster feature | p.256 | Held: reviewer could not express it |
| Drow Hand Crossbow (Drow Elite Warrior of Lolth) | Monster feature | p.260 | Held: review disagrees |
| Fey Ancestry (Drow Elite Warrior of Lolth) | Monster feature | p.260 | Held: the engine already does it |
| Fey Ancestry (Drow Mage of Lolth) | Monster feature | p.261 | Held: the engine already does it |
| Fey Ancestry (Drow of Lolth) | Monster feature | p.260 | Held: the engine already does it |
| Fey Ancestry (Drow Priestess of Lolth) | Monster feature | p.261 | Held: the engine already does it |
| Legendary Resistance (Karas Chembryl) | Monster feature | p.263 | Held: reviewer could not express it |
| Legendary Resistance (Sammaster (Dracolich Form)) | Monster feature | p.275 | Held: reviewer could not express it |
| Legendary Resistance (Sammaster (Lich Form)) | Monster feature | p.276 | Held: reviewer could not express it |
| Consume (Spore of Moander) | Monster feature | p.280 | Held: its identifier would drop engine behaviour |
| Flyby (Swan Form Only) (Swanmay) | Monster feature | p.281 | Held: reviewer could not express it |
| Legendary Resistance (Valindra Shadowmantle) | Monster feature | p.283 | Held: reviewer could not express it |
| Aura of Dread (Zhentilar Paladin of Bane) | Monster feature | p.285 | Held: reviewer unsure |
| Legendary Resistance (Zlan) | Monster feature | p.287 | Held: reviewer could not express it |

### FRHOF · Forgotten Realms: Heroes of Faerûn (2025)

Published as an official Foundry VTT module (`dnd-heroes-faerun`).

| Rule | Kind | Page | What the module adds | Handled in | Status |
|---|---|---|---|---|---|
| Boon of Poison Mastery | Feat | p.43 | The bearer of the boon is immune to the Poisoned condition, held by the engine as an effect on the actor while the feat is there. Engineered (Ruling R43): proven by one recorded play of a hand-written scenario, not reviewed; for the owner's eye. Left to the table: Immunity to Poison damage (no engine key grants a damage immunity without an effect in the data) and the once-per-turn maximized Poison dice stay manual. | table | Played |
| Boon of Revelry | Feat | p.43 | Damage asks the bearer for no Constitution save while all it concentrates on is Otto's dance spell (official and DDB identifiers). Engineered (Ruling R43): proven by one recorded play of a hand-written scenario, not reviewed; for the owner's eye. Left to the table: Granting and preparing the spell, its free cast per Long Rest, casting it without components, and the no-verbal-spells and singing riders on the charmed dancer stay manual. | table | Played |
| Boon of Terror | Feat | p.43 | The bearer of the boon is immune to the Frightened condition, held by the engine as an effect on the actor while the feat is there. Engineered (Ruling R43): proven by one recorded play of a hand-written scenario, not reviewed; for the owner's eye. Left to the table: The reaction when a frightened foe starts its turn nearby (no such moment in the engine; the save activity is used by hand) and the Intimidation proficiency and expertise stay manual. | table | Played |
| Boon of the Furious Storm | Feat | p.43 | The bearer always resists lightning and thunder damage, held by an engine effect the official item lacks. Engineered (Ruling R43): proven by one recorded play of a hand-written scenario, not reviewed; for the owner's eye. Left to the table: The bloodied-only immunity stays a manual toggle of the item's disabled effect; disadvantage on saves against the bearer's own storm spells is judged at the table. | table | Played |
| Cult of the Dragon Initiate | Feat | p.37 | The fright from a failed save ends at the close of the user's following turn. Partial: 2 expectations left to the table (immunity-after-save 1, no-key 1). | table, partial | Validated |
| Fairy Trickster | Feat | p.39 | A flustered target rolls its saves at a disadvantage until the user's following turn is over. Partial: 2 expectations left to the table (no-key 1, table-ruling 1). | table, partial | Validated |
| Genie Magic | Feat | p.39 | Using Wish Magic holds a free cast: the next level 1 spell goes off with no slot and no further action cost. Engineered (Ruling R43): proven by one recorded play of a hand-written scenario, not reviewed; for the owner's eye. Left to the table: Table checks the spell is on the Sorcerer list and takes an action (bonus-action ones are admitted), and casts it at level 2 from character level 11, level 3 from 17. | table | Played |
| Harper Teamwork | Feat | p.39 | The Withering Wordplay mark is spent by the marked creature's first saving throw, and ends at the start of the bearer's next turn at the latest. Engineered (Ruling R43): proven by one recorded play of a hand-written scenario, not reviewed; for the owner's eye. Left to the table: Using the activity when the bearer Helps an ally's attack is manual; Inspiring Willpower (ending Frightened or Paralyzed on an ally after the bearer's own successful save) is left to the table. | table | Played |
| Lordly Resolve | Feat | p.40 | Each Prone target of Standard Bearer is asked whether to spend its Reaction to get up, and the bolster ends on every target once the bearer is Incapacitated. Engineered (Ruling R43): proven by one recorded play of a hand-written scenario, not reviewed; for the owner's eye. Left to the table: Not checked: a target with Speed 0 or that cannot see the bearer. Possession, and Advantage on new saves for a target already Charmed or Frightened, stay with the table. | table | Played |
| Order's Resilience | Feat | p.40 | Allies standing next to the bearer roll Strength saves with Advantage while the bearer is not Incapacitated, and the bearer gets up from Prone for 5 feet of movement. Engineered (Ruling R43): proven by one recorded play of a hand-written scenario, not reviewed; for the owner's eye. Left to the table: The bearer's own Strength-save Advantage when an ally is adjacent stays manual (the item's activity); an adjacent ally that is Incapacitated still gets the aura copy. | table | Played |
| Purple Dragon Rook | Feat | p.38 | Using the Rallying Cry activity gives Heroic Inspiration to each player character it targets. Engineered (Ruling R43): proven by one recorded play of a hand-written scenario, not reviewed; for the owner's eye. Left to the table: Using it when Initiative is rolled, the Incapacitated check, sight, range and target count stay with the player; the skill proficiency is picked by hand. | table | Played |
| Spellfire Spark | Feat | p.38 | Before spell damage the engine applies lands on the bearer, it may roll the feat's d4 activity and take that much off, at no Reaction cost; not offered while Incapacitated. Engineered (Ruling R43): proven by one recorded play of a hand-written scenario, not reviewed; for the owner's eye. Left to the table: The once-per-turn limit is the player's to keep (offered on every spell hit). Magical effects that are not spells, damage the engine does not apply, and the Sacred Flame choices stay manual. | table | Played |
| Tyro of the Gauntlet | Feat | p.38 | While the Vigilant effect the feat places is on its bearer, the first attack roll against that bearer has Disadvantage, and the effect is then spent. Engineered (Ruling R43): proven by one recorded play of a hand-written scenario, not reviewed; for the owner's eye. Left to the table: Using the Vigilant activity when taking the Ready action is up to the player. Stand as One (stopping a push or pull on a nearby ally with a Reaction) is not automated. | table | Played |
| Zhentarim Tactics | Feat | p.41 | When an adjacent foe lands a melee attack on the bearer, a reaction window offers a weapon attack back at that foe. Engineered (Ruling R43): proven by one recorded play of a hand-written scenario, not reviewed; for the owner's eye. Left to the table: The daily skill Expertise picked after a Long Rest is set on the sheet by the player. The attack back is offered at the hit window, before that blow's damage lands. | table | Played |
| Mind Magic (Knowledge 3) | Feature | p.18 | Using the feature holds a free cast: the next cleric spell of level 5 or lower goes off with no slot and no further action cost. Engineered (Ruling R43): proven by one recorded play of a hand-written scenario, not reviewed; for the owner's eye. Left to the table: Table checks the spell is a Divination spell of the Knowledge domain list that the cleric has prepared; the engine frees any cleric spell up to level 5. | table | Played |
| Shared Resilience (Banneret 15) | Feature | p.20 | An ally in sight within 60 ft that fails a save is offered the bearer's reaction: Indomitable is spent and the save is rolled again plus Fighter level, kept. Engineered (Ruling R43): proven by one recorded play of a hand-written scenario, not reviewed; for the owner's eye. Left to the table: Nothing beyond the engine's own limits: unseen allies count as seen when the engine cannot tell sight, and only saves the engine requests are offered. | table | Played |
| Inspiring Commander (Banneret 18) | Feature | p.20 | Keeps immunity to Charmed and Frightened on the fighter while the feature is on the sheet. Engineered (Ruling R43): proven by one recorded play of a hand-written scenario, not reviewed; for the owner's eye. Left to the table: The larger 60-foot area of Group Recovery and Rallying Surge is not applied: those are other items and their area stays as their data says. | table | Played |
| Frigid Explorer (Winter Walker 3) | Feature | p.21 | The ranger resists cold; cold from its weapon attacks, ranger spells and this feature goes through cold resistance; a weapon hit adds 1d4 cold (1d6 from ranger 11), once a turn. Engineered (Ruling R43): proven by one recorded play of a hand-written scenario, not reviewed; for the owner's eye. Left to the table: The engine limits the extra cold die to one per turn for the ranger, not per target, so a second creature hit that turn gets none; cold from other ranger features stays manual. | table | Played |
| Bladesong (Bladesinger 3) | Feature | p.26 | The engine removes the active Bladesong effect when its wizard puts on body armor or gains an incapacitating condition. Engineered (Ruling R43): proven by one recorded play of a hand-written scenario, not reviewed; for the owner's eye. Left to the table: Manual: no-armor check to start, ending on a shield or on a two-handed weapon attack. Intelligence on weapon rolls comes from the module's own script, not from this rule. | table | Played |
| Alustriel's Mooncloak | Spell | p.142 | While concentration holds, the caster and allies within 20 ft carry cold, lightning and radiant resistance; using Liberation or Respite ends the spell. Not covered on ddb-importer: engineered against the official item only (Ruling R43). Engineered (Ruling R43): proven by one recorded play of a hand-written scenario, not reviewed; for the owner's eye. Left to the table: Cover inside the moonlight, its dim light, and Liberation's swap of a failed save for a success stay with the table; the item's uses already allow one option per cast. | table | Played |
| Doomtide | Spell | p.144 | Creatures entering the fog or ending a turn in it save again; the save penalty ends after the target's next turn. Not covered on ddb-importer: the area and replay are set on the official activity only. Partial: 3 expectations left to the table (no-key 2, out-of-combat 1). | table, partial | Validated |
| Elminster's Elusion | Spell | p.144 | The creature carrying the cast ward rolls its saves against spells and magic effects with Advantage. Not covered on ddb-importer: engineered against the official item only (Ruling R43). Engineered (Ruling R43): proven by one recorded play of a hand-written scenario, not reviewed; for the owner's eye. Left to the table: Zero damage on a successful save that would halve it is manual: the engine's magicEvasion also halves failed saves (evasion any), which this ward does not do. | table | Played |
| Songal's Elemental Suffusion | Spell | p.145 | Each of the caster's turns starts with a burst that makes chosen creatures nearby save or be knocked prone. Not covered on ddb-importer: the emanation names one activity id; the official item holds it. Partial: 3 expectations left to the table (no-key 1, use-time-choice 2). | table, partial | Validated |

Held for a person (Ruling R27): gated, not registered with DAS · Core until a person settles them.

| Held rule | Kind | Page | Status |
|---|---|---|---|
| Spellfire Adept | Feat | p.41 | Held: reviewer could not express it |
| Eventide's Splendor (Moon 14) | Feature | p.17 | Held: review disagrees |
| Moon's Inspiration (Moon 3) | Feature | p.17 | Held: review disagrees |
| Frozen Haunt (Winter Walker 15) | Feature | p.22 | Held: review disagrees |
| Strike Fear (Scion of the Three 9) | Feature | p.23 | Held: review disagrees |
| Cacophonic Shield | Spell | p.143 | Held: review disagrees |
| Dirge | Spell | p.144 | Held: review disagrees |
| Elminster's Effulgent Spheres | Spell | p.144 | Held: review disagrees |
| Spellfire Storm | Spell | p.146 | Held: review disagrees |
| Syluné's Viper | Spell | p.147 | Held: review disagrees |
| Wardaway | Spell | p.147 | Held: review disagrees |

### XMM · Monster Manual (2025)

Published as an official Foundry VTT module (`dnd-monster-manual`).

| Rule | Kind | Page | What the module adds | Handled in | Status |
|---|---|---|---|---|---|
| Mucus Cloud (Aboleth) | Monster feature | p.12 | Creatures next to the aboleth save against the curse when its turn ends. Not covered on ddb-importer: DDB Importer monster features: world ids and generic identifiers. Partial: 4 expectations left to the table (healing-block 1, out-of-combat 2, trigger-filter 1). | table, partial | Validated |
| Fear of Fire (Abominable Yeti) | Monster feature | p.340 | Fire damage taken puts the trait's effect on the yeti, filled with Disadvantage on its attacks and checks, ending when its next turn ends. Not covered on ddb-importer: DDB Importer monster features: world ids and generic identifiers. Engineered (Ruling R43): proven by one recorded play of a hand-written scenario, not reviewed; for the owner's eye. Left to the table: Nothing else: the item's manual utility activity is left as it is and is not needed in play. | table | Played |
| Blazing Light (Adult Brass Dragon) | Monster feature | p.55 | After the legendary use, the next spell up to level 3 the dragon casts that turn needs no slot and no action, so the out-of-turn cast raises no budget issue. Not covered on ddb-importer: DDB Importer monster features: world ids and generic identifiers. Engineered (Ruling R43): proven by one recorded play of a hand-written scenario, not reviewed; for the owner's eye. Left to the table: The GM still casts the ray from the Spellcasting feature by hand right after; the engine does not restrict the held cast to that one spell. | table | Played |
| Giggling Magic (Adult Copper Dragon) | Monster feature | p.79 | A failed save now places the item's d6 penalty effect on the target, lasting until the end of the target's next turn. Not covered on ddb-importer: DDB Importer monster features: world ids and generic identifiers. Engineered (Ruling R43): proven by one recorded play of a hand-written scenario, not reviewed; for the owner's eye. Left to the table: Nothing else: damage, save and the once-per-turn lock are already played by the item's data and the engine's legendary gate. | table | Played |
| Banish (Adult Gold Dragon) | Monster feature | p.145 | A creature that fails the save is taken off the battlefield until the dragon's next turn starts, then comes back. Not covered on ddb-importer: DDB Importer monster features: world ids and generic identifiers. Engineered (Ruling R43): proven by one recorded play of a hand-written scenario, not reviewed; for the owner's eye. Left to the table: It comes back to the space it left, or the nearest free one: the GM moves it if the dragon picks another space. The once-a-round limit of the action stays with the GM. | table | Played |
| Whirlwind (Air Elemental) | Monster feature | p.13 | A failed save also shoves the target 20 feet away from the elemental; a success halves the damage. Partial: 1 expectation left to the table (target-size 1). | table, partial | Played |
| Cloud of Insects (Ancient Black Dragon) | Monster feature | p.40 | The effect of the failed save gives its Disadvantage on rolls to keep Concentration, and lasts through the target's next turn. Not covered on ddb-importer: DDB Importer monster features: world ids and generic identifiers. Engineered (Ruling R43): proven by one recorded play of a hand-written scenario, not reviewed; for the owner's eye. Left to the table: Nothing else of the action is changed: its once-a-round limit is the engine's. | table | Played |
| Giggling Magic (Ancient Copper Dragon) | Monster feature | p.80 | A failed Charisma save now places the Giggling effect, with a d8 penalty in place of the data's d6, kept until the bearer's following turn is over. Not covered on ddb-importer: DDB Importer monster features: world ids and generic identifiers. Engineered (Ruling R43): proven by one recorded play of a hand-written scenario, not reviewed; for the owner's eye. | table | Played |
| Banish (Ancient Gold Dragon) | Monster feature | p.146 | A creature that fails the save is taken off the battlefield until the dragon's next turn starts, then comes back. Not covered on ddb-importer: DDB Importer monster features: world ids and generic identifiers. Engineered (Ruling R43): proven by one recorded play of a hand-written scenario, not reviewed; for the owner's eye. Left to the table: It comes back to the space it left, or the nearest free one: the GM moves it if the dragon picks another space. The once-a-round limit of the action stays with the GM. | table | Played |
| Smother (Animated Rug of Smothering) | Monster feature | p.17 | The rug holds a single victim: smothering a new creature releases the earlier one, its blinding and restraint ending with the hold. Not covered on ddb-importer: DDB Importer monster features: world ids and generic identifiers. Engineered (Ruling R43): proven by one recorded play of a hand-written scenario, not reviewed; for the owner's eye. Left to the table: Damage or smother is not offered as a choice (a hit applies both); the action is not barred while smothering; the rug's halved damage shared with its victim is manual. | table | Played |
| Tongue Twister (Arch-hag) | Monster feature | p.21 | A creature under this curse fails every spell that needs a Verbal component; the curse lasts through its next turn. Not covered on ddb-importer: DDB Importer monster features: world ids and generic identifiers. Engineered (Ruling R43): proven by one recorded play of a hand-written scenario, not reviewed; for the owner's eye. Left to the table: Placing the curse after the countered caster fails its save is a manual use of the item; the reversed speech is roleplay. | table | Played |
| Lightning Blade (Balor) | Monster feature | p.26 | A landed blade leaves an engine mark on the target that bars its Reactions; the mark falls away when the balor's next turn begins. Not covered on ddb-importer: DDB Importer monster features: world ids and generic identifiers. Engineered (Ruling R43): proven by one recorded play of a hand-written scenario, not reviewed; for the owner's eye. | table | Played |
| Dissolving Pseudopod (Black Pudding) | Monster feature | p.42 | The armor penalty is placed only on a target that wears armor. Not covered on ddb-importer: DDB Importer monster features: world ids and generic identifiers. Engineered (Ruling R43): proven by one recorded play of a hand-written scenario, not reviewed; for the owner's eye. Left to the table: Magical armor is not told apart, and the armor's destruction and its repair stay with the GM; the penalty sits on the creature, not on the armor. | table | Played |
| Abduct (Bugbear Stalker) | Monster feature | p.62 | The creature moves a creature it is grappling, whatever its size, at no extra cost of movement. Not covered on ddb-importer: DDB Importer monster features: world ids and generic identifiers. Engineered (Ruling R43): proven by one recorded play of a hand-written scenario, not reviewed; for the owner's eye. Left to the table: Nothing else of the grapple is changed: the grab, the escape and the sizes it may take are the engine's. | table | Played |
| Abduct (Bugbear Warrior) | Monster feature | p.62 | The creature moves a creature it is grappling, whatever its size, at no extra cost of movement. Not covered on ddb-importer: DDB Importer monster features: world ids and generic identifiers. Engineered (Ruling R43): proven by one recorded play of a hand-written scenario, not reviewed; for the owner's eye. Left to the table: Nothing else of the grapple is changed: the grab, the escape and the sizes it may take are the engine's. | table | Played |
| Leap (Bulette Pup) | Monster feature | p.63 | Once on each of its turns the creature may jump up to 30 feet for 10 feet of movement, whatever its Strength. Not covered on ddb-importer: DDB Importer monster features: world ids and generic identifiers. Engineered (Ruling R43): proven by one recorded play of a hand-written scenario, not reviewed; for the owner's eye. Left to the table: The Bonus Action is not spent by the jump itself: the GM uses the feature's activity to spend it. | table | Played |
| Leap (Bulette) | Monster feature | p.63 | Once on each of its turns the creature may jump up to 30 feet for 10 feet of movement, whatever its Strength. Not covered on ddb-importer: DDB Importer monster features: world ids and generic identifiers. Engineered (Ruling R43): proven by one recorded play of a hand-written scenario, not reviewed; for the owner's eye. Left to the table: The Bonus Action is not spent by the jump itself: the GM uses the feature's activity to spend it. | table | Played |
| Leap (Bullywug Bog Sage) | Monster feature | p.64 | Once on each of its turns the creature may jump up to 30 feet for 10 feet of movement, whatever its Strength. Not covered on ddb-importer: DDB Importer monster features: world ids and generic identifiers. Engineered (Ruling R43): proven by one recorded play of a hand-written scenario, not reviewed; for the owner's eye. Left to the table: The Bonus Action is not spent by the jump itself: the GM uses the feature's activity to spend it. | table | Played |
| Leap (Bullywug Warrior) | Monster feature | p.64 | Once on each of its turns the creature may jump up to 30 feet for 10 feet of movement, whatever its Strength. Not covered on ddb-importer: DDB Importer monster features: world ids and generic identifiers. Engineered (Ruling R43): proven by one recorded play of a hand-written scenario, not reviewed; for the owner's eye. Left to the table: The Bonus Action is not spent by the jump itself: the GM uses the feature's activity to spend it. | table | Played |
| Unnerving Gaze (Chain Devil) | Monster feature | p.68 | The fear ends at the end of the turn it was imposed in. Not covered on ddb-importer: DDB Importer monster features: world ids and generic identifiers. Partial: 2 expectations left to the table (immunity-after-save 1, table-ruling 1). | table, partial | Played |
| Hasten (Clay Golem) | Monster feature | p.72 | After using it, the golem's movement provokes no opportunity attacks. Not covered on ddb-importer: DDB Importer monster features: world ids and generic identifiers. Partial: 1 expectation left to the table (no-key 1). | table, partial | Played |
| Attach (Cloaker) | Monster feature | p.73 | The attached creature can spend its action on a DC 14 Strength (Athletics) check to remove the cloaker's Blinded attachment. Not covered on ddb-importer: DDB Importer monster features: world ids and generic identifiers. Engineered (Ruling R43): proven by one recorded play of a hand-written scenario, not reviewed; for the owner's eye. Left to the table: Damage split between cloaker and host, the one-host limit, detaching for 5 ft of movement, and a nearby ally's detach attempt stay with the GM. | table | Played |
| Constrict (Couatl) | Monster feature | p.82 | A creature larger than Medium is left unaffected by the constriction: no save, no damage, no grapple. Not covered on ddb-importer: DDB Importer monster features: world ids and generic identifiers. Engineered (Ruling R43): proven by one recorded play of a hand-written scenario, not reviewed; for the owner's eye. Left to the table: Nothing else of the feature is changed: its save, damage and conditions are played from the item's own data. | table | Played |
| Portent (Cyclops Oracle) | Monster feature | p.88 | After a missed attack, failed save or check by the oracle or a creature it sees, offers its reaction die; the higher d20 stands. Engineered (Ruling R43): proven by one recorded play of a hand-written scenario, not reviewed; for the owner's eye. Left to the table: Recharge: the official activity spends no use, so mark the use spent by hand. Range 300 ft stands in for sight. Decline offers on foes' rolls. A success is never offered. | table | Played |
| Crush (Darkmantle) | Monster feature | p.90 | The covered creature can spend its action on a DC 13 Strength (Athletics) check to pull the darkmantle off, removing the Blinded and suffocating effect. Not covered on ddb-importer: DDB Importer monster features: world ids and generic identifiers. Engineered (Ruling R43): proven by one recorded play of a hand-written scenario, not reviewed; for the owner's eye. Left to the table: Covering only after an attack with Advantage, the darkmantle's Speed 0 and riding its host, its attacks limited to the host with Advantage, and detaching itself for 5 ft stay with the GM. | table | Played |
| Darkness Aura (Darkmantle) | Monster feature | p.90 | The aura's zone carries magical darkness of its own radius, which goes when the zone goes. Not covered on ddb-importer: DDB Importer monster features: world ids and generic identifiers. Carries over 1 engine key (magical). Engineered (Ruling R43): proven by one recorded play of a hand-written scenario, not reviewed; for the owner's eye. Left to the table: When the zone ends (the creature's concentration, ten minutes) follows the item's own duration. | table | Played |
| Chaos Blade (Death Slaad) | Monster feature | p.287 | Whichever rolled condition lands ends as the slaad's next turn starts. | table | Played |
| Dreadful Howl (Dire Worg) | Monster feature | p.335 | The fear ends when the worg's following turn begins; a save halves the damage. Partial: 1 expectation left to the table (no-key 1). | table, partial | Played |
| Terrifying Presence (Dracolich) | Monster feature | p.102 | The fear ends when the target's following turn ends; a save avoids the damage. Not covered on ddb-importer: DDB Importer monster features: world ids and generic identifiers. Partial: 1 expectation left to the table (no-key 1). | table, partial | Played |
| Trample (Elephant) | Monster feature | p.353 | A creature that is not Prone is left unaffected by the trample: no save, no damage. Engineered (Ruling R43): proven by one recorded play of a hand-written scenario, not reviewed; for the owner's eye. Left to the table: Nothing else of the feature is changed: its save, damage and conditions are played from the item's own data. | table | Played |
| Sacred Weapon (Empyrean) | Monster feature | p.113 | The stun ends when the user's next turn begins; the extra damage ignores resistance. Partial: 2 expectations left to the table (no-key 1, table-ruling 1). Carries over 1 engine key (usageLimits). | table, partial | Validated |
| Web Strand (Ettercap) | Monster feature | p.115 | A creature larger than Large is left unaffected by the web strand: no save, no restraint. Not covered on ddb-importer: DDB Importer monster features: world ids and generic identifiers. Engineered (Ruling R43): proven by one recorded play of a hand-written scenario, not reviewed; for the owner's eye. Left to the table: The web itself (its Armor Class, hit points and what destroys it) stays with the GM: the restraint is ended by hand. | table | Played |
| Morningstar (Ettin) | Monster feature | p.116 | The marker placed by a hit expires when the target's following turn ends. Not covered on ddb-importer: DDB Importer monster features: world ids and generic identifiers. Partial: 2 expectations left to the table (no-key 1, use-limit 1). | table, partial | Played |
| Euphoria Breath (Faerie Dragon Youth) | Monster feature | p.117 | The Incapacitated condition lasts until the end of the target's next turn. Engineered (Ruling R43): proven by one recorded play of a hand-written scenario, not reviewed; for the owner's eye. Left to the table: Nothing else of the feature is changed: its damage, save and area are played from the item's own data. | table | Played |
| Stench Spray (Flumph) | Monster feature | p.122 | The poison from a failed save lasts 1d4 hours. Not covered on ddb-importer: DDB Importer monster features: world ids and generic identifiers. Partial: 2 expectations left to the table (no-key 1, out-of-combat 1). | table, partial | Validated |
| War Cry (Frost Giant) | Monster feature | p.124 | The war cry's effect on its recipient ends when the giant's next turn begins. Not covered on ddb-importer: DDB Importer monster features: world ids and generic identifiers. Partial: 1 expectation left to the table (no-key 1). | table, partial | Validated |
| Avalanche Slam (Galeb Duhr) | Monster feature | p.127 | A hit with the charge variant of the slam knocks a Large or smaller target Prone. Not covered on ddb-importer: DDB Importer monster features: world ids and generic identifiers. Engineered (Ruling R43): proven by one recorded play of a hand-written scenario, not reviewed; for the owner's eye. Left to the table: If the GM picks the charge variant by hand against a Huge or bigger target, its extra 2d6 still lands; drop it at the table. | table | Played |
| Leap (Giant Ape) | Monster feature | p.354 | Once on each of its turns the creature may jump up to 30 feet for 10 feet of movement, whatever its Strength. Not covered on ddb-importer: DDB Importer monster features: world ids and generic identifiers. Engineered (Ruling R43): proven by one recorded play of a hand-written scenario, not reviewed; for the owner's eye. Left to the table: The Bonus Action is not spent by the jump itself: the GM uses the feature's activity to spend it. | table | Played |
| Bite (Giant Crocodile) | Monster feature | p.356 | A hit grapples and restrains a Large or smaller target, which can break free with a check. Not covered on ddb-importer: DDB Importer monster features: world ids and generic identifiers. Partial: 1 expectation left to the table (target-state 1). Carries over 1 engine key (drain). | table, partial | Validated |
| Tentacles (Giant Octopus) | Monster feature | p.358 | The octopus holds a single creature at a time: a fresh grapple by its tentacles releases whoever they held before. Not covered on ddb-importer: DDB Importer monster features: world ids and generic identifiers. Engineered (Ruling R43): proven by one recorded play of a hand-written scenario, not reviewed; for the owner's eye. Left to the table: Nothing beyond the hold limit; hit, damage, size gate, escape DC and the Restrained status come from the item and the engine's text reading. | table | Played |
| Bite (Gibbering Mouther) | Monster feature | p.133 | A hit knocks a Medium or smaller target prone. Not covered on ddb-importer: DDB Importer monster features: world ids and generic identifiers. Partial: 1 expectation left to the table (death-trigger 1). Carries over 1 engine key (drain). | table, partial | Validated |
| Aberrant Ground (Gibbering Mouther) | Monster feature | p.133 | The zone the feature lays around the creature is Difficult Terrain. Not covered on ddb-importer: DDB Importer monster features: world ids and generic identifiers. Engineered (Ruling R43): proven by one recorded play of a hand-written scenario, not reviewed; for the owner's eye. Left to the table: The GM lays the zone once with the feature's activity; whether the creature itself is slowed inside it is not checked. | table | Played |
| Hunger of Yeenoghu (Gnoll Demoniac) | Monster feature | p.141 | A creature entering the dark cube or starting its turn there saves again; the cube is difficult terrain. Partial: 2 expectations left to the table (no-key 2). Carries over 1 engine key (magical). | table, partial | Validated |
| Incite Rampage (Gnoll Pack Lord) | Monster feature | p.140 | Using the action on a targeted creature lets that creature's next weapon attack this turn be paid with its Reaction instead of its action. Engineered (Ruling R43): proven by one recorded play of a hand-written scenario, not reviewed; for the owner's eye. Left to the table: Only a creature with the Rampage bonus action may be chosen, the gnoll must see it, and the strike must be melee: the table checks these; the engine accepts any target and any weapon attack. | table | Played |
| Suffocate (Graveyard Revenant) | Monster feature | p.260 | The held creature can end the grip, and the choking with it, by winning a check as an action. Partial: 2 expectations left to the table (table-ruling 1, target-size 1). | table, partial | Validated |
| Chaos Claw (Gray Slaad) | Monster feature | p.286 | Whichever condition the hit leaves fades when the slaad begins its next turn. Partial: 1 expectation left to the table (no-key 1). | table, partial | Played |
| Chaos Staff (Green Slaad) | Monster feature | p.286 | Whichever condition the hit leaves fades when the slaad begins its next turn. Partial: 1 expectation left to the table (no-key 1). | table, partial | Played |
| Abduct (Grell) | Monster feature | p.157 | The creature moves a creature it is grappling, whatever its size, at no extra cost of movement. Engineered (Ruling R43): proven by one recorded play of a hand-written scenario, not reviewed; for the owner's eye. Left to the table: Nothing else of the grapple is changed: the grab, the escape and the sizes it may take are the engine's. | table | Played |
| Life-Draining Root (Gulthias Blight) | Monster feature | p.45 | A Gargantuan creature is out of reach of the roots: the use leaves it unaffected, with no save, damage, grapple or drain. Not covered on ddb-importer: DDB Importer monster features: world ids and generic identifiers. Engineered (Ruling R43): proven by one recorded play of a hand-written scenario, not reviewed; for the owner's eye. Left to the table: The escape DC comes from the engine's grapple default (the blight's Strength), not the printed figure; the cap of six roots and the sight requirement stay with the GM. | table | Played |
| Invitation (Haunting Revenant) | Monster feature | p.260 | A creature that fails the save is moved into the revenant's space, carried along whenever the revenant moves, and let out when the revenant dies. Not covered on ddb-importer: DDB Importer monster features: world ids and generic identifiers. Engineered (Ruling R43): proven by one recorded play of a hand-written scenario, not reviewed; for the owner's eye. Left to the table: Stopping the swallowed creature from walking out, its exit by planar travel and spells it casts from inside are table calls; when the revenant dies the engine also leaves it Prone. | table | Played |
| Object Slam (Haunting Revenant) | Monster feature | p.260 | The slam is rolled with Advantage against a target standing inside the revenant's own space. Not covered on ddb-importer: DDB Importer monster features: world ids and generic identifiers. Engineered (Ruling R43): proven by one recorded play of a hand-written scenario, not reviewed; for the owner's eye. Left to the table: The item's attack is melee only: its ranged use stays with the GM. | table | Played |
| Hook (Hook Horror) | Monster feature | p.173 | A hook hit shoves a Large or smaller creature one square away from the hook horror. Not covered on ddb-importer: DDB Importer monster features: world ids and generic identifiers. Engineered (Ruling R43): proven by one recorded play of a hand-written scenario, not reviewed; for the owner's eye. Left to the table: The book lets the hook horror drag the target one square closer instead; the engine always pushes, so the GM moves the token back when a pull is wanted. | table | Played |
| Nightmare (Incubus) | Monster feature | p.178 | A target at 20 hit points or fewer that fails the save sleeps and takes no damage; above that it takes the damage and does not sleep. Another creature can spend its action to wake the sleeper. Not covered on ddb-importer: DDB Importer monster features: world ids and generic identifiers. Engineered (Ruling R43): proven by one recorded play of a hand-written scenario, not reviewed; for the owner's eye. Left to the table: The waking on damage is the engine's own reading; the one-hour duration is the item's. | table | Played |
| Sleep Gaze (Jackalwere) | Monster feature | p.182 | Another creature can spend an action to wake the sleeper; the sleep lasts ten minutes. Partial: 3 expectations left to the table (immunity-after-save 1, no-key 2). | table, partial | Validated |
| Living Shadow (Juvenile Shadow Dragon) | Monster feature | p.275 | The trait's resistances turn on only while the juvenile dragon's token stands in dim light or darkness, and off in bright light. Carries over 4 engine keys (drawsOnEnd, effectEnds, gmAlert, onNatural1). Engineered (Ruling R43): proven by one recorded play of a hand-written scenario, not reviewed; for the owner's eye. Left to the table: A change of lighting while the token stays put is only seen at its next move or update. | table | Played |
| Fling (Kraken) | Monster feature | p.187 | The engine's legality window flags (forceable) a Fling aimed at a creature the kraken is not grappling, or one bigger than Large. Engineered (Ruling R43): proven by one recorded play of a hand-written scenario, not reviewed; for the owner's eye. Left to the table: Moving the thrown creature to its landing space, the save of creatures already there, and ending the grapple stay with the GM. | table | Played |
| Toxic Ink (Kraken) | Monster feature | p.187 | The blinding and poisoning end when the kraken's next turn ends. Partial: 3 expectations left to the table (no-key 2, table-ruling 1). | table, partial | Played |
| Claw (Lacedon Ghoul) | Monster feature | p.132 | The paralysis is placed only on a target that is neither an Undead nor an elf. Not covered on ddb-importer: DDB Importer monster features: world ids and generic identifiers. Engineered (Ruling R43): proven by one recorded play of a hand-written scenario, not reviewed; for the owner's eye. Left to the table: The save is still asked of an Undead or an elf, with no consequence; an elf known by its name alone is not recognised. | table | Played |
| Charge (Lizardfolk Sovereign) | Monster feature | p.197 | Used, the feature gives the creature its Speed again for the turn, as a Dash does. Not covered on ddb-importer: DDB Importer monster features: world ids and generic identifiers. Engineered (Ruling R43): proven by one recorded play of a hand-written scenario, not reviewed; for the owner's eye. Left to the table: That the move goes straight toward an enemy the creature can see, and its Swim Speed in water, are left to the GM. | table | Played |
| Ignited Illumination (Magmin) | Monster feature | p.200 | Used, the feature sets the creature ablaze: bright light for 10 feet and dim light for 10 more; used again, it puts the light out. Not covered on ddb-importer: DDB Importer monster features: world ids and generic identifiers. Engineered (Ruling R43): proven by one recorded play of a hand-written scenario, not reviewed; for the owner's eye. Left to the table: The engine treats the light as a carried one: nothing else of the creature is changed. | table | Played |
| Pseudopod (Mimic) | Monster feature | p.212 | Ability checks made to escape the mimic's grapple are rolled with Disadvantage. Not covered on ddb-importer: DDB Importer monster features: world ids and generic identifiers. Engineered (Ruling R43): proven by one recorded play of a hand-written scenario, not reviewed; for the owner's eye. Left to the table: The acid damage of the item's data is not changed: a damage number goes to a person. The size limit and the escape DC are the engine's. | table | Played |
| Sun Sickness (Myconid Adult) | Monster feature | p.223 | In sunlight the creature has Disadvantage on its attack rolls, ability checks and saving throws. Engineered (Ruling R43): proven by one recorded play of a hand-written scenario, not reviewed; for the owner's eye. Left to the table: Its death after more than an hour in sunlight stays with the GM. | table | Played |
| Sun Sickness (Myconid Sovereign) | Monster feature | p.223 | In sunlight the creature has Disadvantage on its attack rolls, ability checks and saving throws. Engineered (Ruling R43): proven by one recorded play of a hand-written scenario, not reviewed; for the owner's eye. Left to the table: Its death after more than an hour in sunlight stays with the GM. | table | Played |
| Sun Sickness (Myconid Sprout) | Monster feature | p.222 | In sunlight the creature has Disadvantage on its attack rolls, ability checks and saving throws. Engineered (Ruling R43): proven by one recorded play of a hand-written scenario, not reviewed; for the owner's eye. Left to the table: Its death after more than an hour in sunlight stays with the GM. | table | Played |
| Ink Cloud (Octopus) | Monster feature | p.365 | The octopus is offered its reaction as soon as an adjacent foe finishes a turn. Not covered on ddb-importer: DDB Importer monster features: world ids and generic identifiers. Engineered (Ruling R43): proven by one recorded play of a hand-written scenario, not reviewed; for the owner's eye. Left to the table: That it must be underwater, its swim after the cloud and how long the cloud lasts are left to the GM. | table | Played |
| Bite (Phase Spider) | Monster feature | p.239 | The poison is placed only on a target the bite reduces to 0 hit points, and that target is stable. Not covered on ddb-importer: DDB Importer monster features: world ids and generic identifiers. Carries over 1 engine key (drain). Engineered (Ruling R43): proven by one recorded play of a hand-written scenario, not reviewed; for the owner's eye. Left to the table: Nothing else of the bite is changed: its attack and its damage are played from the item's own data. | table | Played |
| Faerie Dust (Pixie Wonderbringer) | Monster feature | p.244 | Whichever of the two conditions lands on a hit now drops off as soon as the wonderbringer begins its following turn. Engineered (Ruling R43): proven by one recorded play of a hand-written scenario, not reviewed; for the owner's eye. Left to the table: Damage and the attack come from the item; the engine's text reading already asks which one condition to place. | table | Played |
| Faerie Dust (Pixie) | Monster feature | p.244 | Whichever of the two conditions lands on a hit now drops off as soon as the pixie begins its following turn. Engineered (Ruling R43): proven by one recorded play of a hand-written scenario, not reviewed; for the owner's eye. Left to the table: Damage and the attack come from the item; the engine's text reading already asks which one condition to place. | table | Played |
| Telekinetic Thrust (Poltergeist) | Monster feature | p.246 | A failed save also shoves the target 30 feet away from the user. Not covered on ddb-importer: DDB Importer monster features: world ids and generic identifiers. Carries over 1 engine key (magical). | table | Played |
| Pseudopod (Psychic Gray Ooze) | Monster feature | p.151 | The effect of the hit gives its Disadvantage on Intelligence saves, and lasts through the ooze's next turn. Engineered (Ruling R43): proven by one recorded play of a hand-written scenario, not reviewed; for the owner's eye. Left to the table: Nothing else of the attack is changed. | table | Played |
| Tentacle (Roper) | Monster feature | p.262 | The grappled target is also poisoned for as long as the grapple holds. Not covered on ddb-importer: DDB Importer monster features: world ids and generic identifiers. Partial: 3 expectations left to the table (no-key 2, use-limit 1). | table, partial | Played |
| Aim (Scout Captain) | Monster feature | p.270 | After aiming, the creature's next attack roll of the turn is rolled with Advantage, once; the aim is lost when its turn ends. Not covered on ddb-importer: DDB Importer monster features: world ids and generic identifiers. Engineered (Ruling R43): proven by one recorded play of a hand-written scenario, not reviewed; for the owner's eye. Left to the table: Nothing else of the feature is changed. | table | Played |
| Light Sensitivity (Shadow Demon) | Monster feature | p.273 | In bright light the creature has Disadvantage on its ability checks. Not covered on ddb-importer: DDB Importer monster features: world ids and generic identifiers. Engineered (Ruling R43): proven by one recorded play of a hand-written scenario, not reviewed; for the owner's eye. Left to the table: Its attack rolls in bright light are the engine's own reading of the trait. | table | Played |
| Living Shadow (Shadow Dragon) | Monster feature | p.275 | The trait's Resistance is in force only while the creature stands in dim light or darkness. Carries over 4 engine keys (drawsOnEnd, effectEnds, gmAlert, onNatural1). Engineered (Ruling R43): proven by one recorded play of a hand-written scenario, not reviewed; for the owner's eye. Left to the table: A light that changes while the token stands still is seen at the token's next move or update. | table | Played |
| Curse of the Riddle (Sphinx of Secrets) | Monster feature | p.292 | A cursed creature rolls ability checks and attack rolls with Disadvantage, and can spend an action on a check to end the curse. Engineered (Ruling R43): proven by one recorded play of a hand-written scenario, not reviewed; for the owner's eye. Left to the table: The save that may waste a Magic action, and the curse ending when another target is cursed, are left to the GM. | table | Played |
| Heart Sight (Sprite) | Monster feature | p.298 | Celestial, fiend and undead targets fail the save outright. Not covered on ddb-importer: DDB Importer monster features: world ids and generic identifiers. Partial: 1 expectation left to the table (out-of-combat 1). | table, partial | Validated |
| Swarm of Proboscises (Swarm of Stirges) | Monster feature | p.299 | The hit grapples only a Medium or smaller target that stands in the swarm's own space. Not covered on ddb-importer: DDB Importer monster features: world ids and generic identifiers. Engineered (Ruling R43): proven by one recorded play of a hand-written scenario, not reviewed; for the owner's eye. Left to the table: The damage while grappled and the escape are the engine's and the item's. | table | Played |
| Animate Trees (Treant) | Monster feature | p.308 | An animated tree acts right after the treant in combat, and stops being animate when the treant dies or after a day. Not covered on ddb-importer: DDB Importer monster features: world ids and generic identifiers. Carries over 1 engine key (magical). Engineered (Ruling R43): proven by one recorded play of a hand-written scenario, not reviewed; for the owner's eye. Left to the table: The 120-foot limit, the tree's lack of this action and its taking root are left to the GM. | table | Played |
| Hypnotic Gaze (Ultroloth) | Monster feature | p.311 | The stun lasts until the ultroloth begins its next turn; a successful save takes no damage. Partial: 1 expectation left to the table (immunity-after-save 1). | table, partial | Played |
| Bite (Vampire Spawn) | Monster feature | p.315 | A creature that is not Grappled, Incapacitated or Restrained is left unaffected by the bite: no save, no damage, no drain. Not covered on ddb-importer: DDB Importer monster features: world ids and generic identifiers. Engineered (Ruling R43): proven by one recorded play of a hand-written scenario, not reviewed; for the owner's eye. Left to the table: A willing creature with none of those conditions is left unaffected too: the GM applies the bite by hand in that case. The drain itself is the engine's. | table | Played |
| Spore Bomb (Violet Fungus Necrohulk) | Monster feature | p.126 | Half damage on a save; the poison lasts until the necrohulk begins its next turn. Not covered on ddb-importer: DDB Importer monster features: world ids and generic identifiers. Partial: 1 expectation left to the table (healing-block 1). | table, partial | Played |
| Greatsword (Warrior Commander) | Monster feature | p.321 | A creature the sword hits rolls its next attack with Disadvantage, once, until the warrior's next turn starts. Not covered on ddb-importer: DDB Importer monster features: world ids and generic identifiers. Engineered (Ruling R43): proven by one recorded play of a hand-written scenario, not reviewed; for the owner's eye. Left to the table: The effect lands on every hit: the GM deletes it when the warrior picks Maneuver; the ally's move is played by hand. | table | Played |
| Counterattack (Warrior Commander) | Monster feature | p.321 | The +4 to AC of this reaction holds for the triggering attack only, not for the rest of the round. Not covered on ddb-importer: DDB Importer monster features: world ids and generic identifiers. Engineered (Ruling R43): proven by one recorded play of a hand-written scenario, not reviewed; for the owner's eye. Left to the table: The Greatsword or Longbow attack on the attacker after a resulting miss is left to the GM. | table | Played |
| Bite (Worg) | Monster feature | p.335 | A bite that lands marks its victim; whoever next rolls to attack that creature gets Advantage and uses the mark up, and an unused mark is gone once the worg's turn comes back. Not covered on ddb-importer: DDB Importer monster features: world ids and generic identifiers. Carries over 1 engine key (drain). Engineered (Ruling R43): proven by one recorded play of a hand-written scenario, not reviewed; for the owner's eye. Left to the table: The mark has no localized label of its own in the engine, so its name may show as a raw key; out of combat it lasts six seconds of world time. | table | Played |
| Fear of Fire (Yeti) | Monster feature | p.339 | Taking fire damage puts the trait's effect on the yeti, filled with Disadvantage on its attacks and ability checks, and it lasts until its next turn is over. Not covered on ddb-importer: DDB Importer monster features: world ids and generic identifiers. Engineered (Ruling R43): proven by one recorded play of a hand-written scenario, not reviewed; for the owner's eye. | table | Played |
| Sleep Breath (Young Brass Dragon) | Monster feature | p.54 | The sleep of the second save lands only on a creature that misses the DC by 2 or more, and a neighbour can spend its action to wake a sleeper. Not covered on ddb-importer: DDB Importer monster features: world ids and generic identifiers. Engineered (Ruling R43): proven by one recorded play of a hand-written scenario, not reviewed; for the owner's eye. Left to the table: The repeated save at the end of the drowsy turn is not rolled by itself: the table uses the item's second save on those still under the first effect. | table | Played |

Held for a person (Ruling R27): gated, not registered with DAS · Core until a person settles them.

| Held rule | Kind | Page | Status |
|---|---|---|---|
| Dominate Mind (Aboleth) | Monster feature | p.12 | Held: its identifier would drop engine behaviour |
| Cloud of Insects (Adult Black Dragon) | Monster feature | p.39 | Held: the engine already does it |
| Sleep Breath (Adult Brass Dragon) | Monster feature | p.55 | Held: reviewer unsure |
| Scorching Sands (Adult Brass Dragon) | Monster feature | p.55 | Held: the engine already does it |
| Slowing Breath (Adult Copper Dragon) | Monster feature | p.79 | Held: the engine already does it |
| Noxious Miasma (Adult Green Dragon) | Monster feature | p.153 | Held: the engine already does it |
| Cold Gale (Adult Silver Dragon) | Monster feature | p.279 | Held: review disagrees |
| Freezing Burst (Adult White Dragon) | Monster feature | p.329 | Held: the engine already does it |
| Scorching Sands (Ancient Brass Dragon) | Monster feature | p.56 | Held: the engine already does it |
| Slowing Breath (Ancient Copper Dragon) | Monster feature | p.80 | Held: the engine already does it |
| Cold Gale (Ancient Silver Dragon) | Monster feature | p.280 | Held: the engine already does it |
| Feral Strike (Animal Lord) | Monster feature | p.15 | Held: the engine already does it |
| Lordly Presence (Animal Lord) | Monster feature | p.15 | Held: review disagrees |
| Crackling Wave (Arch-hag) | Monster feature | p.21 | Held: review disagrees |
| Death Throes (Balor) | Monster feature | p.26 | Held: review disagrees |
| Horrify (Banshee) | Monster feature | p.29 | Held: the engine already does it |
| Beard (Bearded Devil) | Monster feature | p.33 | Held: the engine already does it |
| Eye Rays (Beholder Zombie) | Monster feature | p.347 | Held: review disagrees |
| Eye Rays (Beholder) | Monster feature | p.36 | Held: changes the engine's reading: a person decides |
| Corrosive Form (Black Pudding) | Monster feature | p.42 | Held: the engine already does it |
| Mutating Claw (Blue Slaad) | Monster feature | p.285 | Held: review disagrees |
| Infernal Sting (Bone Devil) | Monster feature | p.52 | Held: the engine already does it |
| Sleep Breath (Brass Dragon Wyrmling) | Monster feature | p.54 | Held: review disagrees |
| Smelting Charge (Brazen Gorgon) | Monster feature | p.149 | Held: review disagrees |
| Flame Aura (Brazen Gorgon) | Monster feature | p.149 | Held: the engine already does it |
| Deadly Leap (Bulette) | Monster feature | p.63 | Held: the engine already does it |
| Trampling Charge (Centaur Trooper) | Monster feature | p.67 | Held: the engine already does it |
| Entangling Trail (Centaur Warden) | Monster feature | p.67 | Held: the engine already does it |
| Drone (Chasme) | Monster feature | p.69 | Held: changes the engine's reading: a person decides |
| Petrifying Bite (Cockatrice Regent) | Monster feature | p.75 | Held: review disagrees |
| Petrifying Bite (Cockatrice) | Monster feature | p.75 | Held: review disagrees |
| Stomp (Colossus) | Monster feature | p.76 | Held: the engine already does it |
| Slowing Breath (Copper Dragon Wyrmling) | Monster feature | p.78 | Held: the engine already does it |
| Dread Scythe (Death Cultist) | Monster feature | p.86 | Held: the engine already does it |
| Eye Rays (Death Tyrant) | Monster feature | p.95 | Held: review disagrees |
| Grave-Dust Flight (Demilich) | Monster feature | p.96 | Held: the engine already does it |
| Create Whirlwind (Djinni) | Monster feature | p.99 | Held: changes the engine's reading: a person decides |
| Unsettling Visage (Doppelganger) | Monster feature | p.100 | Held: changes the engine's reading: a person decides |
| Sunlight Sensitivity (Drider) | Monster feature | p.105 | Held: the engine already does it |
| Rumbling Movement (Elemental Cataclysm) | Monster feature | p.111 | Held: the engine already does it |
| Bolster (Empyrean) | Monster feature | p.113 | Held: review disagrees |
| Fire Aura (Fire Elemental) | Monster feature | p.118 | Held: changes the engine's reading: a person decides |
| Hammer Throw (Fire Giant) | Monster feature | p.119 | Held: the engine already does it |
| Claw (Ghast Gravecaller) | Monster feature | p.130 | Held: the engine already does it |
| Stench (Ghast Gravecaller) | Monster feature | p.130 | Held: the engine already does it |
| Claw (Ghast) | Monster feature | p.130 | Held: review disagrees |
| Stench (Ghast) | Monster feature | p.130 | Held: the engine already does it |
| Horrific Visage (Ghost) | Monster feature | p.131 | Held: the engine already does it |
| Claw (Ghoul) | Monster feature | p.132 | Held: review disagrees |
| Ink Cloud (Giant Octopus) | Monster feature | p.358 | Held: the engine already does it |
| Tentacle (Giant Squid) | Monster feature | p.360 | Held: its identifier would drop engine behaviour |
| Draconic Strike (Githyanki Dracomancer) | Monster feature | p.135 | Held: review disagrees |
| Psychic Warp (Githzerai Psion) | Monster feature | p.137 | Held: review disagrees |
| Redirect Attack (Goblin Boss) | Monster feature | p.143 | Held: review disagrees |
| Haunting Glare (Graveyard Revenant) | Monster feature | p.260 | Held: changes the engine's reading: a person decides |
| Paralyzing Tentacles (Grell) | Monster feature | p.157 | Held: changes the engine's reading: a person decides |
| Luring Song (Harpy) | Monster feature | p.164 | Held: changes the engine's reading: a person decides |
| Stench (Hezrou) | Monster feature | p.167 | Held: the engine already does it |
| Reactive Heads (Hydra) | Monster feature | p.175 | Held: the engine already does it |
| Ice Spear (Ice Devil) | Monster feature | p.176 | Held: the engine already does it |
| Sunlight Sensitivity (Juvenile Shadow Dragon) | Monster feature | p.275 | Held: the engine already does it |
| Sunlight Sensitivity (Kobold Warrior) | Monster feature | p.185 | Held: the engine already does it |
| Sunlight Sensitivity (Kuo-toa Archpriest) | Monster feature | p.191 | Held: the engine already does it |
| Bone Whip (Kuo-toa Monitor) | Monster feature | p.190 | Held: the engine already does it |
| Sunlight Sensitivity (Kuo-toa Monitor) | Monster feature | p.190 | Held: the engine already does it |
| Sunlight Sensitivity (Kuo-toa Whip) | Monster feature | p.190 | Held: the engine already does it |
| Sticky Net (Kuo-toa) | Monster feature | p.189 | Held: the engine already does it |
| Sunlight Sensitivity (Kuo-toa) | Monster feature | p.189 | Held: the engine already does it |
| Icy Bite (Lacedon Ghoul) | Monster feature | p.132 | Held: the engine already does it |
| Watery Rush (Lacedon Ghoul) | Monster feature | p.132 | Held: the engine already does it |
| Paralyzing Touch (Lich) | Monster feature | p.196 | Held: the engine already does it |
| Sickening Vapors (Manes Vaporspawn) | Monster feature | p.201 | Held: the engine already does it |
| Reactive (Marilith) | Monster feature | p.204 | Held: the engine already does it |
| Paralysis Gas (Modron Pentadrone) | Monster feature | p.218 | Held: changes the engine's reading: a person decides |
| Tentacle Slam (Otyugh) | Monster feature | p.233 | Held: review disagrees |
| Majestic Song (Performer Legend) | Monster feature | p.237 | Held: review disagrees |
| Defensive Stance (Pirate Admiral) | Monster feature | p.242 | Held: review disagrees |
| Bite (Pit Fiend) | Monster feature | p.243 | Held: review disagrees |
| Fear Aura (Pit Fiend) | Monster feature | p.243 | Held: the engine already does it |
| Scare (Quasit) | Monster feature | p.252 | Held: changes the engine's reading: a person decides |
| Vengeful Glare (Revenant) | Monster feature | p.259 | Held: changes the engine's reading: a person decides |
| Swoop (Roc) | Monster feature | p.261 | Held: the engine already does it |
| Blazing Movement (Salamander Inferno Master) | Monster feature | p.267 | Held: the engine already does it |
| Fey Melody (Satyr Revelmaster) | Monster feature | p.268 | Held: review disagrees |
| Vile Appearance (Sea Hag) | Monster feature | p.271 | Held: changes the engine's reading: a person decides |
| Sunlight Sensitivity (Shadow Dragon) | Monster feature | p.275 | Held: the engine already does it |
| Protection (Shield Guardian) | Monster feature | p.277 | Held: review disagrees |
| Cinder Breath (Smoke Mephit) | Monster feature | p.208 | Held: the engine already does it |
| Eye Rays (Spectator) | Monster feature | p.289 | Held: review disagrees |
| Spell Reflection (Spectator) | Monster feature | p.289 | Held: the engine already does it |
| Sunlight Sensitivity (Specter) | Monster feature | p.290 | Held: the engine already does it |
| Mind-Rending Roar (Sphinx of Lore) | Monster feature | p.293 | Held: the engine already does it |
| Swarm (Swarm of Bats) | Monster feature | p.370 | Held: the engine already does it |
| Swarm (Swarm of Crawling Claws) | Monster feature | p.83 | Held: the engine already does it |
| Fetid Aura (Swarm of Dretches) | Monster feature | p.104 | Held: changes the engine's reading: a person decides |
| Swarm (Swarm of Dretches) | Monster feature | p.104 | Held: the engine already does it |
| Swarm (Swarm of Insects) | Monster feature | p.370 | Held: the engine already does it |
| Swarm (Swarm of Larvae) | Monster feature | p.193 | Held: the engine already does it |
| Swarm (Swarm of Lemures) | Monster feature | p.194 | Held: the engine already does it |
| Swarm (Swarm of Piranhas) | Monster feature | p.370 | Held: the engine already does it |
| Swarm (Swarm of Rats) | Monster feature | p.370 | Held: the engine already does it |
| Cacophony (Swarm of Ravens) | Monster feature | p.371 | Held: the engine already does it |
| Swarm (Swarm of Ravens) | Monster feature | p.371 | Held: the engine already does it |
| Swarm (Swarm of Stirges) | Monster feature | p.299 | Held: the engine already does it |
| Swarm (Swarm of Venomous Snakes) | Monster feature | p.371 | Held: the engine already does it |
| Grasping Root (Tree Blight) | Monster feature | p.44 | Held: its identifier would drop engine behaviour |
| Stench (Troglodyte) | Monster feature | p.309 | Held: changes the engine's reading: a person decides |
| Sunlight Sensitivity (Troglodyte) | Monster feature | p.309 | Held: the engine already does it |
| Charging Horn (Unicorn) | Monster feature | p.313 | Held: the engine already does it |
| Sanguine Drain (Vampire Umbral Lord) | Monster feature | p.318 | Held: review disagrees |
| Spores (Vrock) | Monster feature | p.319 | Held: changes the engine's reading: a person decides |
| Stunning Screech (Vrock) | Monster feature | p.319 | Held: the engine already does it |
| Tactical Charge (Warrior Commander) | Monster feature | p.321 | Held: the engine already does it |
| Prowl (Tiger or Hybrid Form Only) (Weretiger) | Monster feature | p.326 | Held: the engine already does it |
| Sunlight Sensitivity (Wight) | Monster feature | p.332 | Held: the engine already does it |
| Sunlight Sensitivity (Winged Kobold) | Monster feature | p.185 | Held: the engine already does it |
| Sunlight Sensitivity (Wraith) | Monster feature | p.336 | Held: the engine already does it |
| Toxic Escape (Yochlol) | Monster feature | p.341 | Held: the engine already does it |
| Slowing Breath (Young Copper Dragon) | Monster feature | p.78 | Held: the engine already does it |

### AU · Arcana Unleashed (2026)

Published as an official Foundry VTT module (`dnd-arcana-unleashed`).

Held for a person (Ruling R27): gated, not registered with DAS · Core until a person settles them.

| Held rule | Kind | Page | Status |
|---|---|---|---|
| Overwhelming Radiance (Baelnorn) | Monster feature | p.141 | Held: the engine already does it |

### RHW · Ravenloft: The Horrors Within (2026)

Published as an official Foundry VTT module (`dnd-ravenloft-horrors-within`).

| Rule | Kind | Page | What the module adds | Handled in | Status |
|---|---|---|---|---|---|
| Paralyzing Touch (Azalin Rex) | Monster feature | p.62 | The paralysis from a hit lasts until the start of the user's next turn. Not covered on ddb-importer: DDB Importer monster features: world ids and generic identifiers. | table | Played |
| Impossible Geometry (Cthulhu) | Monster feature | p.106 | A creature that starts its turn within the aura takes the item's damage. Partial: 1 expectation left to the table (no-key 1). | table, partial | Validated |
| Crushing Insult (Harkon Lukas) | Monster feature | p.124 | The insult spares his allies: only creatures he picks must save. Partial: 4 expectations left to the table (form-change 1, no-key 1, target-state 1, use-limit 1). | table, partial | Validated |
| Apocalyptic Visions (Madam Eva) | Monster feature | p.253 | The fear placed by a failed save lasts until the start of the user's next turn. | table | Validated |
| Radiant Flame (Madam Eva) | Monster feature | p.253 | The blindness from a hit lasts until the start of the user's next turn. | table | Played |
| Words of Silence (Ramya Vasavadan) | Monster feature | p.116 | The curse placed on a failed save lasts until the end of the target's next turn. Partial: 1 expectation left to the table (no-key 1). | table, partial | Played |

Held for a person (Ruling R27): gated, not registered with DAS · Core until a person settles them.

| Held rule | Kind | Page | Status |
|---|---|---|---|
| Flyby | Monster feature | p.243 | Held: the engine already does it |
| Forbidden Knowledge (Azalin Rex) | Monster feature | p.62 | Held: the engine already does it |
| Regeneration (Harkon Lukas) | Monster feature | p.124 | Held: not reviewed yet |
| Death Curse (Mist Wanderer) | Monster feature | p.256 | Held: the engine already does it |
| Swarm (Swarm of Infesting Insects) | Monster feature | p.271 | Held: the engine already does it |
| Swarm (Swarm of Zombie Limbs) | Monster feature | p.282 | Held: the engine already does it |

### WOW · Dungeons & Dragons: World of Warcraft (2026)

Published as an official Foundry VTT module (`dnd-world-warcraft`).

| Rule | Kind | Page | What the module adds | Handled in | Status |
|---|---|---|---|---|---|
| Swarm Aura | Monster feature | p.171 | At the end of each of his turns every creature in the insect aura takes the damage. Partial: 1 expectation left to the table (no-key 1). | table, partial | Validated |
| Spirit Gale (Bloodmage Thalnos) | Monster feature | p.202 | A failed save leaves the target restrained. Partial: 1 expectation left to the table (no-key 1). | table, partial | Validated |
| Intercept (Gelihast) | Monster feature | p.176 | The move made with this legendary action draws no opportunity attacks. Partial: 2 expectations left to the table (follow-up-action 1, use-limit 1). | table, partial | Validated |
| Nature’s Fury (Old Ironbark) | Monster feature | p.189 | The blinding and deafening from a failed save end as the user's next turn begins. | table | Validated |
| Bite (Pandarian Dragon Turtle) | Monster feature | p.104 | A hit leaves a Large or smaller target grappled. Carries over 1 engine key (drain). | table | Validated |
| Fel Rush (Prince Tortheldrin) | Monster feature | p.193 | His movement from this action provokes no opportunity attacks. Partial: 1 expectation left to the table (no-key 1). | table, partial | Validated |
| Pestilent Pustules (Pustulant Monstrosity) | Monster feature | p.213 | A creature landing a melee hit on it takes the poison damage of this feature. | table | Validated |
| Consecrated Aura (Scarlet Commander Mograine) | Monster feature | p.205 | At the end of each of its turns, every creature close by takes the aura's radiant damage. Partial: 1 expectation left to the table (no-key 1). | table, partial | Validated |
| Dream Flight | Spell | p.31 | While the spell's flight effect is on the caster, its movement draws no opportunity attacks. Partial: 2 expectations left to the table (table-ruling 1, use-limit 1). | table, partial | Validated |
| Hand of Gul'dan | Spell | p.65 | Entering the sphere or ending a turn there forces the spirit save, once a turn. | table | Validated |
| Rain of Fire | Spell | p.65 | A creature entering the burning area or ending its turn in it saves again, once per turn. Partial: 2 expectations left to the table (no-key 2). | table, partial | Validated |

Held for a person (Ruling R27): gated, not registered with DAS · Core until a person settles them.

| Held rule | Kind | Page | Status |
|---|---|---|---|
| Arathi Heritage | Feat | p.null | Held: reviewer could not express it |
| Intoxicated Frenzy (Warrior of Mystic Brews 17) | Feature | p.null | Held: the source gives no page: a person supplies it |
| Ashbringer | Item | p.null | Held: review disagrees |
| Crown of the Ogre King | Item | p.null | Held: the source gives no page: a person supplies it |
| Twin Blades of Azzinoth | Item | p.113 | Held: review disagrees |
| Reeking Corpse (Abomination) | Monster feature | p.216 | Held: review disagrees |
| Shadowstep (Edwin VanCleef) | Monster feature | p.183 | Held: review disagrees |
| Fiendish Devotion (Felguard) | Monster feature | p.227 | Held: reviewer could not express it |
| Shell Spin (Ghamoo-Ra) | Monster feature | p.175 | Held: review disagrees |
| Spirit Guardians (High Inquisitor Sally Whitemane) | Monster feature | p.205 | Held: review disagrees |
| Ice Prison (Jaina Proudmoore) | Monster feature | p.234 | Held: review disagrees |
| Fire Aura (Ragnaros) | Monster feature | p.249 | Held: changes the engine's reading: a person decides |
| Reactive (Shivarra) | Monster feature | p.253 | Held: the engine already does it |
| Mortal Strike | Option | p.null | Held: review disagrees |
| Earthen Resilience (Earthen) | Species trait | p.null | Held: review disagrees |
| Will of the Forsaken (Forsaken) | Species trait | p.null | Held: reviewer could not express it |
| Mechanical Nature (Mechagnome) | Species trait | p.null | Held: review disagrees |
| Breath of Eons | Spell | p.null | Held: the source gives no page: a person supplies it |
| Death and Decay | Spell | p.14 | Held: review disagrees |
| Ebon Might | Spell | p.32 | Held: review disagrees |
| Fel Rush | Spell | p.20 | Held: review disagrees |
| Feral Prowl | Spell | p.26 | Held: review disagrees |
| Fiery Brand | Spell | p.null | Held: review disagrees |
| Infernal Strike | Spell | p.20 | Held: review disagrees |
| Moonfire | Spell | p.26 | Held: review disagrees |
| Psychic Horror | Spell | p.55 | Held: review disagrees |
| Rune Strike | Spell | p.15 | Held: review disagrees |
| Scourge Strike | Spell | p.15 | Held: review disagrees |
| Serpent Sting | Spell | p.37 | Held: review disagrees |
| Shadow Word: Pain | Spell | p.55 | Held: review disagrees |
| Tranquility | Spell | p.27 | Held: reviewer unsure |

### PHB · Player's Handbook (2014)

Not published on Foundry.

| Rule | Kind | Page | What the module adds | Handled in | Status |
|---|---|---|---|---|---|
| Otto's Irresistible Dance (2014) | Spell | p.264 | Disadvantage on the dancer's attacks, Advantage on attacks against it, and an action to repeat the Wisdom save. The 2024 spell is covered by DAS · Core. | table | Played |

### XGE · Xanathar's Guide to Everything (2017)

Not published on Foundry.

| Rule | Kind | Page | What the module adds | Handled in | Status |
|---|---|---|---|---|---|
| Shadow Blade | Spell | p.164 | The blade is in the caster's hand as soon as the spell is cast (created on the spot, or adopted when the item's own data conjures it), sized by the slot (2d8 / 3d8 / 4d8 / 5d8), and leaves with the concentration. Advantage against a target in dim light or darkness. A thrown blade dissipates at the end of the turn; casting the spell again while concentrating brings it back without a slot. Not checked on plutonium (the rule predates it). | code + table | Played |
| Frostbite | Spell | p.156 | Disadvantage on the target's next weapon attack before the end of its next turn, then the effect is spent. Not checked on plutonium (the rule predates it). | table | Played |
| Zephyr Strike | Spell | p.171 | The caster's movement provokes no opportunity attacks while the spell lasts. Not checked on plutonium (the rule predates it). | table | Validated |
| Psychic Scream | Spell | p.163 | A stunned target repeats the save at the end of each of its turns. Not checked on plutonium (the rule predates it). | table | Played |
| Holy Weapon | Spell | p.157 | A creature blinded by the burst repeats the save at the end of each of its turns. Not checked on plutonium (the rule predates it). | table | Validated |
| Earth Tremor | Spell | p.155 | No damage on a successful save (the imported data gives half). Not checked on plutonium (the rule predates it). | table | Played |
| Pyrotechnics | Spell | p.163 | Blinded by the fireworks ends at the end of the caster's next turn. Not checked on plutonium (the rule predates it). | table | Validated |
| Snare | Spell | p.165 | A restrained creature repeats the save at the end of each of its turns. Not checked on plutonium (the rule predates it). | table | Validated |
| Watery Sphere | Spell | p.170 | A restrained creature repeats the save at the end of each of its turns. Not checked on plutonium (the rule predates it). | table | Validated |
| Power Word Pain | Spell | p.163 | The target repeats the Constitution save at the end of each of its turns. Not checked on plutonium (the rule predates it). | table | Validated |
| Wall of Light | Spell | p.170 | A blinded creature repeats the save at the end of each of its turns. Not checked on plutonium (the rule predates it). | table | Validated |
| Ghostly Gaze (Eldritch Invocation) | Sense | p.56 | A sight that walls do not stop within 30 ft, carried by the effect the invocation places on its user; off while the user is Blinded. | table | Played |
| Shadow Lore (Whispers 14) | Feature | p.16 | A failed save leaves the target charmed by the bard. Not covered on plutonium: its only activity is a utility one with no save, so no failed save to hang the charm on. Partial: 3 expectations left to the table (no-key 2, out-of-combat 1). | table, partial | Validated |
| Hidden Paths (Dreams 10) | Feature | p.22 | Teleports the druid up to 60 feet to a space it can see. Not covered on ddb-importer: matched after the rule was written: the rule was not read against this origin. Partial: 2 expectations left to the table (no-key 1, use-limit 1). | table, partial | Validated |
| Drunken Technique (Drunken Master 3) | Feature | p.33 | While the technique's effect is on the monk this turn, its movement provokes no opportunity attacks. Not covered on plutonium: the Plutonium item has no activity and no effect to carry the disengage. Partial: 1 expectation left to the table (table-ruling 1). | table, partial | Validated |
| Scornful Rebuke (Conquest 15) | Feature | p.37 | Any creature that hits the paladin with an attack takes the feature's psychic damage. Not covered on plutonium: the Plutonium item has no activity that deals the damage. Partial: 1 expectation left to the table (no-key 1). | table, partial | Validated |
| Tempestuous Magic (Storm 1) | Feature | p.51 | The brief flight after using it draws no opportunity attacks. Partial: 2 expectations left to the table (no-key 1, table-ruling 1). | table, partial | Validated |
| Arcane Deflection (War 2) | Feature | p.59 | When hit, the wizard may react to raise its AC by 2 against that attack. Not covered on ddb-importer: matched after the rule was written: the rule was not read against this origin. Partial: 2 expectations left to the table (no-key 2). | table, partial | Validated |
| Relentless Hex | Option | p.57 | The bonus action teleports the warlock up to 30 feet to a free space it can see. Partial: 2 expectations left to the table (table-ruling 1, target-state 1). | table, partial | Validated |
| Abi-Dalzim's Horrid Wilting | Spell | p.150 | Leaves construct and undead creatures in the cube untouched (no save, no damage); creatures of the plant type roll the save at Disadvantage. Not covered on plutonium: engineered against the DDB Importer item only (Ruling R52). Engineered (Ruling R43): proven by one recorded play of a hand-written scenario, not reviewed; for the owner's eye. Left to the table: Water elementals also roll at Disadvantage (the engine cannot tell them from other elementals by type), and the withering of ordinary vegetation in the cube, are left to the GM. | table | Played |
| Bones of the Earth | Spell | p.150 | A creature that succeeds on the Dexterity save against a pillar is not lifted and takes no damage at all, where the imported item would still halve the crushing damage. Not covered on plutonium: engineered against the DDB Importer item only (Ruling R52). Engineered (Ruling R43): proven by one recorded play of a hand-written scenario, not reviewed; for the owner's eye. Left to the table: Ceiling checks: a failed save always crushes and restrains; uncrushed lifting, pillar AC and hit points, rubble terrain, the escape check and choosing to fail are for the GM. | table | Played |
| Chaos Bolt | Spell | p.151 | On a hit with equal d8 faces, a free extra bolt can be aimed at a new creature within 30 ft of the struck one, with fresh attack and damage, never at one already struck this cast. Not covered on plutonium: engineered against the DDB Importer item only (Ruling R52). Engineered (Ruling R43): proven by one recorded play of a hand-written scenario, not reviewed; for the owner's eye. Left to the table: The damage type picked from one d8 face is applied by hand at the table; the follow-up bolt is aimed by the caster's click. | table | Played |
| Create Bonfire | Spell | p.152 | The cast lays a one-square fire zone; a creature stepping in or finishing its turn inside rolls the item's Ongoing Save activity. Not covered on plutonium: engineered against the DDB Importer item only (Ruling R52). Engineered (Ruling R43): proven by one recorded play of a hand-written scenario, not reviewed; for the owner's eye. Left to the table: Setting loose flammable objects alight is left to the GM. The engine replays the zone at most once per creature per turn, so a second save after entering and then ending the turn there is manual. | table | Played |
| Dawn | Spell | p.153 | The cast lays a 30 ft circle whose occupants save at once; ending a turn inside replays the ongoing save; the zone shines bright light. Not covered on plutonium: engineered against the DDB Importer item only (Ruling R52). Engineered (Ruling R43): proven by one recorded play of a hand-written scenario, not reviewed; for the owner's eye. Left to the table: Moving the zone with a bonus action (60 ft, caster within 60 ft), the 40 ft height limit, and what sunlight does to creatures sensitive to it stay with the GM. | table | Played |
| Druid Grove | Spell | p.154 | Casting lays a 30 ft fog zone where the caster points: sight through it is cut and moving inside costs triple. Not covered on plutonium: engineered against the DDB Importer item only (Ruling R52). Engineered (Ruling R43): proven by one recorded play of a hand-written scenario, not reviewed; for the owner's eye. Left to the table: Friends and password holders being unaffected, picking only some fog squares, the vines, the four tree guardians, the extra wind or spike option, a larger area and dispel per part stay with the GM. | table | Played |
| Dust Devil | Spell | p.154 | The 15-foot square laid by the cast lasts; a creature finishing its turn in it rolls the item's Ongoing Save activity (Strength, bludgeoning, half on success). Not covered on plutonium: engineered against the DDB Importer item only (Ruling R52). Engineered (Ruling R43): proven by one recorded play of a hand-written scenario, not reviewed; for the owner's eye. Left to the table: The 10 ft push away from the whirlwind on a failed save, moving it 30 ft as a bonus action, and the debris cloud that blocks sight are left to the GM; centre the square on the whirlwind's cell. | table | Played |
| Elemental Bane | Spell | p.155 | The cast rolls no damage (the imported save carries five 2d6 parts it should not deal), and the GM is told what to track. Not covered on plutonium: engineered against the DDB Importer item only (Ruling R52). Engineered (Ruling R43): proven by one recorded play of a hand-written scenario, not reviewed; for the owner's eye. Left to the table: The chosen type, the once-a-turn extra 2d6 of it on any damage of that type, and the lost resistance are applied by hand; the item has no effect to carry them. | table | Played |
| Enemies Abound | Spell | p.155 | A creature whose sheet lists immunity to the Frightened condition is spared by the spell: no saving throw is rolled for it. Not covered on plutonium: engineered against the DDB Importer item only (Ruling R52). Engineered (Ruling R43): proven by one recorded play of a hand-written scenario, not reviewed; for the owner's eye. Left to the table: The item carries no effect, so the confused state, its resave whenever the creature is hurt, the random choice of targets and the compelled opportunity attacks are all run by the GM. | table | Played |
| Flame Arrows | Spell | p.156 | Casting marks a chosen ammo stack for one hour with twelve charges; each arrow or bolt hit then adds the item's fire die and spends a charge, and the cast itself rolls no damage. Not covered on plutonium: engineered against the DDB Importer item only (Ruling R52). Engineered (Ruling R43): proven by one recorded play of a hand-written scenario, not reviewed; for the owner's eye. Left to the table: Misses do not spend a charge; touching another creature's quiver, the coating surviving lost concentration, and a melee weapon picked instead of ammo stay with the table. | table | Played |
| Gust | Spell | p.157 | A failed save pushes a Medium or smaller target 5 feet away from the caster. Partial: 2 expectations left to the table (out-of-combat 2). | table, partial | Validated |
| Healing Spirit | Spell | p.157 | A lasting one-square zone replays the heal activity on an ally entering it or starting its turn there, once per turn; undead and constructs are not healed; the zone ends after its last heal. Not covered on plutonium: engineered against the DDB Importer item only (Ruling R52). Engineered (Ruling R43): proven by one recorded play of a hand-written scenario, not reviewed; for the owner's eye. Left to the table: Moving the spirit 30 ft as a bonus action, choosing to skip a heal or to heal a non-ally, and the line-of-sight condition stay manual. An undead or construct stepping in still uses up one heal. | table | Played |
| Illusory Dragon | Spell | p.157 | The summoned illusion takes no turn of its own and moves only on its caster's turn, at most 60 feet per turn. Not covered on plutonium: engineered against the DDB Importer item only (Ruling R52). Engineered (Ruling R43): proven by one recorded play of a hand-written scenario, not reviewed; for the owner's eye. Left to the table: Fear resave vs. sight of the dragon, cone from its space, damage type pick, its immunities, Study check and advantage; a move with no breath still costs the bonus action. | table | Played |
| Immolation | Spell | p.158 | A failed save leaves a one-minute burning mark on the target that glows 30/60 ft; at each of its turn ends it saves again, 4d6 fire on a failure, the mark gone on a success. Not covered on plutonium: engineered against the DDB Importer item only (Ruling R52). Engineered (Ruling R43): proven by one recorded play of a hand-written scenario, not reviewed; for the owner's eye. Left to the table: Ending the burn early when the caster's concentration drops, and turning a creature the spell kills to ash, stay with the table. | table | Played |
| Infernal Calling | Spell | p.158 | The summoned fiend gets a hostile token owned by no player, rolls its own initiative, and is removed when its hit points reach 0. Not covered on plutonium: engineered against the DDB Importer item only (Ruling R52). Engineered (Ruling R43): proven by one recorded play of a hand-written scenario, not reviewed; for the owner's eye. Left to the table: Issuing commands and the contested Charisma vs Insight check, losing control, the 3d6-minute stay after an early end of concentration, and talisman summons stay with the GM. | table | Played |
| Infestation | Spell | p.158 | On a failed save the engine rolls a visible 1d4 over the four cardinal directions and shifts the target one square that way, with no opportunity attack, unless blocked or too slow. Not covered on plutonium: engineered against the DDB Importer item only (Ruling R52). Engineered (Ruling R43): proven by one recorded play of a hand-written scenario, not reviewed; for the owner's eye. Left to the table: Whether a target that has speed but cannot move for another reason (incapacitated, grappled, held) should stay put is left to the GM. | table | Played |
| Investiture of Flame | Spell | p.159 | The 5-foot ring laid by the cast stays and burns a creature with the aura damage activity when it comes in or ends its turn there, and the caster glows 30/60 feet. Not covered on plutonium: engineered against the DDB Importer item only (Ruling R52). Engineered (Ruling R43): proven by one recorded play of a hand-written scenario, not reviewed; for the owner's eye. Left to the table: Putting the caster's own immunity effect on the caster stays manual (the ring hits nobody at the cast); the engine also fires the aura when the caster walks up to a creature. | table | Played |
| Investiture of Ice | Spell | p.159 | The speed reduction left by a failed save against the cold cone is removed when the caster's following turn begins. Not covered on plutonium: engineered against the DDB Importer item only (Ruling R52). Engineered (Ruling R43): proven by one recorded play of a hand-written scenario, not reviewed; for the owner's eye. Left to the table: The moving icy ground around the caster (hindering everyone but the caster) and the caster's free passage over ice or snow terrain are left to the table. | table | Played |
| Investiture of Stone | Spell | p.159 | A failed save against the tremor knocks the creature prone. Not covered on ddb-importer: its save already applies a prone effect. Partial: 2 expectations left to the table (no-key 2). | table, partial | Validated |
| Investiture of Wind | Spell | p.160 | While the caster keeps concentration on this spell, weapon attacks rolled at range against the caster have Disadvantage. Not covered on plutonium: engineered against the DDB Importer item only (Ruling R52). Engineered (Ruling R43): proven by one recorded play of a hand-written scenario, not reviewed; for the owner's eye. Left to the table: The 60-foot fly speed and the fall when it ends, the 10-foot shove of a Large or smaller creature away from the cube's centre, and ranged attacks from non-weapon items stay manual. | table | Played |
| Maddening Darkness | Spell | p.160 | The placed sphere fills with magical darkness that darkvision cannot pierce, and any creature beginning its turn inside rolls the item's Ongoing Save activity. Not covered on plutonium: engineered against the DDB Importer item only (Ruling R52). Engineered (Ruling R43): proven by one recorded play of a hand-written scenario, not reviewed; for the owner's eye. Left to the table: Darkness bending around corners (the engine's dark source honours walls), keeping lesser spell light from brightening the sphere, and the sound flavour stay with the GM. | table | Played |
| Maelstrom | Spell | p.160 | The whirlpool zone lasts and replays the Strength save on each creature beginning its turn inside; a success takes no harm, and the zone slows movement. Not covered on plutonium: engineered against the DDB Importer item only (Ruling R52). Engineered (Ruling R43): proven by one recorded play of a hand-written scenario, not reviewed; for the owner's eye. Left to the table: The 10 ft pull toward the middle on a failure stays manual (the engine pulls to an area only from the activity that laid it), as do the ground or water placement and the 5 ft depth. | table | Played |
| Magic Stone | Spell | p.160 | The pebble attack gets its 60-foot throwing range, so a foe farther away raises the engine's out-of-range warning. Not covered on plutonium: engineered against the DDB Importer item only (Ruling R52). Engineered (Ruling R43): proven by one recorded play of a hand-written scenario, not reviewed; for the owner's eye. Left to the table: Up to three pebbles, letting an ally throw one with the caster's modifier, a sling's own range, and ending old pebbles on a recast stay with the table. | table | Played |
| Mass Polymorph | Spell | p.160 | When every chosen creature passes its Wisdom save, the caster's concentration on the spell drops, since nobody was changed. Not covered on plutonium: engineered against the DDB Importer item only (Ruling R52). Engineered (Ruling R43): proven by one recorded play of a hand-written scenario, not reviewed; for the owner's eye. Left to the table: The beast forms, their temporary hit points and the reverting, the gear and speech limits, willing creatures that skip the save and shapechangers that pass it are left to the table. | table | Played |
| Maximilian's Earthen Grasp | Spell | p.161 | While the caster still concentrates on it, using the spell again is the hand's squeeze: no new slot, no new concentration, and a saved squeeze does not end the spell. Not covered on plutonium: engineered against the DDB Importer item only (Ruling R52). Engineered (Ruling R43): proven by one recorded play of a hand-written scenario, not reviewed; for the owner's eye. Left to the table: The first grab still deals half damage on a save and the item rolls two 2d6 parts; moving the hand or grabbing another creature does not free the first one. | table | Played |
| Melf's Minute Meteors | Spell | p.161 | While concentration on the spell lasts, using its save activity again is a recast: no slot, the same concentration kept, paid with the bonus action. Not covered on plutonium: engineered against the DDB Importer item only (Ruling R52). Engineered (Ruling R43): proven by one recorded play of a hand-written scenario, not reviewed; for the owner's eye. Left to the table: The pool of six meteors is not counted, a second meteor in the same bonus action must be forced by the GM, and the 5 ft blast around a chosen point is not laid: targets are picked by hand. | table | Played |
| Mental Prison | Spell | p.161 | The cast deals 5d10 psychic in full whatever the save, restrains the target when it fails, and drops the caster's concentration when it succeeds. Not covered on plutonium: engineered against the DDB Importer item only (Ruling R52). Engineered (Ruling R43): proven by one recorded play of a hand-written scenario, not reviewed; for the owner's eye. Left to the table: Charm-immune targets passing automatically, the blindness and deafness beyond the cell, the 10d10 breakout damage, and lifting Restrained when the spell ends are for the GM. | table | Played |
| Shadow of Moil | Spell | p.164 | Casting marks the caster with a concentration-bound trace; any attacker that lands a hit from 10 feet or closer then takes the item's necrotic roll. Not covered on plutonium: engineered against the DDB Importer item only (Ruling R52). Engineered (Ruling R43): proven by one recorded play of a hand-written scenario, not reviewed; for the owner's eye. Left to the table: The heavy obscurement around the caster, the one-step dimming of light within 10 feet, and the radiant resistance stay with the table. | table | Played |
| Sickening Radiance | Spell | p.164 | The cast lays a lasting sphere that reruns the ongoing Con save on entry and at turn start; a success deals nothing; a creature that fails glows 5 ft and cannot stay invisible. Not covered on plutonium: engineered against the DDB Importer item only (Ruling R52). Engineered (Ruling R43): proven by one recorded play of a hand-written scenario, not reviewed; for the owner's eye. Left to the table: The zone's own 30 ft greenish light, stacking a new exhaustion level on each failure (the item effect is one status), and clearing those levels when the spell ends stay with the GM. | table | Played |
| Soul Cage | Spell | p.165 | Borrow Experience marks the caster; the mark grants Advantage on its next attack roll, is spent by that roll, and drops when the caster's next turn begins. Not covered on plutonium: engineered against the DDB Importer item only (Ruling R52). Engineered (Ruling R43): proven by one recorded play of a hand-written scenario, not reviewed; for the owner's eye. Left to the table: Advantage on a check or save instead of an attack, catching the soul at death, the six-use count, the revival block, Query Soul and the Eyes of the Dead sensor stay with the table. | table | Played |
| Storm Sphere | Spell | p.166 | The cast lays a 20 ft sphere zone that is difficult terrain; a creature finishing its turn inside rolls the Ongoing Save activity; a passed save there or at the cast deals no damage. Not covered on plutonium: engineered against the DDB Importer item only (Ruling R52). Engineered (Ruling R43): proven by one recorded play of a hand-written scenario, not reviewed; for the owner's eye. Left to the table: Advantage on the lightning bolt against a creature inside the zone, measuring the bolt's 60 ft from the zone's centre, and the listening penalty near the sphere stay with the GM. | table | Played |
| Summon Greater Demon | Spell | p.166 | The summoned demon joins the caster's running combat with an initiative roll of its own, and its token is removed once its hit points reach 0. Not covered on plutonium: engineered against the DDB Importer item only (Ruling R52). Engineered (Ruling R43): proven by one recorded play of a hand-written scenario, not reviewed; for the owner's eye. Left to the table: Verbal commands, the end-of-turn Charisma save and lost control, the true-name disadvantage, the blood circle, and the 1d6-round stay after an early end of concentration stay with the GM. | table | Played |
| Summon Lesser Demons | Spell | p.167 | Each demon placed by the spell gets a hostile token no player owns, joins the running combat with rolled initiative, and is removed at 0 hit points. Not covered on plutonium: engineered against the DDB Importer item only (Ruling R52). Engineered (Ruling R43): proven by one recorded play of a hand-written scenario, not reviewed; for the owner's eye. Left to the table: The table roll for how many demons, the GM's pick of demon, one shared group initiative, their nearest-target behaviour, and the optional blood circle that keeps them out stay with the GM. | table | Played |
| Temple of the Gods | Spell | p.167 | The cast lays a lasting cube that rolls nothing when placed; a celestial, elemental, fey, fiend or undead stepping in rolls the item's Charisma save, other kinds are left alone. Not covered on plutonium: engineered against the DDB Importer item only (Ruling R52). Engineered (Ruling R43): proven by one recorded play of a hand-written scenario, not reviewed; for the owner's eye. Left to the table: All five kinds are opposed (no pick at the cast); a failed save does not push out or bar for a day; the d4 penalty, healing bonus, divination ward, walls, door and light stay manual. | table | Played |
| Tenser's Transformation | Spell | p.168 | Casting leaves a concentration-bound marker on the caster; while it lasts, simple and martial weapon attacks roll with advantage and weapon hits add 2d12 force. Not covered on plutonium: engineered against the DDB Importer item only (Ruling R52). Engineered (Ruling R43): proven by one recorded play of a hand-written scenario, not reviewed; for the owner's eye. Left to the table: The 50 temporary hit points, weapon, armor and save proficiencies, the second attack, the ban on casting, and the end-of-spell Constitution save against exhaustion. | table | Played |
| Wall of Sand | Spell | p.170 | The sand zone carries its Blinded effect only while a creature stands in it, triples movement cost there, and raises sight-blocking walls that do not stop movement. Not covered on plutonium: engineered against the DDB Importer item only (Ruling R52). Engineered (Ruling R43): proven by one recorded play of a hand-written scenario, not reviewed; for the owner's eye. Left to the table: Where and how long the wall is drawn, and what a creature standing inside it can see past the raised sight walls, stay with the table. | table | Played |
| Wall of Water | Spell | p.170 | The zone laid by either the straight wall or the ring becomes magical difficult terrain. Not covered on plutonium: engineered against the DDB Importer item only (Ruling R52). Engineered (Ruling R43): proven by one recorded play of a hand-written scenario, not reviewed; for the owner's eye. Left to the table: Ranged weapon attack disadvantage across the water, halving fire that crosses it, and cold spells freezing 5-foot sections with their own AC and hit points stay with the GM. | table | Played |
| Warding Wind | Spell | p.170 | While the caster concentrates on it, ranged weapon attacks the caster makes at, or suffers from, a creature beyond 10 feet roll with disadvantage. Not covered on plutonium: engineered against the DDB Importer item only (Ruling R52). Engineered (Ruling R43): proven by one recorded play of a hand-written scenario, not reviewed; for the owner's eye. Left to the table: The moving 10-foot zone itself: deafness inside, difficult terrain for others, flames and fog, and ranged shots that cross the wind without involving the caster. | table | Played |
| Whirlwind | Spell | p.171 | The cast lays a 10 ft radius zone; walking in or being swept over replays the Ongoing Save; recasting moves it 30 ft; only Large or smaller foes get held. Not covered on plutonium: engineered against the DDB Importer item only (Ruling R52). Engineered (Ruling R43): proven by one recorded play of a hand-written scenario, not reviewed; for the owner's eye. Left to the table: The extra Strength save before the hold, the 30 ft height, lifting 5 ft each turn, carrying held foes, the fall, the escape check and the 3d6x10 ft throw, and sucked-up objects stay with the GM. | table | Played |
| Wrath of Nature | Spell | p.171 | The cube the spell lays becomes magical difficult terrain that the caster's side crosses at normal cost and foes pay double for. Not covered on plutonium: engineered against the DDB Importer item only (Ruling R52). Engineered (Ruling R43): proven by one recorded play of a hand-written scenario, not reviewed; for the owner's eye. Left to the table: GM trims terrain to grassy ground; the tree whips at turn start, the roots grab at turn end with its Str save, and the bonus-action rock attack stay manual: the item has one mixed Dex activity. | table | Played |

Held for a person (Ruling R27): gated, not registered with DAS · Core until a person settles them.

| Held rule | Kind | Page | Status |
|---|---|---|---|
| Fade Away | Feat | p.74 | Held: review disagrees |
| Infernal Constitution | Feat | p.75 | Held: reviewer could not express it |
| Channel Divinity: Path to the Grave (Grave 2) | Feature | p.19 | Held: review disagrees |
| Storm's Fury (Storm 14) | Feature | p.51 | Held: review disagrees |
| Crown of Stars | Spell | p.152 | Held: engineered (Ruling R43): no recorded play yet |

### AI · Acquisitions Incorporated (2019)

Not published on Foundry.

| Rule | Kind | Page | What the module adds | Handled in | Status |
|---|---|---|---|---|---|
| Incite Greed | Spell | p.76 | A charmed target repeats the save at the end of each of its turns. | table | Validated |

### FTD · Fizban's Treasury of Dragons (2021)

Not published on Foundry.

| Rule | Kind | Page | What the module adds | Handled in | Status |
|---|---|---|---|---|---|
| Raulothim's Psychic Lance | Spell | p.21 | Incapacitated ends at the start of the caster's next turn. | table | Played |

### MPMM · Mordenkainen Presents: Monsters of the Multiverse (2022)

Not published on Foundry.

| Rule | Kind | Page | What the module adds | Handled in | Status |
|---|---|---|---|---|---|
| Life Sense (Vampiric Mist) | Sense | p.250; MTF p.246 | The location of every creature within 60 ft, Constructs and Undead excepted; walls do not stop it. | table | Played |

251 rules: 188 played, 63 validated. 18 of them reviewed with Ruling R24 tolerances (not an exact agreement). 2 of them settled by a second review (Ruling R40). 1 of them settled by a redraft that agrees with two reviews (Ruling R41). 61 of them partial (part of the entry left to the table). 155 of them engineered (Ruling R43): proven by a recorded play, not by a review. 214 more held for a person, not shipped (changes the engine's reading: a person decides 16, the engine already does it 86, its identifier would drop engine behaviour 4, not reviewed yet 4, review disagrees 74, reviewer unsure 5, reviewer could not express it 21, engineered (Ruling R43): no recorded play yet 1, the source gives no page: a person supplies it 3).
<!-- /auto:rules -->

The spell rules that name an activity or an effect use the ids of the items imported by **DDB Importer**. The same spell
brought in by another tool keeps the engine's general rules only. The class features of the Player's Handbook (2024) use the
ids of the official module, the same ids DAS · Core's own entries cite: there the pack completes an entry the engine already
has.

Shadow Blade and Green-Flame Blade are handled in code and recognised by their dnd5e identifier alone, so they work whatever
tool imported the spell. Booming Blade was handled the same way until DAS · Core 0.298.0, which ships its own rule for it.
Psychic Veil and Dreadful Strikes are completed in code too, on top of their entry.

The module also declares Plutonium to DAS · Core's world diagnostic as an item importer (`scripts/importers.mjs`), on an
engine that has `api.diagnostic.registerImporter`.
