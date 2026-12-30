# 📝 Changelog

## Unreleased

- **The play log is read in the runner's two wordings.** The engine's scenario runner prints in English after 0.310.0
  (`✓ scenario held (<n> checks)`, `✗ <n> check(s) failed`); `npm run played` reads those verdicts and the French ones of
  the releases up to 0.310.0. Checked by playing one scenario with the new runner on the test world (engine 0.310.0).
- **Armorer (Forge of the Artificer, 2024): the Guardian and Infiltrator armor models** (engineered, Ruling R43; played on
  DAS · Core 0.310.0, test world, GM client). Thunder Pulse: the creature hit takes Disadvantage on attacks against anyone
  but the wearer until the wearer's next turn starts, and the two higher-level attacks place the effect as the first one
  does. Lightning Launcher: the extra Lightning die is offered on a hit, once per turn; at level 15 a glimmering creature
  takes Disadvantage on attacks against the wearer. Left to the table: Defensive Field's Bloodied condition, the level 15
  pull and flight, the glimmer's dim light; the module also places the glimmer from level 9.
- **Armorer (Tasha's Cauldron of Everything, 2014): Thunder Gauntlets, Lightning Launcher and the perfected Infiltrator**
  (engineered, played on DAS · Core 0.310.0). The same three behaviours on the 2014 items: Disadvantage against anyone but
  the wearer after a gauntlet hit; the launcher's extra die once per turn; the glimmering creature's Disadvantage against
  the wearer. Left to the table: the Advantage of the next attack against a glimmering creature and its extra die.
- **Artificer: Flash of Genius (Tasha's Cauldron of Everything, 2014) and the Guardian's level 15 pull (Forge of the
  Artificer, 2024)** (engineered, Ruling R43; played on DAS · Core 0.310.0, test world, GM client). Flash of Genius: after a
  failed save or check of the artificer or of a creature within 30 ft, the Reaction is offered and adds the Intelligence
  modifier, one use spent. Guardian: from artificer level 15, when a foe the wearer sees ends its turn within 30 ft, the
  Reaction is offered; on a failed Strength save the foe is pulled up to 25 ft toward the wearer. Left to the table: the
  melee attack after the pull and a Gargantuan foe; in a fight of two creatures the engine spends the Reaction after the
  wearer's own turn has started.
- **Ruling R59**: `resolve --force --item-document` binds a feature record to a weapon, equipment or consumable document,
  for a class feature the module ships as an item of its own (`docs/PIPELINE.md`, "Settling matches").

## 0.8.22 — 2026-12-30 (beta)

A realignment release (principle 19): the pack follows DAS · Core 0.310.0. Checked against DAS · Core 0.310.0 (suite, gates,
generated modules). 376 rules emitted, 319 of them played on earlier releases. Played on 0.310.0 with this pack on (test
world, GM client): ten of the pack's scenarios, all holding (Ulcrun, Rebuke of the Talisman, Arcane Bubble, Highmountain
Tauren, Starfall, Bountiful Luck, the Ancient Brass Dragon's Sleep Breath and Scorching Sands, the Faerie Dragon Youth's
Euphoria Breath, the Shadow Demon's Light Sensitivity). The other rules were not replayed, and no play on 0.310.0 is
recorded in the registry.

- **207 rules are withdrawn because DAS · Core 0.310.0 now ships them** as its own entries (Ruling R50, approved by the
  owner): Monster Manual 111, Ravenloft: The Horrors Within 55, Player's Handbook (2024) 26, Dungeon Master's Guide (2024)
  11, Arcana Unleashed 3, Heroes of Faerûn 1. They are the rules of this pack that were ported to the engine
  (Darshyne/dnd5e-combat#478, #480, #483 to #486), reviewed and in places corrected there by its maintainer. Their
  scenarios leave the repository with them. A table on DAS · Core 0.310.0 loses nothing; a table on an older engine should
  stay on 0.8.21.
- **Hand of Harm** (Way of Mercy 3) and **Glorious Defense** (Oath of Glory 15) of Tasha's Cauldron of Everything are
  withdrawn too, for another reason: the 2014 items carry no identifier, so they take the engine's new entries of the
  same name, which are written for the Player's Handbook (2024) items and name activities the 2014 items do not have. The
  pack may not rebind an item away from an engine entry. Until the engine tells the two printings apart (the same case as
  Bladesong, Darshyne/dnd5e-combat#472), these two features of the 2014 subclasses are not automated.
- In the progress block the Monster Manual and Ravenloft rows go down (87% to 82%, 83% to 75%): a monster record whose
  rule left keeps the verdict `entry`, since a monster identifier shared with the engine is only hinted, and counts as
  open until a reread against the engine's entries closes it. Nothing was lost at the table.
- The engine view was swept again on 0.310.0: 233 of 3,400 entries changed, nearly all of them the features the engine
  now covers. 17 records closed on an older reading were reopened for a new reread (Monster Manual 9, Ravenloft 6, World
  of Warcraft 2).
- Three kinds of rule of this pack stay although the engine's maintainer judged his own copy of them unnecessary (the
  brass dragons' Sleep Breath, the Faerie Dragon's Euphoria Breath, the Shadow Demon's Light Sensitivity): they still hold
  when played on 0.310.0, and whether they are still needed is not decided here.

## 0.8.21 — 2026-12-28 (beta)

A realignment release (principle 19): the pack follows DAS · Core 0.309.0. Checked against DAS · Core 0.309.0 (suite, gates,
generated modules). 583 rules emitted, 526 of them played on earlier releases. Played on 0.309.0 with this pack on
(test world, GM client): ten of the pack's scenarios, all holding (Giant Hyena and Gnoll Pack Lord Rampage, Highmountain Tauren, Starfall, Rebuke of the Talisman,
Arcane Bubble, Power of the Wilds, Bountiful Luck, Ulcrun, Axe of the Dwarvish Lords; the first run of three of them failed
on notice windows left open on the page, not on the rules). The other rules were not replayed, and no play on 0.309.0 is
recorded in the registry.

- **Psychic Veil** (Soulknife 13) and **Inspiring Smite** (Oath of Glory 3) are withdrawn: DAS · Core 0.309.0 fixed both in
  its own entries (Darshyne/dnd5e-combat#487 and #488, reported from this pack). The pack's two overrides, the code that
  ended the veil on a damage roll and its test are gone (19 legacy rules). Played on 0.309.0 without them, with the
  engine's own scenarios: Inspiring Smite holds (6 checks); every check of Psychic Veil about the veil holds (a miss, a
  hit that deals nothing and damage to oneself leave it; damage dealt, a forced save and Graze end it), and that scenario
  still ends failed on its "no error in the GM's console" check, for an error thrown by another module on the test world
  (the Tasha's Cauldron of Everything module, on an item's creation), not by the engine or this pack.
- The engine view was swept again on 0.309.0: 4 of 3,400 entries changed (Psychic Veil twice, Inspiring Smite, a Shield
  reaction of Ravenloft that gained the engine's new `acBonus`). No closed reading became stale.
- The engine's new field of a reaction's `use` step, `acBonus` (the Armor Class the reaction gives, so that its window
  says whether the hit will miss), is not offered to drafters: listed with why in the pipeline's contract.
- Not checked by a play: the Spirit Guardians aura of World of Warcraft after the engine's fix of the halved Speed
  (Darshyne/dnd5e-combat#476), which has no scenario; no rule of the pack adds Disadvantage on attacks for Poisoned on its
  own (a reading of the rules' lines), which the engine now does (#491).

Carried from the work after 0.8.20:

Found while porting the pack's rules to DAS · Core (pull requests 477 to 486 of Darshyne/dnd5e-combat), played again on
DAS · Core 0.308.0 with the pack on (test world, GM client): the eight scenarios below hold.

- **Rampage** (Giant Hyena, Gnoll Demoniac, Gnoll Fang of Yeenoghu, Gnoll Pack Lord): the offer is raised at the hit
  (`attackHits`) and no longer after the damage (`dealsDamage`), where a blow that took the foe under half its Hit Points
  opened it too. The note that left that case to the GM is gone.
- **Highmountain Tauren** and **Starfall** (World of Warcraft): the data fix that moved the module's damage formula to a
  bonus, and Starfall's damage step, are removed. Played without them on 0.308.0 both deal the module's own formula.
- Scenarios: Rebuke of the Talisman starts the foe at its own maximum when that is under 60; Arcane Bubble reads the placed
  token's maximum instead of the statblock's figure. Both failed on a token whose rolled Hit Points differed.
- **Dreadful Strikes** (Fey Wanderer 3) is withdrawn: DAS · Core's own entry counts the extra die once per turn for each
  target (`oncePerTurn: "target"`, read in 0.308.0 and pinned by the engine's own test), which is all the pack's code did
  after switching the engine's trigger off. The engine's rule now answers alone; the pack's code, its test and its legacy
  record are gone (21 legacy rules). Not played: a reading of the engine's source and tests.
- **Summon Wildfire Spirit** (Tasha's): its data fix never applied on a live world. The stored value it compared held the
  die size as text, as the dump does, where the created item holds a number; the fix now compares the fields that do not
  differ. Found by a play on DAS · Core 0.308.0 (the blast dealt untyped damage); not yet replayed with the pack.

## 0.8.20 — 2026-12-24 (beta)

A realignment release (principle 19): the pack follows DAS · Core 0.308.0. Checked against DAS · Core 0.308.0. The rules
the pack ships are those of 0.8.19, unchanged: 587 emitted, 529 of them played, on 0.306.0 and earlier releases. On
0.308.0 eight of its scenarios were played, one per book (Monster Manual, Tasha's, Xanathar's, World of Warcraft, the 2024
Player's Handbook and Dungeon Master's Guide, Adventures in Faerûn, Arcana Unleashed): all eight hold. The others were
not replayed, and no play on 0.308.0 is recorded in the registry.

- DAS · Core 0.308.0 adds no entry under an identifier the pack registers: nothing is withdrawn. The engine view was
  swept again: 2 of 3,400 entries changed, both the engine's own Bladesong entry (a new `weaponAbilityIfHigher`), which
  the pack does not touch.
- The engine's new move mode `choose` (the player picks push or pull, and how far) is defined in the pipeline's
  vocabulary.
- The engine's own Riposte now lets the player pick the weapon (`choose`, a field not offered to drafters), so the engine
  ships no counterattack in a drafter's shape any more; the pipeline's contract test says so. The shape stays valid for
  the pack's own counterattack rules.
- Known defect, Eberron: Forge of the Artificer, Spell-Storing Item: the pack's data fix gives the stored spell twice the
  Intelligence modifier in uses, without the minimum of two the item's description sets, so an artificer with a modifier
  of 0 gets none. Corrected in the declarations proposed to the engine (Darshyne/dnd5e-combat#477), not yet in the pack.
- The pack's Eberron: Forge of the Artificer and Ravenloft: The Horrors Within rules are proposed to DAS · Core
  (Darshyne/dnd5e-combat#477 and #478), as the maintainer asked for content of official Foundry modules. They stay in the
  pack until the engine ships them.

## 0.8.19 — 2026-12-22 (beta)

A realignment release (principle 19): DAS · Core 0.307.0 ships Heroes of Faerûn, and the pack follows it. Checked against
DAS · Core 0.307.0. No rule the pack ships was played on 0.307.0: the plays recorded are those on 0.306.0 (the monster
rules below, first released here) and on earlier releases.

- DAS · Core 0.307.0 ships entries for the abilities of Forgotten Realms: Heroes of Faerûn under the official module's
  identifiers. By the rule agreed with the engine's maintainer (a companion pack registers nothing under an identifier the
  engine ships), 45 rules are withdrawn: 42 of Heroes of Faerûn (the epic boons, the faction feats, the subclass features
  and the spells the pack carried) and the three Bladesinging features of Tasha's Cauldron of Everything, whose
  identifiers the engine's Bladesinger entries now hold. 587 rules are emitted (632 before), 529 of them played.
  With 0.8.18 on DAS · Core 0.307.0 both the pack's entry and the engine's answer for those items: update the pack.
- Known limitation, Tasha's Cauldron of Everything (2014) Bladesinging: on DAS · Core 0.307.0 the engine's entry for the
  2024 Bladesong also answers for the 2014 feature, and ends the song when light armor is put on, which the 2014 rule
  allows (seen in play; reported as Darshyne/dnd5e-combat#472). The pack's own 2014 rules for Bladesong, Song of Defense
  and Song of Victory are among those withdrawn, until the maintainer says which side should tell the editions apart.
- Before the withdrawal, the 42 scenarios of those rules that had one were played on DAS · Core 0.307.0 with the pack
  taken out of the page: 20 hold as they are on the engine's entries alone; of the 22 that fail a check, the 14 looked at
  fail because the scenario looks for the pack's own mechanism or staging, and the Tasha Bladesong one is the limitation
  above. The other seven were not looked at one by one.
- The engine's new vocabulary is known to the pipeline: five moments (`creatureStartsTurn`, `seesBloodied`, `dropsNear`,
  `frightens`, `failsAgainst`) are defined; the new fields of emanations (`self`, `seen`, `affects: ally | choice`), auras
  (`pair`, `chosenResistance`), reaction uses (`choose`) and declarations (`passive`, `silent`) are classified as not
  offered to drafters, each with why; `wardsConditions` may leave out `types`. The engine view was swept again: 84 of
  3,400 entries changed, 71 of them in Heroes of Faerûn.
- Two Monster Manual rules follow an engine reading that changed: the engine now reads by itself that a neighbour can
  wake a creature put to sleep by a brass dragon's Sleep Breath. The Young Brass Dragon rule adds nothing any more and
  is no longer emitted; the Ancient Brass Dragon rule keeps only its duration.
- Found, not changed: six rules grant a Resistance or a condition Immunity that the official item already grants through
  a Trait advancement (Chemical Mastery of Forge of the Artificer, Inspiring Commander and Frigid Explorer of Heroes of
  Faerûn, Soul of the Forge on the D&D Beyond Importer copy, Thought Shield of the Player's Handbook). They are
  harmless at the table; whether to keep them is the owner's.

- Haunting Revenant Haunted Zone (Monster Manual) is played on DAS · Core 0.306.0 and shipped: the engine release
  fixed what kept its save from being rolled (Darshyne/dnd5e-combat#443); it fails without the rule. Air Elemental
  Whirlwind, whose engine reading changed with 0.306.0, was played again and holds.
- DAS · Core 0.306.0: gate evidence and engine readings refreshed on the new release (engine view swept again: 84 of
  3,400 entries changed, most of them data fixes the engine now ships for monster bites and readings of features of
  the Monster Manual, World of Warcraft and Ravenloft). 624 rules are emitted, as before; rules whose item the engine
  now fixes carry that key over. The closed readings the new view made stale are reopened (Monster Manual, one of World
  of Warcraft) and wait for a new reading.
- Fixed (Ruling R58): a key a monster rule replaces on purpose was counted as engine behaviour lost by the rule's
  identifier once its reading was refreshed, which held the rule for the wrong reason, and a shipped value could be
  carried back over the rule's own. Such a key is now neither dropped nor carried.
- Seven monster rules that replace a reading of the engine (Ruling R58) are played on DAS · Core 0.306.0 and shipped:
  Banshee Deathly Wail, Bearded Devil Infernal Glaive, Goblin Hexer Jinx, Horned Devil Infernal Tail, Will-o'-Wisp
  Vanish (Monster Manual), Bodytaker Plant Transfer Harm (Ravenloft), Alleria Windrunner Spatial Rift (World of
  Warcraft). Each scenario was also played with its rule taken out, and fails without it. Four of the scenarios are
  new; the Glaive one no longer sets hit points above the target's maximum, and the Vanish one uses the feature on the
  wisp itself.
- Monster Manual (2024): all 162 played rules replayed and recorded on DAS · Core 0.304.0; every one held. For 32 of
  them the engine now does by itself what the rule added (the build does not emit them: the play proves the engine);
  three older rules still emitted were also played without the rule, and fail without it. 16 hand-written
  scenarios (11 of this book, 5 of four others) imported engine modules by paths the engine moved into domain folders and
  are corrected; the Ettercap scenario now tries every square beside the creature for a Huge token, and the Shadow Dragon
  one rigs both dice of a Stealth check made with Disadvantage and counts the hidden effect as it is created.
- Monster Manual (2024): 82 features an earlier reading found beyond the engine were read once more against the engine's
  source (0.304.0); two blind readers agreed that 6 are covered (legendary uses the engine already limits and follows
  with a free attack), 76 stay open. The 9 where the readers disagreed were offered to two drafters and declined.
- Other books on DAS · Core 0.304.0: the closed readings the new engine view made stale were reopened (Tasha's Cauldron
  of Everything, Player's Handbook 2024, Forge of the Artificer) and read again, with the two monster features of
  Adventures in Faerûn and the Player's Handbook whose reading had changed: 52 entries, 15 closed by two agreeing
  readers (the engine or the data covers them), the others open again for the drafter.
- Adventures in Faerûn: the text of two monster features corrected by the tag fix of 0.8.18 (dated as changed).
- Monster rules over a reading the engine has wrong or partial may now ship (decided by the engine's maintainer,
  Darshyne/dnd5e-combat#447): a rule that replaces what DAS · Core reads by itself is no longer held for a person, it is
  shipped once a play of it is recorded, and its row of the rule list names the replaced keys. No rule ships by this
  yet: the 23 concerned (20 of the Monster Manual 2024, 2 of World of Warcraft, 1 of Ravenloft) wait for their review
  or their play.

## 0.8.18 — 2026-12-14 (beta)

Released at the owner's request for the Monster Manual (2024) round, although the book is not complete (principle 19):
every stage an agent can run on it was run and cuts nothing more; what is left needs a person or the engine.

- Monster Manual (2024): 16 new rules, written by hand from the official items and each played on DAS · Core 0.303.0
  after a control run that failed without it: the Arch-hag's Spiteful Escape curse, the Bandit Crime Lord's Deadly Aim,
  the Split of the Black Pudding and the Ochre Jelly at half hit points, the Dracolich's Life Suppression, the Flumph's
  repeated save while on its back, the Giant Octopus's Ink Cloud, the Rampage of the Gnoll Demoniac and the Gnoll Fang of
  Yeenoghu, the Mimic's Adhesive size limit, the Sphinx of Wonder's Burst of Ingenuity, the Tarrasque's World-Shaking
  Movement size limit, the Umber Hulk's Confusing Gaze, the Vampire Nightbringer's Sunlight Hypersensitivity, and two
  where the official item's size limit differs from the book: the Marilith's Constrict takes Medium or smaller creatures
  only, and the Triceratops's Gore adds its charge damage and Prone against Large and Huge targets too.
- Monster Manual (2024): 127 open features were read by an engineer on 0.303.0. 40 turned out to be covered by the engine
  or the item's data, 64 need something the engine does not have (DAS · Core issue 442), and 9 more rules were written
  but are held: not played, or waiting for the owner because they change what the engine reads.
- Monster Manual (2024): the features whose reading of the engine dated from 0.290.0 were reread against what the engine
  does on 0.303.0 (most of them Legendary Resistance and charge, Bloodied or Advantage attack variants); two blind
  readers agreed that 65 of them are covered by the engine or the item's data. 17 monster features that cast one named
  spell, whose match with the official item was ambiguous, are now matched to the stat-block feature; a third blind
  reading settled 16 of them as needing no rule. Six more were matched the same way afterwards; a drafter found that
  the item's own cast activity already does them and declined, twice.
- Fixed, text cache: the tag for the Nth failure of a repeated save ("First Failure", "Second Failure") was written as a
  failure margin ("Failure by 1 or More"). 16 Monster Manual features had the wrong text (dragon breaths, petrifying
  gazes and bites, eye rays); their text is corrected and dated as changed. One rule written today on the wrong text
  (Gorgon, Petrifying Breath) is held and not shipped; its removal is the owner's. Two features of Adventures in
  Faerûn have the same wrong text and are not yet re-inventoried.
- Realigned with DAS · Core 0.304.0, released during this round: its new declaration field `oneTarget` (bonus damage
  asked for one target) is classified as not a reaction's, and the pack's checks pass against 0.304.0. The engine view
  was swept again on 0.304.0: 18 of 3,400 entries changed, all of them Blessed Strikes of Tasha's Cauldron of Everything
  (the attacker now chooses the damage type); none in the Monster Manual. The 16 rules of this release were played on
  0.303.0; three of them were replayed on 0.304.0.
- Pipeline: the item rereader's vocabulary now describes five keys the engine sets by itself on monster attacks
  (`attackVariants`, `effectsIf`, `stableAtZero`, `drain`, `grapples`). Without a description a rereader could not judge a
  charge, Bloodied or Advantage variant and answered "unsure" (15 of 30 on one Monster Manual batch).

## 0.8.17 — 2026-12-14 (beta)

Released at the owner's request for the Dungeon Master's Guide (2024) round, although the book is not complete (principle
19): every stage an agent can run on it was run and cuts nothing more; what is left needs a person or the engine.

- Dungeon Master's Guide (2024): one new rule, written by hand from the official item and played on DAS · Core 0.303.0
  after a control run that failed without it: a creature that fails the Constitution save of the Thunderous Greatclub's
  Earthquake loses its concentration. The other 37 open entries of the book were read by an engineer on 0.303.0 and
  need something the engine does not have (DAS · Core issue 440).
- Dungeon Master's Guide (2024): 43 rows of the book that the official module keeps as one family document (Ring of
  Resistance, Dragon Scale Mail, Scroll of Protection, Scroll of Titan Summoning) or names in another order (Ioun Stone of
  Mastery, of Reserve) are now matched to that document.
- Pipeline: `batch triage <BOOK> --disagreed` cuts the third reading of the entries two readers disagreed on, with
  structures computed on the current engine.
- World of Warcraft: a blind third reading of the 66 entries two readers had disagreed on settled 21 of them. Two became
  rules, written by hand and played on DAS · Core 0.303.0 after a control run that failed without them: the Path of the
  Elements' Primordial Bond gives its three resistances for as long as the Rage lasts, and Gilnid's Repair Prototype mends
  Constructs only.
- World of Warcraft: a blind second review confirmed one more held rule (Whitemane's Spirit Guardians).

## 0.8.16 — 2026-12-14 (beta)

Checked against DAS · Core 0.303.0 (suite and gates). 604 rules (544 played, 60 validated only).

- World of Warcraft: three rules written for 0.8.15 and held back there are now played and emitted: Touch of the Grave
  (Forsaken), Entropic Embrace, and the Heroic Leap of Scarlet Champion Herod. The first two were stopped only by a sound a
  third-party animation module could not load; the leap's scenario jumped through another creature's space.
- The five Monster Manual Leap rules (Bulette, Bulette Pup, Bullywug Bog Sage, Bullywug Warrior, Giant Ape), last played
  on DAS · Core 0.290.0, are played again on 0.303.0. Their scenarios now look for a landing lane with no creature on it.

## 0.8.15 — 2026-12-14 (beta)

Checked against DAS · Core 0.303.0 (suite and gates). 601 rules (541 played, 60 validated only).

- World of Warcraft: 48 new rules, each written by hand from the official item and played on DAS · Core 0.303.0 after a
  control run that failed without the rule. They cover class and subclass features, species traits, items, spells,
  options and monster features, among them the Multiattack of Aku'mai, Gelihast, Illidan Stormrage, Krik'thir the
  Gatewatcher and the Nerubian Warrior, whose swaps the engine's reader does not get.
- Two rules that waited for a play are played: Intoxicated Frenzy and Crown of the Ogre King.
- Four more rules were written and are not shipped: Touch of the Grave and Entropic Embrace (their checks hold, the run
  is refused for a sound file a third-party module fails to load), Heroic Leap of Scarlet Champion Herod (the jump
  fails in the test world, cause not found yet) and Spatial Rift of Alleria Windrunner (it changes what the engine
  reads: a person decides).
- Three rules the engineers wrote were taken back before shipping: Void Eruption (the item already charges a Bonus
  Action, shown by the control run), Blood Rune (the heal is a rider activity dnd5e refuses to use) and the Morningstar
  of the Two-Headed Ogre (its item is the Ettin's, which already has a played rule).
- Gelihast's play showed an engine fault, reported as DAS · Core issue 439: with two Multiattack options of different
  lengths, an attack outside both is still let through. The rule's third check waits on it.
- The World of Warcraft entries that need an engine capability no content key gives are listed in DAS · Core issue 438.
- Scenario tooling: a forced-move lane is also looked for on the four diagonals.
- README progress: the 16 options of World of Warcraft have their own row (they were counted with the class features).

## 0.8.14 — 2026-12-14 (beta)

Checked against DAS · Core 0.303.0 (suite and gates). 553 rules (491 played, 62 validated only).

- Three drafts that waited in the review queue are withdrawn and written again as engineered rules, each played on
  DAS · Core 0.303.0: Cursed Bullet (Lord Godfrey, World of Warcraft), Grasping Root (Tree Blight, 2025 Monster Manual),
  both unchanged, and Consume (Spore of Moander, Forgotten Realms), now the free drag of a Large captive: its earlier
  triggers repeated the engine or moved nothing.
- Two drafts are withdrawn and not replaced, the engine already does what they said: Dominate Mind (Aboleth) and Tentacle
  (Giant Squid).

## 0.8.13 — 2026-12-14 (beta)

Checked against DAS · Core 0.303.0 (suite and gates). 550 rules (488 played, 62 validated only).

- Ravenloft: The Horrors Within: Blood Puppeteering (Necrichor). The earlier rule changed what the engine reads and was
  held; with the owner's go-ahead it is replaced by one that only adds: the possession takes only a Bloodied creature and
  ends when that creature drops to 0 hit points. Played on DAS · Core 0.303.0 (two of its three checks fail without it).

## 0.8.12 — 2026-12-14 (beta)

Checked against DAS · Core 0.303.0 (suite and gates). 549 rules (487 played, 62 validated only).

- Four rules freed by the 0.8.11 fix, played on DAS · Core 0.303.0: Smackback (Daask Bruiser, Eberron), Leech Poison
  (Hadronox) and Submerge of Anub'arak and of Ragnaros (World of Warcraft).
- The five other rules the fix frees stay out: each waits for a person in the review queue. Engineers who read them
  against the engine's source report that three add nothing the engine does not already do.

## 0.8.11 — 2026-12-14 (beta)

Checked against DAS · Core 0.303.0 (suite and gates). 545 rules (483 played, 62 validated only). Ravenloft: The Horrors
Within is at 83%, not complete.

- Fix in the pack's own check: a monster rule whose `triggers` keep every trigger the engine reads and add their own was
  held as "its identifier would drop engine behaviour", because the list after the rebinding was compared for equality
  with the engine's. It is now compared as everywhere else: nothing is dropped when every trigger of the engine is still
  there. Eleven rules were held by this alone, in five books.
- Ravenloft: The Horrors Within: Sunlight Hypersensitivity of Vampire Nosferatu and of Vampire Mind Flayer (the damage at
  the start of a turn in sunlight, beside what the engine already reads), both freed by the fix and played on DAS · Core
  0.303.0. The four rules that were held and the two entries that need a whole table were given to an engineer again: the
  two others stay held (their entry changes what the engine reads: a person decides), the two tables were declined.
- The nine other rules the fix frees (Forgotten Realms, the 2025 Monster Manual, Eberron, World of Warcraft) are not played
  yet: they ship once played.

## 0.8.10 — 2026-12-14 (beta)

Checked against DAS · Core 0.303.0 (suite and gates). 543 rules (481 played, 62 validated only). Ravenloft: The Horrors
Within is at 83%, not complete.

- Ravenloft: The Horrors Within: every entry still open with no rule (68) was given again to an engineer on DAS · Core
  0.303.0 — most had last been answered on 0.301.0. Seven rules, all played: Entrapping Pod (only a creature the plant
  grapples, of the right size, is affected; the conditions end when the plant drops to 0 hit points), Possess Dead (the
  speed effect ends at 0 hit points), Harkon Lukas's Bite (the curse only on a Humanoid, not given twice), Dreadful Swipe
  (its damage rolled as necrotic), Bolster Inventions (temporary hit points to friendly Constructs beside her at the end
  of her turn), Soul Trinkets (offered against a second creature after Sneak Attack), Dreadful Impaling (only her enemies
  in the area save). The other 61 were declined again, each with the missing engine key named or the engine's own entry.
- Scenarios: a creature's question is answered with the token's name on the scene; a damage card is found by its message
  type; a placed copy whose official effect names an image of another game system gets a loadable one for the run.

## 0.8.9 — 2026-12-14 (beta)

Checked against DAS · Core 0.303.0 (suite and gates). 536 rules (474 played, 62 validated only). World of Warcraft is at
72%, Arcana Unleashed at 78%: neither is complete.

- World of Warcraft, first hand-written rules after the readings (26 entries offered to an engineer, 17 declined with the
  missing engine key named), eight played on DAS · Core 0.303.0: Fingers of Frost and Hot Streak (a spell's cold or fire
  damage sets resistance aside), Atonement (the blessing offered to the creature a slot's healing spell restores), Devouring
  Plague (the cleric regains what the necrotic roll takes), Shadowform (the form ends when the cleric is Incapacitated),
  Drunken Technique, the Multiattack of Alzzin the Wildshaper (two separate swap slots). Arcana Unleashed: Master
  Transmuter (Panacea ends Poisoned or Petrified). One more rule, Submerge of Ragnaros, is written and held by the pack's
  own check (it rebinds a reaction the engine reads): it is not loaded.
- Play harness: a question answered by its label compares the button's own text, not the text as shown (the style sheet
  shows the buttons in capitals, and a label with a lower-case letter was never found).

- World of Warcraft and Arcana Unleashed: the entries a first reading found incomplete were read again against the
  engine's source (Ruling R48, 199 entries); 31 more are closed (two blind readings). What a reader is told about the
  engine now describes eight more of its keys (Legendary Resistance, Undead Fortitude, Evasion, Regeneration, the two
  summoning keys, the heal on a kill, the weapon's damage added to an activity).

- World of Warcraft and Arcana Unleashed read against the engine for the first time (the engine view had no entry for
  either book: 221 and 89 open entries): 93 are closed as done by the engine or by the item's data (two blind readings),
  54 and 39. Arcana Unleashed is at 75%, World of Warcraft at 69%. No rule changes.

## 0.8.8 — 2026-12-14 (beta)

Checked against DAS · Core 0.303.0 (suite and gates). 528 rules (466 played, 62 validated only). Ravenloft: The Horrors
Within is at 82%, not complete.

- Ravenloft: The Horrors Within: the Multiattack of Wereraven and the Bite of Loup Garou (the curse a failed save gives a
  Humanoid, marked so it is not given twice), both played on DAS · Core 0.303.0.
- Ruling R57 (`npm run pipeline -- reopen-stale <BOOK>`): a record closed by a reading of an engine view that is no longer
  today's goes back to what it was and is read again. Wereraven's Multiattack had been closed on a view that did not show
  the plan the engine reads; with the plan in the view, a reader found the swap matches no item of the sheet. Vladeska
  Drakov's Multiattack was read again too and closed again.
- Ramya Vasavadan's Parry is closed (two blind readings): the view now gives the value of the term the engine's formula
  uses for that creature.
- Ravenloft: The Horrors Within: 65 entries a first reading had found incomplete were read again against the engine's
  source (Ruling R48, never run on this book before); ten are closed as done by the engine or by the item's data (two blind
  readings). The book is at 81%. No rule changes.
- What a reader is told about the engine's `blocksHealing` now includes the trait with no effect (the creature itself);
  `sharesSpace` and the Multiattack plan are described too.

## 0.8.7 — 2026-12-13 (beta)

Checked against DAS · Core 0.303.0 (suite and gates). 526 rules (464 played, 62 validated only). Released at the owner's
request with Ravenloft: The Horrors Within at 80%, not complete.

- Ravenloft: The Horrors Within: the Multiattack of Loup Garou, played on DAS · Core 0.303.0. Read live, the engine's
  plan named attacks that match no item of the sheet (the items carry a form tag in their names); the rule declares the
  plan by item identifier.
- Fifteen other Multiattack entries of the book are closed: the engine's plan, read live for each actor, holds everything
  the text gives (two blind readings).

- Correction to 0.8.6: the Multiattack rule of Relentless Nightmare is redundant. Read live, DAS · Core 0.303.0 already
  builds the same plan from the text (the item is linked, so its name is never compared); the rule changes nothing and is
  to be taken out. The six others are confirmed by the same live reading.

## 0.8.6 — 2026-12-13 (beta)

Checked against DAS · Core 0.303.0 (suite and gates). 525 rules (463 played, 62 validated only). Released at the owner's
request with Ravenloft: The Horrors Within at 77%, not complete.

- Ravenloft: The Horrors Within: seven Multiattack rules, each played on DAS · Core 0.303.0 with the official module's
  actors: Ebonbane, Cthulhu, Harkon Lukas, Inquisitor of the Mind Fire, Relentless Nightmare, Saidra d'Honaire and
  Strahd von Zarovich. Each declares the plan of the action (the attacks, and the action or spell one of them can be
  swapped for) where the engine's reading of the text misses the swap or cannot match the sheet's item names.
- The other sixteen Multiattack entries of the book that were still open were read against the engine's own reader: it
  reads all of each. They stay open in the registry until two readers close them.

## 0.8.5 — 2026-12-13 (beta)

Checked against DAS · Core 0.303.0 (suite and gates). 518 rules (456 played, 62 validated only). Released at the owner's
request with Ravenloft: The Horrors Within at 76%, not complete.

- The 31 plays recorded on 2026-12-13 (releases 0.8.2 to 0.8.4) stated DAS · Core 0.301.0 in the registry while the engine
  that ran was 0.303.0: the test server had the scripts of 0.303.0 and the manifest of 0.301.0, and the stamp reads the
  manifest. The manifest was corrected and the 31 scenarios were played again; all held and now state 0.303.0.

- Ravenloft: The Horrors Within: Protective Swarm (Strigoi) written again as an engineered rule and played on DAS · Core
  0.303.0: the cloud stays on the strigoi, and a creature it reaches, that walks in or that ends its turn inside makes the
  save again, at most once a turn.
- Runic Flare (Ebonbane), shipped validated in 0.8.4, is withdrawn: read again on 0.303.0, the item's data and the engine
  already do all of it.
- Twelve drafts of the book that waited in the review queue were withdrawn and read again on 0.303.0; six entries are
  closed as done by the engine (two blind readings).

## 0.8.4 — 2026-12-13 (beta)

Checked against DAS · Core 0.303.0 (suite and gates). 518 rules (455 played, 63 validated only). Released at the owner's
request with Ravenloft: The Horrors Within at 75%, not complete.

- A rule of a book that exists only as an official Foundry package and gives no page is now cited by its compendium
  document (package and document id) instead of being held for a person to supply a page (Ruling R56, after
  Darshyne/dnd5e-combat#357). Rules already written and held only for that reason are emitted.
- Ravenloft: The Horrors Within: fourteen more rules played on DAS · Core 0.303.0 with the official module's items.
  Thirteen are engineered: Divine Reaper, Beasts of Ill Omen, Wayfarer Spirit, Violent Leap (Mordenheim's Monster),
  Stinger and Tentacle (Carrion Stalker), Barbed Spear (Chakuna), Howling Wind and Aura of Violence (Gallows Speaker),
  Unearthly Bile (Greater Star Spawn Emissary), Chew (Gug), Soul Tattoo (Priest of Osybus) and Meltable (Waxwork).
  Madam Eva's Apocalyptic Visions, already shipped, is now played too.
- The item reread of the book on 0.303.0 found 39 more entries the engine already does by itself; they are closed.
- Written and held, not emitted: Blood Puppeteering (Necrichor), Transfer Harm (Bodytaker Plant) and the Sunlight
  Hypersensitivity of the Vampire Nosferatu and of the Vampire Mind Flayer: each would change what the engine reads.
- What is left of the book mostly needs an engine capability (Darshyne/dnd5e-combat#434).

## 0.8.3 — 2026-12-13 (beta)

Checked against DAS · Core 0.303.0 (suite and gates). 501 rules (441 played, 60 validated only). Released at the owner's
request with Forge of the Artificer at 81%, not complete.

- Eberron: Forge of the Artificer: seven engineered rules, each played on DAS · Core 0.303.0 with the official module's
  items: Mark of Sentinel (the reaction that takes the blow and trades places), Improved Defender, Ingenious Movement,
  Lethargy Resilience (Khoravar), Primal Fear (Dreaming Dark Mindkiller), Words of Reason (Sivis Scribe) and Aberrant
  Strike (Tarkanan Marauder). Four of them replace drafts that waited in the review queue (Ruling R53).
- Smackback (Daask Bruiser) is written and gated but not emitted: it rewrites what the engine reads from the item.
- Twenty-nine other entries of the book were read again on 0.303.0 and declined: they need an engine capability
  (Darshyne/dnd5e-combat#432).

## 0.8.2 — 2026-12-13 (beta)

Checked against DAS · Core 0.303.0 (suite and gates). 494 rules (434 played, 60 validated only). Released at the owner's
request with Heroes of Faerûn at 73%, not complete.

- Forgotten Realms: Heroes of Faerûn: ten drafted rules that waited in the review queue were withdrawn (Ruling R53) and
  written again as engineered rules with hand-written scenarios. Nine were played on DAS · Core 0.303.0: Spellfire Adept,
  Strike Fear, Doomtide, Spellfire Storm, Sylune's Viper, Wardaway, Dirge, Elminster's Effulgent Spheres, Cacophonic
  Shield (its Shielded effect is put on by the caster with the card's button). Frozen Haunt is written and gated but
  did not hold in play, so it ships nothing (Darshyne/dnd5e-combat#430).
- Heroes of Faerûn: item reread on DAS · Core 0.303.0 (the Bladesinger's Extra Attack is the engine's).

## 0.8.1 — 2026-12-13 (beta)

Checked against DAS · Core 0.303.0 (suite and gates). No rule added or changed: the module registers the same 486 rules as
0.8.0, and nothing was played again on 0.303.0. Released at the owner's request with the Player's Handbook (2024) at 91%,
not complete.

- Pipeline, Ruling R55 (owner's decision, 2026-12-13): a rulebook item with no text of its own (a row of a table: plain
  weapons, armor, gear) and a matched official item is `data`, and a species described by its traits is `none`; both
  were counted open and could never close. `triage --no-text` applies it alone. 151 items and 149 species shells over
  24 books; textless features and items only an importer has stay `unverifiable`.
- Player's Handbook (2024): item reread, source reading and blind second reading on DAS · Core 0.303.0.

## 0.8.0 — 2026-12-12 (beta)

Checked against DAS · Core 0.302.0 and 0.303.0 (suite and gates on both; the plays were recorded on 0.302.0 and earlier).

- Two more languages, from contributors: Brazilian Portuguese (#3) and French (#4). The fallback title of Green-Flame
  Blade's leap question is now a localized string, and a test checks that every declared language has every key of
  `lang/en.json` with the same placeholders. Three Booming Blade strings the pack no longer uses were left out of both.
- Xanathar's Guide to Everything, Power Word Pain and Negative Energy Flood withdrawn from the pack: DAS · Core ships its
  own rules under `power-word-pain` and `negative-energy-flood` (checked against 0.302.0), and by Ruling R50 the pack
  registers nothing under an identifier the engine has rules for (the maintainer's answer on issue #333). Both records
  keep only the verdict `core` (by rule); Power Word Pain is no longer a legacy rule (22 remain), and the engineered rule
  of Negative Energy Flood, which the unique gate had stopped from shipping, goes with its play scenario. 486 rules.
- Checked against DAS · Core 0.302.0, which moved its scripts into domain folders: the pipeline and the contract
  tests now find an engine file by its layer and its file name (`tools/pipeline/engine-paths.mjs`), in either layout.
- Tasha's Cauldron of Everything, Fire Rune and Stone Rune played as rules for the inscribed item (R54): their two
  drafted rules, written under the feature's own identifier, were withdrawn (R53) and engineered again.
- Monster Manual (2025), Gnoll Pack Lord's Rampage played (offered on a blow to a foe already Bloodied; Bonus Action,
  one daily use, half its Speed of movement). Ravenloft: two more records counted as automated by DAS · Core.
- Arcana Unleashed, Illusory Dragon played: the illusion is moved up to 60 ft on the caster's turn for a Bonus Action.
- Arcana Unleashed, triage pre-pass run again now that its records have identifiers: 33 more records are counted as
  automated by DAS · Core 0.301.0.
- Arcana Unleashed, first two rules played: Mage's Manacle (the bind only reaches a Large or smaller creature that is
  Grappled or Incapacitated) and Tramontane Armor (a failed tendril save pulls the creature toward the wearer; a rule
  for the enchanted armor, R54). The book's inventory was run again: 65 records whose official item stores no
  identifier are now named by their own name.
- Tasha's Cauldron of Everything, five more rules played: Moon Sickle +1 and +2 (the rule the +3 already had), Cloud
  Rune (a rule for the item the rune is inscribed on, R54), Heart-Weaver's Primer and Rebuke of the Talisman (their
  rules were right; their scenarios misread the engine's line and the foe's hit points).
- Tasha's Cauldron of Everything, three more infusions as rules for the infused item (R54), each played on an item
  infused through dnd5e's own method: Radiant Weapon, Repulsion Shield, Armor of Magical Strength.
- Pipeline: a rule can be written for the items its item enchants (`rule.enchanted: true`, Ruling R54): it is registered
  under `<identifier>-enchanted`, where the engine reads what an enchantment brings. Tasha's Mind Sharpener is the first:
  played on an armor infused through dnd5e's own method (7 checks). Three stale scenario files of held rules removed.
- Tasha's Cauldron of Everything: Chalice (Starry Form) and Protective Verses played. Their plays had failed on the
  runner's side: with many creatures to choose from, the engine asks with a list, not buttons. The runner now answers
  a question by its option's label in either form (`answerLabel`).
- Tasha's Cauldron of Everything, two more engineered rules, each played on the test world: Pact of the Talisman,
  Protection of the Talisman.
- Tasha's Cauldron of Everything, four more engineered rules, each played on the test world: Guardian Emblem,
  Nature's Mantle, Planecaller's Codex, Shadowfell Shard.
- Tasha's Cauldron of Everything, six more engineered rules, each played on the test world: Song of Victory,
  Awakened Spellbook, Manifest Mind, Moon Sickle +3 (its d4 on healing spells), Rhythm-Maker's Drum +3 (a data fix:
  the official effect carried +1), Astromancy Archive.
- Tasha's Cauldron of Everything, ten more engineered rules, each played on the test world: Tokens of the Departed,
  Psi-Bolstered Knack, Homing Strikes, Magical Guidance, Tentacle of the Deeps, Grasping Tentacles, Genie's Wrath,
  Elemental Gift, Limited Wish, Song of Defense.
- Tasha's Cauldron of Everything, six more engineered rules, each played on the test world: Visage of the Astral
  Self, Living Legend, Mortal Bulwark, Aura of the Sentinel, Favored Foe, Writhing Tide.
- Tasha's Cauldron of Everything, seven more engineered rules, each played on the test world: Fungal Body,
  Symbiotic Entity, Fungal Infestation, Dragon (Starry Form), Blazing Revival, Psionic Strike, Psi-Powered Leap, then
  Protective Field, Giant's Might and Runic Shield.
- Tasha's Cauldron of Everything, five more engineered rules, each played on the test world: Animating Performance,
  Silver Tongue (a data fix giving the passive effect its floor of 10), Embodiment of the Law, Emboldening Bond,
  Steps of Night.
- A feature printed in two editions under one identifier: the rule written for the second printing is now registered
  under `<book>-<identifier>` and bound to that printing's official item, which then meets its own rule and no longer the
  other printing's (items brought in by an importer keep the shared identifier; README, Known limitations).
- Tasha's Cauldron of Everything, nine such rules played on the test world with the corrected lending: Chemical Mastery,
  Alchemical Savant, Eldritch Cannon, Arcane Firearm, Steel Defender, Bulwark of Force, Glorious Defense, Bladesong,
  Homunculus Servant, then Arcane Jolt and Hand of Harm (its Ki payment named as dnd5e names the feature). Warping
  Implosion is written and not yet played; Flash of Genius and Repulsion Shield were taken back out (the official
  items do not carry what those rules need). Earlier: The five plays recorded for them on
  2026-12-08 were withdrawn the same day: the scenario runner lent the item without its compendium source, so the engine
  met the other printing's rule and the plays proved nothing about these. The runner now lends an item with its source.
- Tasha's Cauldron of Everything, four engineered rules outside the bestiary, each played on the test world: Gunner
  (feat), and Form of the Beast, Bestial Soul and Call the Hunt (Path of the Beast).
- Tasha's Cauldron of Everything, the first four engineered monster rules, each played on the test world: Charge (Beast
  of the Land), Irrepressible Dance (dancing item), Deflect Attack (steel defender) and Fiery Teleportation (wildfire
  spirit). They act on the activity dnd5e builds for the module's pre-activities items (`dnd5eactivity000`).
- World of Warcraft: Spellfreeze Breath of the blue dragonflight whelp, the drake's played rule on the whelp's own item,
  played on the test world.
- World of Warcraft, five more engineered monster rules, each played on the test world: Spellfreeze Breath (blue
  dragonflight drake), Dream Banishment (nightmare-corrupted green dragon), Master of Flames (Ragnaros), Screams of the
  Past (Springvale's specter) and Spirit Wolf Strike (Thrall).
- World of Warcraft, six more engineered monster rules, each played on the test world: Agile Movement (Illidan
  Stormrage), Master of Frost (Jaina Proudmoore), Curse of Fatigue (Krik'thir the Gatewatcher), Defile (Lich King
  Arthas), Draining Whispers (n'raqi faceless general) and Magma Blast (Ragnaros).
- World of Warcraft, seven more engineered monster rules, each played on the test world: Aura of Desecration (Commander
  Springvale), Scimitar (Edwin VanCleef), Drink Magic and Smell Magic (felhound), Sticky Net (Gelihast), Dream
  Banishment (green dragonflight dragon) and Aura of Loyalty (Houndmaster Loksey). Leech Poison (Hadronox) is written
  and held (engine-rebinding).
- World of Warcraft, nine engineered monster rules, each played on the test world: Caustic Bile and Song of Ny'alotha
  (Aku'mai), Void Stealth (Alleria Windrunner), Anti-Spell Field (anti-spell tome), Odo's Blinding Shadows and
  Rethilgore's Soul Drain (Baron Silverlaine), Growl (bear form), Pyroclastic Eruption (black dragonflight dragon) and
  Spellfreeze Breath (blue dragonflight dragon). Submerge (Anub'arak) is written and held (engine-rebinding).
- Ravenloft, two more engineered monster rules, each played on the test world: Beak (wereraven: the curse only on a
  humanoid, a day's immunity after a passed save) and Mind Swap (Yithian: only a humanoid is held, the stun waits for the
  hold to end, a host at 0 Hit Points is freed).
- Six rules corrected after an independent second check of the thirteen once marked unsure (each replayed):
  Mass Polymorph (Xanathar) now lets the caster declare a friendly target willing, which fails with no roll, so a willing
  creature's roll can no longer end the spell (a fourth check plays it). The note to the table of five others now names
  a limit it did not: Alchemical Savant (a spell whose damage type the caster picks gets the bonus whatever the pick),
  Zhentarim Tactics (a melee weapon thrown from 5 feet opens the window too), Aura of the Guardian (damage that no
  attack or save resolution deals is not offered), Magic-User's Nemesis (a foiled spell is not spent) and Immolation
  (the importer item rolls 8d6 and 4d6 at the cast).
- World of Warcraft (official module 1.1.0): first live plays, six monster rules hold (Spirit Gale, Intercept, Fel
  Rush, Whirlwind Maul, Nature's Fury on the ancient of war and on Old Ironbark). The generated scenarios now raise a
  frail target's maximum for the run and no longer count the system's Bloodied status as the rule's effect. README: a "Ready in play" table for the official Foundry modules, counted on the registry's records.
- 2024 Player's Handbook, five engineered rules against the official items, each played on the test world: Battle Magic
  (a Bonus Action weapon attack offered after an action spell), Tandem Footwork (the die offered and added at the bard's
  Initiative), Unbreakable Majesty (the attacker's save decides whether its hit misses), Improved Duplicity (Advantage
  with the illusion beside the target, the cleric away) and Magic Jar (the caster's body: no Reactions, Speed 0).
- 2024 Player's Handbook, three more engineered rules, each played on the test world: Leomund's Tiny Hut, Rage of the Gods
  and Warping Implosion (the area laid on the sorcerer's space, a failed save drawn toward it, the 120-foot teleport).
- 2024 Player's Handbook, four more engineered rules, each played on the test world: Spell Thief, Tides of Chaos
  (Advantage taken before the bearer's own attack; the use back after a spell cast with a slot), Bend Luck and Expert
  Divination.
- Adventures in Faerûn, nine monster rules played: Tail (Biha Babir), Determined Survivor (cultist of Bane), Culling Aura
  (Dead Three scion), Drow Hand Crossbow (drow of Lolth), Tyrant's Blade (Karas Chembryl), Inspiring Presence (Queen
  Forfallen), Time-Warping Breath (spirit dragon wyrmling), Disrupt Life (Valindra Shadowmantle), Stinger (werewyvern).
- Alchemical Savant (Forge of the Artificer) corrected: a spell whose damage lists several of acid, fire and poison
  (Chromatic Orb) got the bonus once per listed type; it now gets it once. Replayed with a third check for that case.
- Aura of the Guardian and Magic-User's Nemesis (Xanathar): the note to the table now says that a hostile creature is
  not shielded, and that a spell cast by a non-hostile creature opens no window. Replayed.
- Hooves (nimblewright steed, Adventures in Faerûn) bars the item's separate damage activity again: used by hand at a
  designated foe, the engine's warning was seen in play (five checks).
- Aligned with the official modules now installed: Heroes of Faerûn 2.1.1 and Tasha's Cauldron of Everything 4.1.1
  (item fingerprints refreshed). Two unplayed Heroes of Faerûn drafts were withdrawn, Eventide's Splendor and Moon's
  Inspiration: the effects they named are no longer in the module's items.
- Heroes of Faerûn, four more played: Boon of the Bright Sun (the presence ends when its bearer is Incapacitated),
  Dragonscarred (the frightening save offered for a Bonus Action after the bearer deals damage), Rallying Surge (the
  ally's attack paid with its Reaction) and Bloodthirst (the jump must land within 5 feet of a creature).
- Adventures in Faerûn, three more played: Stoke Paranoia (Zlan, the charm ends when Zlan drops to 0), Cursed Blade
  (cultist of Bhaal, Advantage against a wounded foe) and Hooves (nimblewright steed, the extra die and Prone after a
  20-foot run). The Hooves rule no longer claims to bar the item's separate damage activity: that refusal was not seen.
- Dungeon Master's Guide, eight item rules played: Axe of the Dwarvish Lords, Book of Exalted Deeds, Dark Shard Amulet,
  Potion of Fire Breath, Quaal's Feather Token (Whip), Sphere of Annihilation, Tome of the Stilled Tongue, Wave.
- Forge of the Artificer, Mind Curse (Dreaming Dark infiltrator) played, four checks: the cursed creature attacks the
  infiltrator with Disadvantage, nobody else. Its rule named the feature by its plain identifier, which a ruled monster feature
  no longer answers to; the gate that catches this now also reads the attacker-specific conditions.
- Xanathar's Guide, Second Chance played, three checks (the attacker rerolls, one use spent), and Warding Maneuver played,
  four checks (a d8 on the AC against that blow, half damage when it still lands). Both scenarios now wait for the blow to be
  resolved before reading it.
- Monster Manual, Steal Body (intellect devourer) played, three checks: only an incapacitated Small or Medium humanoid or
  beast at 10 hit points or fewer makes the save. Xanathar's Guide, Dwarven Fortitude played, three checks, with a player
  character as caster (an NPC spends no Hit Die): the heal takes the Dodge action and the turn's action.
- **Corrected**, Monster Manual: Sleep Breath of the young and the ancient brass dragon. Their rules kept awake a creature
  that failed the second save by exactly 1: the rulebook has no such margin (its two failures are two successive saves). The
  margin is gone, both were played again; the ancient dragon's ten minutes and the wake by a neighbour are unchanged.
- Monster Manual, Animal Spirit (animal lord) played, seven checks: its Advantage against the marked prey named the item by
  the identifier of its data (the case the new `unique` check refuses); it names the bound one now.
- Four more engineered rules played after their scenarios were repaired (hit points written above a creature's maximum were
  cut at the next damage, and the cut read as damage): Monster Manual: Vortex (invisible stalker), Cataclysmic Event (elemental
  cataclysm); Ravenloft: Deadly Contraption; Xanathar: Flames of Phlegethos. Cataclysmic Event's rule now only ends the Freezing
  Waves speed loss with the victim's turn: the escape check it also declared is read by the engine from the item itself.
- Gate `unique`: a rule whose conditions name an item by the identifier of its data, when a rule of the same creature binds
  that item to another identifier, is refused (the condition would never match). It found Injecting Claw (red slaad), whose
  "not already cursed by this claw" clause was dead: the rule now names the bound identifier and was played again; its third
  check now reads whether the curse was written a second time.
- Monster Manual, Witch Strike (arch-hag) played: its rule named the hag's curses by their plain identifiers, and a feature
  that has a rule in this pack answers to its book-scoped one (`xmm-arch-hag-tongue-twister`); the rule now accepts both.
- Eight more engineered rules that had been set aside, each now played on the test world after their scenarios were repaired
  the same way: Monster Manual: Decay, Elemental Claw, Rampage, Drop (piercer), Veil of Shadow; Xanathar: Hexblade's Curse;
  Ravenloft: Syringe; Forge of the Artificer: Intensify Poison. Scenario library: `use` takes `rollDamage`.
- Heroes of Faerûn, seven more engineered rules, each played on the test world: Boon of Bloodshed, Boon of Fortune's Favor,
  Boon of the Soul Drinker, Purple Dragon Commandant, Elemental Rebuke, Fortifying Soul and Spellfire Flare. They had been
  written earlier and set aside because their scenarios did not hold; the rules were right, the scenarios were not (hit points
  changed through a token's delta start no Bloodied or drop-to-0 moment; a healing roll never asked for; hit points set above
  the maximum; a once-per-turn use is spent only in combat; a cover module of the world removing a hand-set cover condition).
- Play evidence: a stamp now states the engine version of the manifest the server serves, not the one the page was started
  with (after the engine's files are replaced without a server restart, the page keeps naming the version before). The 130
  plays recorded on 2026-12-07 ran on 0.301.0 (every engine script on the test world compared with the release) and said
  0.297.1: their `evidence.played.core` is corrected. Earlier plays are left as recorded.
- Scenario library: `hpThroughActor` changes hit points through the actor's own update. Validator: a condition may read
  Bloodied with `source.hasStatus` / `target.hasStatus`, as the engine's own text reader writes it.
- Heroes of Faerûn, ten engineered rules for its feats, each played on the test world: Boon of Poison Mastery, Boon of
  Revelry, Boon of Terror, Boon of the Furious Storm, Genie Magic, Harper Teamwork, Lordly Resolve, Purple Dragon Rook,
  Spellfire Spark and Tyro of the Gauntlet.
- Heroes of Faerûn, seven more engineered rules, each played on the test world: Order's Resilience, Zhentarim Tactics,
  Mind Magic, Shared Resilience, Inspiring Commander, Alustriel's Mooncloak, Elminster's Elusion and Frigid Explorer.
- 2025 Monster Manual, six engineered rules for monster features, each played on the test world: Giggling Magic (adult
  and ancient copper dragon), Avalanche Slam (galeb duhr), Tentacles (giant octopus) and Faerie Dust (pixie and pixie
  wonderbringer).
- 2025 Monster Manual, seven more engineered rules for monster features, each played: Fear of Fire (yeti and abominable
  yeti), Smother (animated rug of smothering), Lightning Blade (balor), Attach (cloaker), Bite (worg) and Sleep Breath
  (young brass dragon).
- 2025 Monster Manual, four more engineered rules for monster features, each played: Blazing Light (adult brass dragon),
  Portent (cyclops oracle), Crush (darkmantle) and Incite Rampage (gnoll pack lord).
- 2025 Monster Manual, five more engineered rules for monster features, each played: Life-Draining Root (gulthias blight),
  Invitation (haunting revenant), Hook (hook horror), Living Shadow (juvenile shadow dragon) and Fling (kraken).
- 2025 Monster Manual, five more engineered rules for monster features, each played: Injecting Claw (red slaad), Vow of
  Revenge (revenant), Fiendish Blood (sahuagin baron), Bite (vampire) and Absorb Body (violet fungus necrohulk).
- Eberron: Forge of the Artificer, twenty-two engineered rules against the official items (feats, artificer features,
  magic items and monster features), each played on the test world: Aberrant Dragonmark, Greater Mark of Warding,
  Spell-Storing Item, Soul of Artifice, Flash of Genius, Chemical Mastery, Alchemical Savant, Arcane Firearm,
  Adventurer's Atlas, Repulsion Shield, Battering Mace, Arcane Whip, Thunderbolt, Crooked Staff, Inquisitive Eye,
  Spontaneous Barrier, Lightning Cage, Longsword, Deflect Attack, Mark of Tharashk, Lunar Wisp and Spur Beast.
- Ravenloft: The Horrors Within, twelve engineered rules for monster features against the official items, each played on
  the test world: Hand of Fate, Smother, Warp, Overhanging Branches, Headless Wail, Bolster Allies, Curse of the All-Seeing
  Eye, Metabolic Control, Trapped Ground, Illusory Disguise, Silver Sword Cane and Suction Burst.
- Xanathar's Guide to Everything, twenty-four more engineered rules against the DDB Importer items, each played on the
  test world: Arcane Shot, Ever-Ready Shot, Magic Arrow, Hold the Line, Ferocious Charger, Unwavering Mark, Saint of Forge
  and Fire, Soul of the Forge, Aura of the Guardian, Distant Strike, Magic-User's Nemesis, One with the Blade, Planar
  Warrior, Protective Spirit, Sharpen the Blade, Spectral Defense, Tireless Spirit, Accursed Specter, Durable Magic,
  Skirmisher, Superior Mobility, Power Surge, Life Transference and Transmute Rock.
- Xanathar's Guide to Everything, six engineered rules for feats and subclass features, written against the DDB Importer
  item and each played: Bountiful Luck, Dragon Fear, Dragon Hide, Ancestral Protectors (Path of the Ancestral Guardian),
  Blade Flourish and Master's Flourish (College of Swords).
- 2024 Player's Handbook, one engineered rule for a summoned creature, played: Beast's Strike (Beast of the Land), whose
  charge knocks Prone only a target of Large size or smaller.
- 2025 Monster Manual, two more engineered rules for monster features, each played: Whelm (water elemental) and Sleep
  Breath (ancient brass dragon).
- Three monster records recorded as played on 2026-12-07 return to their queued state: Cold Gale (ancient silver dragon),
  Ink Cloud (giant octopus) and Inferno Blast (salamander inferno master). The generator never emitted their rules (the
  engine already does the first two; the third changes the engine's reading and waits for a person), so their scenarios
  ran without the rule and proved nothing. No release carried them.
- Scenario library: a combat now starts on the first creature's turn (an initiative set after the start left the turn on
  whichever creature had it).
- Aligned with DAS · Core 0.301.0: the new `sunlight` field of a light is named as not admitted.
- Aligned with DAS · Core 0.300.1 (Arcana Unleashed automated in the engine). By Ruling R50 seven rules are withdrawn
  whole, the engine now shipping an entry under their identifier that covers what the pack's did: Catnap, Inflict Doubt,
  Uncertain Footing, Grasping Shot, Hypnotic Presence, Bellows of Strangulation (none of them shipped yet) and Enervation
  (shipped, played). Their records keep only the verdict `core`. Beguiling Shot is withdrawn the same way (the official item's effect already ends at
  its source's turn start). Two more identifiers are now the engine's and are held by the `unique` gate meanwhile:
  Negative Energy Flood (the pack's rule says something the engine's entry does not, asked upstream; it no longer
  ships) and Power Word Pain (a legacy rule).
- Pipeline: the ten new trigger moments of DAS · Core 0.300.x have their definitions; its new step, declaration, aura and
  ward fields are named as not admitted, each with why.
- Bladesong (Heroes of Faerûn): the song ends when its wizard puts on armor or is Incapacitated. Played.
- Aligned with DAS · Core 0.298.0. Booming Blade is withdrawn from the pack: the engine now ships its own rule for it
  (identifier `booming-blade`: on a hit, the target takes thunder damage if it then moves of its own accord), and by
  Ruling R50 the pack registers and handles nothing under an identifier the engine has rules for. Its record keeps only the
  verdict `core`, it is no longer a legacy rule (23 remain), and `scripts/blade-cantrips.mjs` no longer touches the spell
  (no sheathing effect, no movement, turn or world-time hook); its three language strings are gone. Green-Flame Blade is
  handled exactly as before. A world on a DAS · Core older than 0.298.0 loses the pack's Booming Blade handling: the spell
  is left as the imported item gives it. 201 rules.
- Pipeline: the engine's new trigger moment `movesWillingly` (the bearer of an effect has moved of its own accord, all
  moves added up, at least a given distance while carrying it; pushed, pulled, carried or teleported does not count) has
  its definition for drafters and reviewers, so the batch commands run again on DAS · Core 0.298.0. The fifteen condition
  facts the engine now lists in its catalogue (light levels, `target.allied`, `target.atZero`, `combat.firstRound`,
  `spell.castLevelAtLeast` and others) and the declaration fields `distance` and `fromMark` are named as not a drafter's,
  each with why; no drafter word changes.

- Shadow Blade: for a caster whose melee weapons are spellcasting foci (the 2024 Bladesinger's Training in War and Song),
  the conjured blade is marked as a focus too, so a spell with Somatic and Material components can be cast with it in
  hand. Played on a test world by script.
- Pipeline, Ruling R53: `npm run pipeline -- withdraw <key> --by engineer-<name>` takes away a drafted rule that waits in
  the review queue, so that the entry can be written again as an engineered rule proven by a recorded play. Nothing is
  accepted by it: the withdrawn rule ships nothing.
- Pipeline (Ruling R52): a book with no Foundry package (Xanathar's) can have engineered rules, written for its DDB Importer
  items and played with the item lent from DDB Importer's world compendium; data fixes and monster features stay out.
- Pipeline: `npm run pipeline -- uncover <BOOK>` lists in `rule.uncovered`, with one fixed reason, an origin that was
  matched after a rule was written (a dump added later); the rule's gates, review and play are stale at once, as for any
  edit. DDB Importer's class compendium is now read: 154 of Xanathar's 228 features have a D&D Beyond item.
- Shadow Blade: a blade conjured while one of the caster's own effects has enchanted all its other weapons (the
  Bladesinger's Bladesong, whose Bladework lets a weapon use Intelligence) now receives the same enchantment, and loses it
  when that effect ends. Played on a test world by script, not from a sheet.
- Pipeline: an official item that stores an empty identifier no longer names its entry (it could never be ruled): the
  DDB Importer identifier or the slug of the name does, and `sources` bind the official document; monster features unchanged.
- Pipeline: Plutonium is read as the third origin from a per-book dump (`plutonium.<book>.json`, written by a data-only
  import outside the repository); a book without one stays `unchecked`, its ambiguous matches are settled with `resolve`.
- Selector fixtures for DAS · Core (`fixtures/selectors/`): twelve 2024 Player's Handbook spells as the official module
  and DDB Importer bring them, with the id each role selector must resolve to on each. Ids and data only, no text.
  They follow the maintainer's full grammar: words for ability, damage type and attack, rank last, `/effect` for the
  effect an activity applies (136 selectors per origin).
- Selector fixtures, second batch (asked by the Core's maintainer on its issue #315): eight Player's Handbook items, twelve
  Monster Manual creature features and twelve Dungeon Master's Guide magic items, each on both origins, in one pair of
  files per book (`<origin>.<book>.json`, with a `book` key). 429 selectors per origin in all. Feats and class features
  are not there: DDB Importer brings them only with an imported character.
- Selector fixtures, third batch: fourteen feats and twenty-three class and subclass features of the Player's Handbook, as
  the official module and Plutonium (5etools data) bring them, in a pair of files of their own (`part` key). 307 selectors
  per origin. An effect Plutonium leaves without an id until creation carries a placeholder.
- Pipeline: inventory reads the three books that exist only as an official Foundry package (Ravenloft: The Horrors
  Within, Arcana Unleashed, World of Warcraft) from the package's own documents, without the 5etools dataset (Ruling R51).
- Checked against DAS · Core 0.297.1: the engine reads the 1,404 swept entries exactly as 0.296.0 did; no rule changes.
- New test: the engine's item verdict (on its main after 0.297.1) and the pack's own comparison with the engine's reading
  agree; what the pack registers has no key the verdict calls redundant.
- Tasha's Cauldron of Everything, Heroes of Faerûn and Adventures in Faerûn read against DAS · Core 0.297.1 (two blind
  readers for every "already covered"): 58 entries need no pack rule (the engine, the item's data, or nothing to
  automate), 385 are recorded with what the text asks beyond the engine. The stale rereads of the 2024 books were read again.
- Rules drafted for the six books with an official Foundry module that still had open entries (Tasha's, Heroes of
  Faerûn, Adventures in Faerûn, Forge of the Artificer, Player's Handbook 2024, Monster Manual 2025): 83 drafted, 21
  shipped after a blind review agreed (134 rules now, the new ones validated by the engine's own checker, not yet played),
  the others held for a person. 573 more entries are recorded as not sayable with today's rule vocabulary.
- Three books that exist only as official Foundry packages are now in the pipeline, read from the packages' own
  documents: Ravenloft: The Horrors Within, Arcana Unleashed and World of Warcraft (1,996 entries). Triaged by reader
  agents, 61 rules drafted, 18 shipped after a blind review agreed (152 rules now; the new ones are validated by the
  engine's checker and not played). A rule whose record has no page is held, never emitted.

## 0.7.0 — 2026-11-30 (beta)

- **Fix:** Booming Blade and Green-Flame Blade no longer read Foundry's deprecated `teleport` update option, which logged a
  compatibility warning at every token move (reported on dnd5e-combat issue #295). They read the movement Foundry records.
- 113 rules from 11 rulebooks (0.6.0 had 24): 94 played in a running world, 19 validated by the engine. The README lists each
  one with its status.
- Pipeline rule agreed with the maintainer of DAS · Core (his answer on issue #243): the pack registers nothing under an
  identifier the engine ships rule keys for or handles in code. An engine entry that only repairs an item's data
  (`dataFixes`, `spellFixes`) no longer blocks a pack rule for that item, and a pack rule under an engine identifier may
  never carry those two keys. No shipped rule changes.
- Aligned with DAS · Core 0.296.0. Zone of Truth and Control Water are withdrawn from the pack: since DAS · Core 0.295.0 the
  engine itself replays their save on entering the area and on each turn, under the same identifiers, and a pack rule there
  would patch the engine's own entry. On an older DAS · Core these two spells are no longer helped by the pack (Zone of Truth
  was a validated rule, never played; Control Water was held for review and never registered). 113 rules.
- A rule can now bind one creature's feature even when many creatures share its item id (an `<actor id>.<item id>` source,
  which DAS · Core now accepts); on an older DAS · Core those rules are not registered and the console says how many. No
  rule of this kind ships yet.
- Rulebook pipeline (`docs/PIPELINE.md`): one registry record per rulebook entry in `registry/<book>.json`, with commands for
  inventory, triage (by rule, in batches for reader agents, ingest of their results), gates and generation of the book
  modules; no rulebook text is stored, only names, pages, identifiers and SHA-256 fingerprints. CI runs the tests, the gates and
  the generated-file checks against the latest DAS · Core release. First run: the 391 spells of the 2024 Player's Handbook
  (`docs/pilot-xphb-spells.md`); the 24 shipped rules register exactly what they did.
- Rulebook pipeline, every kind of entry: inventory for feats, options, class and subclass features, species, backgrounds,
  items and monsters (one record per stat-block feature); `npm run resolve` to settle an ambiguous match by hand; reprints
  of an official item in another official package are recorded and checked; batches for readers come with a structure
  file written outside the repository. Six 2024-era rulebooks are inventoried — 4,892 entries, see
  `docs/coverage-5e24.md`; nothing new is registered by the module.
- Triage of the six 2024-era rulebooks by reader agents (76 batches): of 4,892 entries, 1,298 need a rule that is not written
  yet, 1,252 are carried by the item's own data, 1,298 have nothing to automate in combat, 233 wait for a person. Every
  other book of the catalogue is inventoried and triaged by rule: 39 books, 19,143 entries, see `docs/coverage.md`. Fourteen
  of the 24 shipped rules now have their ids checked against the imported item and are `gated`.
- README: three official Foundry sourcebooks the rulebook catalogue does not contain are in the table of official modules:
  Ravenloft: The Horrors Within (RHW), Arcana Unleashed (AU) and Dungeons & Dragons: World of Warcraft (WOW). Each is
  measured from the module's own compendia and counted like any other book; species traits are a part of their own (RHW,
  WOW). The four official adventures are named as outside the scope of the tables (`docs/foundry-modules.json`).
- Life Sense and Ghostly Gaze are no longer "pending": DAS · Core 0.287.0 knows the `sense` key, the contract tests pass
  against Core 0.288.0, and both had been played on hand-made features (GM client). The README says which Core they need.
- README: monsters are in the progress bars again, measured feature by feature (a monster counts when DAS · Core leaves
  none of its features open); the counts are in `docs/books.json`.
- README made lighter: the list of every rule, book by book, is now `docs/RULES.md` (generated), and what the GM's client
  does on a player's behalf is `docs/GM-CLIENT.md`. Nothing was removed.

## 0.6.0 — 2026-11-20 (beta)

First version with an installable manifest. 0.5.0 was never released: what was written under that number is here.

What was played and what was not, as in the README: 14 rules were played in a running world, on the GM's client only
(Shadow Blade, Booming Blade, Green-Flame Blade, Frostbite, Lightning Lure, Tasha's Mind Whip, Tasha's Caustic Brew,
Raulothim's Psychic Lance, Psychic Scream, Earth Tremor, Otto's Irresistible Dance (2014), Psychic Veil, Inspiring Smite,
Dreadful Strikes); 8 are only validated by the engine's validator (Zephyr Strike, Holy Weapon, Pyrotechnics, Snare, Watery
Sphere, Power Word Pain, Wall of Light, Incite Greed); 2 are pending, neither validated nor played, and need a DAS · Core
that is not released yet (Life Sense, Ghostly Gaze). Nothing was played from a player's client.

- Installation by manifest URL: `module.json` carries `manifest` and `download`; `./build.sh` leaves the zip and the
  manifest to upload in `releases/` (GitHub issue #1).
- No rulebook text: the comments and the hint of the Booming Blade effect describe what the module does, in its own words.
- README: overall progress bars, and for each rulebook one bar per part (spells, features, feats, options, items, monsters).
- Reorganization by source book, with no change to what is registered with DAS · Core (same identifiers, same entries:
  `tests/registration.test.mjs`):
  - one module per book in `scripts/rules/books/<code>.mjs` (XGE, TCE, FTD, AI, PHB, XPHB, MPMM), each rule with its book,
    page, kind, status and where it is handled; `scripts/rules/index.mjs` builds the registered table from them. The former
    `scripts/rules/spells.mjs`, `senses.mjs` and `features.mjs` are gone. The scripts of the rules handled in code did not move.
  - `docs/books.json` (entries per official rulebook and what DAS · Core covers: counts only) and
    `docs/foundry-modules.json` (official Foundry VTT packages); `npm run books` (`tools/books-progress.mjs`) writes the
    README's "Progress by rulebook" — books published as an official Foundry module, then the others — and its list of
    rules by book. A test fails when the README is stale.
  - README: the list of rules now also shows the class features and the senses, which were registered but not listed. A
    third status, "pending", for the two senses: written, not validated by the tests here, not played.
  - Book codes are those of the catalogue: PHB is the Player's Handbook of 2014, XPHB that of 2024.
- Subclass features where DAS · Core plays the rule only in part (`scripts/rules/books/xphb.mjs`), from the Player's Handbook 2024:
  - Psychic Veil (Soulknife 13, p.135): a missed attack no longer drops the invisibility; an attack that hits and deals damage
    still does (`scripts/psychic-veil.mjs`). Played live.
  - Dreadful Strikes (Fey Wanderer 3, p.124): the extra Psychic die is once per turn for each target, not once per turn for the
    ranger (`scripts/dreadful-strikes.mjs`). Played live.
  - Inspiring Smite (Oath of Glory 3, p.114): the Temporary Hit Points are divided as the paladin likes (`choose`). Played live:
    the "divide" window opens after the creatures are ticked, and the split entered (1 and 7 of 8) is the one applied.
- World diagnostic: Plutonium is declared to DAS · Core as an item importer (`scripts/importers.mjs`), so the diagnostic
  lists Plutonium items whose rule cites ids they do not have and can replace them with the official item. Needs a DAS · Core
  with `api.diagnostic.registerImporter` (dnd5e-combat pull request 133, not released yet); nothing happens on an older one.
- Senses from other books, on the engine's generic `sense` block (`scripts/rules/books/mpmm.mjs`, `xge.mjs`): Life Sense (MPMM p.250,
  MTF p.246) and Ghostly Gaze (XGE p.56). They need a DAS · Core that knows the `sense` key (dnd5e-combat pull requests 119
  and 122, not released yet); on an older engine the two entries are rejected at registration and nothing else changes.
  Moved here from dnd5e-combat pull request 128, which the maintainer closed: nothing from non-SRD books goes in the
  engine's public repositories.
- Played live and confirmed: Frostbite, Earth Tremor, Tasha's Mind Whip, Tasha's Caustic Brew, Raulothim's Psychic Lance,
  Psychic Scream, Lightning Lure, Otto's Irresistible Dance (2014).
- Fixed: Otto's Irresistible Dance (2014) gave both Advantage and Disadvantage to every attack between the caster and the
  dancer (the caster's concentration counted as dancing); the rule now names the dancing effect.
- Fixed: Lightning Lure did nothing with the imported item, whose target is a "0-foot emanation"; the item's data is
  corrected to one creature.

## 0.4.0

- Booming Blade and Green-Flame Blade (TCE p.106–107): cast as one melee attack with a held weapon, extra dice from 5th
  level, booming energy that answers a willing move, green fire leaping to a chosen neighbour. Played live.

## 0.3.0

- Rules for Earth Tremor, Pyrotechnics, Snare, Watery Sphere, Power Word Pain and Wall of Light, each checked against the
  text of Xanathar's Guide to Everything. Validated by the engine, not yet played.
- Rules for Otto's Irresistible Dance in its 2014 version (identifier `irresistible-dance`) and Incite Greed.

## 0.2.0

- Rules for Frostbite, Lightning Lure, Tasha's Mind Whip, Tasha's Caustic Brew, Zephyr Strike, Raulothim's Psychic Lance,
  Psychic Scream and Holy Weapon (ids of the DDB Importer items). Validated by the engine, not yet played.
- Tests: every rule is checked with DAS · Core's own validator.

## 0.1.0

- Shadow Blade (XGE p.164): blade created when the spell is cast, damage by slot level, Advantage against a target in dim
  light or darkness, dissipation when thrown, Bonus Action recall while concentrating.
