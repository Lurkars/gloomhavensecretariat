# Gloomhaven Secretariat

## [Latest Online Version](https://gloomhaven-secretariat.de)

[![Publish Latest Online Version](https://github.com/Lurkars/gloomhavensecretariat/actions/workflows/latest.yml/badge.svg)](https://github.com/Lurkars/gloomhavensecretariat/actions/workflows/latest.yml) [![Build and Publish Release](https://github.com/Lurkars/gloomhavensecretariat/actions/workflows/release.yml/badge.svg)](https://github.com/Lurkars/gloomhavensecretariat/actions/workflows/release.yml) [![Publish Docker Image](https://github.com/Lurkars/gloomhavensecretariat/actions/workflows/publish-docker-image.yml/badge.svg)](https://github.com/Lurkars/gloomhavensecretariat/actions/workflows/publish-docker-image.yml)

## [Help & User Guide](https://help.gloomhaven-secretariat.de)

<img width="776" alt="image" src="./resources/Screenshot.png">

> Scenario 1 of Gloomhaven with starting classes of different editions

## Table of Contents

- [Introduction](#introduction)
- [Help](#help)
- [Support me](#support-me)
- [Current Features](#current-features)
- [Contributing](#contributing)
- [Install](#install)
  - [Install as App](#install-as-app)
  - [Android](#android)
  - [Standalone](#standalone)
  - [Self-hosting](#self-hosting)
- [Building from source](#building-from-source)
- [Development](#development)
- [Archive](#archive)
- [Privacy](#privacy)
- [Copyright / License](#copyright--license)
- [Personal disclaimer](#personal-disclaimer)

## Introduction

_Gloomhaven Secretariat_ is a **companion app** for Gloomhaven-based board games. The app supports all official editions, namely **Gloomhaven**, **Frosthaven**, **Jaws of the Lion**, **Forgotten Circles**, **Gloomhaven 2nd Edition**, **Buttons & Bugs**, **Gloomhaven: The Roleplaying Game**, **Skulls in the Snow** and the **Mercenary Packs**, the community editions **The Crimson Scales** and **Trail of Ashes** as well as **Solo** scenarios and custom content from **Custom Content Unity Guild**.

_GHS_ is a complete replacement for the abandoned [Gloomhaven Helper](http://esotericsoftware.com/gloomhaven-helper) app (by [Esoteric Software®](http://esotericsoftware.com)), enhanced with more tracking and automation features. As a single-screen web application, _GHS_ helps manage scenario play by tracking character and monster turns, automatically setting up monsters separately for each room or section, assisting with scenario-specific rules, attack modifiers, loot deck, and much more. _GHS_ also tracks your progress on the Character, Party and Campaign sheets, allowing you to buy and equip items, loot treasures, apply all scenario rewards, register scenario unlocks and manage your outpost. For a more detailed feature list, including a comparison of some popular applications, see [Comparison of Companion Apps](./resources/app-comparison.md).

Multiple clients are supported by a server component [Gloomhaven Secretariat Server](https://github.com/Lurkars/ghs-server) with a public instance available at `gloomhaven-secretariat.de`.

Since _GHS_ is a web application, no installation is required and it runs in any modern browser, even on mobile devices, but it can also be [installed](#install) for offline use.

An extensive settings menu ensures highly individual customization to suit all requirements. Almost every feature can be switched on/off or customized.

_Gloomhaven Secretariat_ is open-source software built with [Angular](https://angular.io/) and is open for the community to actively [contribute](./CONTRIBUTING.md) ideas, suggestions and of course feedback and bug fixes. You can also help [translating](#translating) the app.

> SPOILER WARNING:
> The `label/spoiler` folder in the `data` folders, and therefore the final edition data files in the releases in the `./assets/data` folder, contain spoilers by including the appropriate label.
>
> [More information about spoilers in this repository](https://github.com/Lurkars/gloomhavensecretariat/discussions/103)

## Help

The [GHS Help](https://help.gloomhaven-secretariat.de) explains every part of the app, from [what GHS does](https://help.gloomhaven-secretariat.de/introduction) and [your first scenario](https://help.gloomhaven-secretariat.de/firstScenario) to campaign, outpost, settings and [keyboard shortcuts](https://help.gloomhaven-secretariat.de/keyboard), with screenshots and a search.

The same help is built into the app: open it in the main menu, or with the help icons in many dialogs, which open the matching topic. In the app, the menus and dialogs named in the help texts are links that open them directly, while the help stays open.

The help is currently available in English and German, other languages can be [translated on Weblate](https://i18n.gloomhaven-secretariat.de/engage/gloomhavensecretariat/).

## Support me

☕ [Buy me a coffee?](https://ko-fi.com/lurkars) (or [Donate directly via PayPal](https://paypal.me/Lurkars))

## Current Features

- Base feature complete for GH, FH, JOTL, FC and CS (all need testing, so please [contribute](#contributing)!)
- Tracking:
  - **Initiative** sorting
  - **Health** automatic exhaust/dead, max values for each level
  - **Conditions** auto expire + auto apply (wound, wound_x, regen, bane, poison, poison_x, ward, brittle, safeguard, infect, rupture)
  - **Level**, **Loot**, **Experience** of characters
  - **Character Progression** level, loot, experience, items, battle goals, perks, masteries, personal quests (incl. automatic progress tracking), retirement
  - **Character Attack Modifier Deck** including Perks & CS Oak Cards
  - **Elements** automatic update status
  - **Monster Stats**
  - **Monster Standees** automatically adds standees for scenario rooms/sections, special rules and random monster cards
  - **Monster Modifier Deck** Adding **Blessings** and **Curses**, auto-shuffling
  - **Monster Ability Cards** auto-shuffling, calculated values (separate for normal and elite), add stats values
  - **Character Summons**
  - **Scenarios** and **Sections** with automatic level calculation, displays and applies special rules, and applies scenario results to character progression
  - **Party Sheet**
  - **Campaign Management** (some special rules for CS are missing)
  - **Frosthaven Outpost** calendar, resources, buildings, town guard, pets
  - **Markers**
  - **Treasures**
  - **Character Items** (must be enabled in Settings!) manage state of items during a scenario
  - **Battle Goals** (must be enabled in Settings!)
  - **Event Decks** (must be enabled in Settings!)
  - **Character Ability Cards** ability deck, enhancements and playing with ability cards: choose hand, select cards for the round, play card halves, manage discard/lost/active piles and rests (must be enabled in Settings!). Card data is available for GH, GH2E (except two classes), FH, JOTL, FC, CS, TOA and Envelope X/V
- Elimination of the following physical components
  - Monster ability cards
  - Monster stat cards
  - Monster attack modifier deck
  - Damage tokens
  - Condition tokens
  - Element board, elemental disc, round tracker, initiative trackers
  - Character HP/XP dials
  - Character boards
  - Character sheets
  - Character attack modifier deck
  - Character ability cards
  - Event decks
  - Loot deck
  - Town guard deck
  - Party/Campaign sheet
  - Item Cards
  - Battle Goals
  - Building deck
  - Frosthaven Decks:
    <details>
      <summary>SPOILER WARNING: Building 81</summary>

    > Trials Deck

    </details>
    <details>
      <summary>SPOILER WARNING: Building 90</summary>

    > Challenges Deck

    </details>

  - World Map

- Other features:
  - i18n support (see [translating](#translating) for details)
  - PWA for installation on all devices!
  - Synchronise state (+ settings) with [GHS Server](https://github.com/Lurkars/ghs-server)
  - Manage permissions for different clients with [GHS Server](https://github.com/Lurkars/ghs-server)
  - In-app [help](#help) with search, screenshots and links into the app
  - [Keyboard Shortcuts](https://help.gloomhaven-secretariat.de/keyboard)
  - Load custom JSON edition data for custom content!
  - Edit monster attack modifier and monster ability decks (support for Diviner class mechanics): reveal cards, remove cards, rearrange cards
  - Support for Frosthaven loot deck (including enhancements) and town guard deck
  - Support for Frosthaven Outpost Attacks
  - Support for Gloomhaven: The Roleplaying Game: monster actions for the GM, RPG modifier decks with attributes, Pacify condition and RPG character sheet (no scenarios, party or campaign sheet yet)
  - Support for Frosthaven Building 81 and 90 Mechanics including automation (if possible)
  - special ability automation for some characters
    <details>
      <summary>SPOILER WARNING: <img src="./src/assets/images/character/icons/fh-banner-spear.svg" height="20px" style="filter:grayscale(1);"></summary>

    > Banner of Strength: All alive allies gain +1 Attack at the start of their turn

    > Banner of Hope: All alive allies with missing HP gain Heal 1 at the start of their turn

    </details>
    <details>
      <summary>SPOILER WARNING: <img src="./src/assets/images/character/icons/fh-blinkblade.svg" height="20px" style="filter:grayscale(1);"></summary>

    > Time Tokens: Automatically add/remove time tokens at start of round after defining slow/fast

    > Overdrive: Add Shield 1 at start of each slow round (removed at end of round)

    > Breaknet Speed: Gain 2 damage at start of each round when not long resting (and automatically gain XP)

    </details>
    <details>
      <summary>SPOILER WARNING: <img src="./src/assets/images/character/icons/fh-boneshaper.svg" height="20px" style="filter:grayscale(1);"></summary>

    > Unholy Prowess: Add +1 Heal to all Shambling Skeletons

    > Solid Bones: Add +1 HP, +1 Move and Pierce 1 to all Shambling Skeletons

    </details>
    <details>
      <summary>SPOILER WARNING: <img src="./src/assets/images/character/icons/fh-fist.svg" height="20px" style="filter:grayscale(1);"></summary>

    > One with the Mountain: Whenever not having Regenerate, gain Regenerate

    > Gift of the Mountain: Heal 2 self at end of each turn

    </details>
    <details>
      <summary>SPOILER WARNING: <img src="./src/assets/images/character/icons/fh-coral.svg" height="20px" style="filter:grayscale(1);"></summary>

    > Perk 9: Gain Shield 1 for the round when declaring a long rest

    </details>
    <details>
      <summary>SPOILER WARNING: <img src="./src/assets/images/character/icons/fh-kelp.svg" height="20px" style="filter:grayscale(1);"></summary>

    > Perk 11: Start each scenario with 2 Trophy Tokens

    </details>
    <details>
      <summary>SPOILER WARNING: <img src="./src/assets/images/character/icons/fh-prism.svg" height="20px" style="filter:grayscale(1);"></summary>

    > Auto-Apply Mode: When setting a summon to Prism Mode, transfer HP damage and conditions from summon to Prism

    > Prism Mode: Mark the summon that is in Prism Mode (only one, unless Code Geminate)

    > Repair Drone Mode: Heal 2 self at start of turn

    > Code Geminate (level 5): Allow multiple summons in Prism Mode

    > Spider Mode (level 8): Gain Ward at start of turn

    > Perk 8: Long rest with any initiative value (initiative is not set to 99)

    </details>
    <details>
      <summary>SPOILER WARNING: <img src="./src/assets/images/character/icons/fh-astral.svg" height="20px" style="filter:grayscale(1);"></summary>

    > Imbue with Life: Whenever you do not have Disarm, gain Disarm

    > Veil of Protection: Your current and maximum hitpoint values are increased by 3 (also applied to summons)

    </details>
    <details>
      <summary>SPOILER WARNING: <img src="./src/assets/images/character/icons/fh-shackles.svg" height="20px" style="filter:grayscale(1);"></summary>

    > Delayed Malady: Negative conditions do not apply/expire for 4 rounds (and automatically gain XP)

    </details>
    <details>
      <summary>SPOILER WARNING: <img src="./src/assets/images/character/icons/fh-shards.svg" height="20px" style="filter:grayscale(1);"></summary>

    > Resonance Tokens: At the end of each of your turns, you gain one Resonance Token

    > Perk 10: Start scenario with Brittle to gain 2 Resonance Tokens

    </details>
    <details>
      <summary>SPOILER WARNING: <img src="./src/assets/images/character/icons/fh-snowflake.svg" height="20px" style="filter:grayscale(1);"></summary>

    > Perk 9: Muddle new revealed Monster

    </details>
    <details>
      <summary>SPOILER WARNING: <img src="./src/assets/images/character/icons/jotl-demolitionist.svg" height="20px" style="filter:grayscale(1);"></summary>

    > Mech Suit (+5 HP, Heal 10)

    </details>
    <details>
      <summary>SPOILER WARNING: <img src="./src/assets/images/character/icons/gh-eclipse.svg" height="20px" style="filter:grayscale(1);"></summary>

    > Nightfall: Generate Dark when not strong at end of turn (and automatically gain XP)

    </details>
    <details>
      <summary>SPOILER WARNING: <img src="./src/assets/images/character/icons/gh-lightning.svg" height="20px" style="filter:grayscale(1);"></summary>

    > Blood Pact: Suffer 1 damage at the start of each of your turns

    > Unbridled Power: Enable overhealing up to 26 HP

    > Careless Charge: Toggle immunity for all conditions

    </details>
    <details>
      <summary>SPOILER WARNING: <img src="./src/assets/images/character/icons/gh-music-note.svg" height="20px" style="filter:grayscale(1);"></summary>

    > Automatically gain 1 XP at start of turn for active song

    </details>
    <details>
      <summary>SPOILER WARNING: <img src="./src/assets/images/character/icons/gh-envx.svg" height="20px" style="filter:grayscale(1);"> (GH/GH2E/FH Crossover)</summary>

    > Call of the Grave (level 1): Wound deals +1 damage to monsters

    </details>
    <details>
      <summary>SPOILER WARNING: <img src="./src/assets/images/character/icons/gh-lightning.svg" height="20px" style="filter:grayscale(1);"> GH2E</summary>

    > Blood Pact: Suffer 1 damage at the start of each of your turns (not when at 1 HP)

    > Perk 9: Heal 3 instead of 2 during long rest

    </details>
    <details>
      <summary>SPOILER WARNING: <img src="./src/assets/images/character/icons/gh-lightning.svg" height="20px" style="filter:grayscale(1);"> FH Crossover</summary>

    > Same as GH (Blood Pact, Unbridled Power, Careless Charge)

    > Perk 10: Heal 3 instead of 2 during long rest

    </details>
    <details>
      <summary>SPOILER WARNING: <img src="./src/assets/images/character/icons/gh-three-spears.svg" height="20px" style="filter:grayscale(1);"></summary>

    > Start each scenario with 1 Supply Token

    > Perk 11: Gain 1 additional Supply Token during long rest (max 5)

    </details>
    <details>
      <summary>SPOILER WARNING: <img src="./src/assets/images/character/icons/gh-triangles.svg" height="20px" style="filter:grayscale(1);"></summary>

    > Perk 12: Fire, Ice, Air and Earth elements do not wane at end of round

    </details>
    <details>
      <summary>SPOILER WARNING: <img src="./src/assets/images/character/icons/ccug-swarmshift.svg" height="20px" style="filter:grayscale(1);"></summary>

    > Hive Tokens: Start each scenario with 1 Hive Token

    </details>
    <details>
      <summary>SPOILER WARNING: <img src="./src/assets/images/character/icons/cs-skull.svg" height="20px" style="filter:grayscale(1);"></summary>

    > Spirits: Spirit summons gain +1 HP at the start of Skull's turn, lose 1 HP at the end of Skull's turn

    </details>
    <details>
      <summary>SPOILER WARNING: Gloomhaven: The Roleplaying Game</summary>

    > Berserker - Strength in Agony: Suffer 1 damage at the start of each of your turns (not when at 1 HP)

    > Bladeswarm - Call of the Grave (level 1): Wound deals +1 damage to monsters

    </details>

  - Random Dungeons
  - Scenario Flow Chart
  - Scenario Stats (damage/heal provided and received)
  - Data editors for editions, characters, monsters and decks (e.g. https://gloomhaven-secretariat.de/editor/monster)
  - Tools for browsing cards and decks (attack modifiers, ability decks, events, items, treasures, random monster cards, labels)
  - Standalone loot deck (`/loot`), attack modifier deck (`/am`) and enhancement calculator (`/calc`)
  - Remote commands via [GHS Server](https://github.com/Lurkars/ghs-server) for external devices (e.g. an initiative input pad)
  - Includes Solo scenarios
  - Includes the updated digital Solo items: can be enabled under _Data Management_.
  - Includes the ConQuest personal quests for FH and GH2E: can be enabled under _Data Management_.
  - Includes the [Seeker of Xorn](https://boardgamegeek.com/thread/2220121/seeker-xorn-bonus-content) campaign: can be enabled under _Data Management_.
  - Includes the [Satire's Extended Battle Goals](https://boardgamegeek.com/thread/2184131/satires-extended-battle-goals): can be enabled under _Data Management_.
  - Includes [Ice Rift](https://boardgamegeek.com/thread/2341619/custom-campaign-ice-rift): can be enabled under _Data Management_.
  - Includes [Blood and Sand](https://boardgamegeek.com/thread/2613617/blood-and-sand-gloomhaven-campaign-set-red-desert) campaign: can be enabled in _Data Management_ (Thanks to [/u/Calm_Construction131](https://www.reddit.com/user/Calm_Construction131) for contribution)
  - Manage multiple campaigns
  - Show errata hints (must be enabled in Settings)
  - <details>
      <summary>SPOILER WARNING: Envelope X (and V)</summary>

    > To add Envelope X (or V for ToA), enable it under _Data Management_, then enter the full name in the _Character Filter_ (not case sensitive).

    </details>

## Contributing

Please read the [Contributing Guide](./CONTRIBUTING.md) for details on how to get involved, code conventions, and pull request requirements. See also the [AI Notice](./AI_NOTICE.md) for the project's stance on AI usage.

Thanks to everyone who has already [contributed](https://github.com/Lurkars/gloomhavensecretariat/graphs/contributors), you're awesome!

## Install

### Install as App

You can always install any hosted version as an App (PWA) if your OS/Browser supports PWA installation. For example, here is the [Latest Online Version](https://gloomhaven-secretariat.de).

Instructions for different devices/browsers:

- [Chrome: Computer/Android](https://support.google.com/chrome/answer/9658361)
- [Safari: iOS](https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Installing#safari_for_ios_iphoneos_ipados)
- [Firefox: Android](https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Installing#firefox_for_android)
- other: search for "install PWA"

### Android

A signed Android APK is available for direct installation on Android devices.
Download `ghs-<version>.apk` from the [latest release](https://github.com/Lurkars/gloomhavensecretariat/releases/latest) assets.

> You may need to enable _Install from unknown sources_ in your Android settings since the APK is [not distributed via the Play Store](https://github.com/Lurkars/gloomhavensecretariat/wiki#why-is-this-app-not-on-the-app-store-or-play-store).

### Standalone

An Electron application is available for Linux, Mac and Windows.
Download the appropriate files from the [latest release](https://github.com/Lurkars/gloomhavensecretariat/releases/latest) assets.

> Linux AppImage only tested for now

### Self-hosting

To self-host _Gloomhaven Secretariat_ on your web server, simply download the zip file from the [latest release](https://github.com/Lurkars/gloomhavensecretariat/releases/latest) and unzip it on your web server.

> The base url for this build is set to root. To use a different base URL, please [build your own package](#build-from-source).

#### Build and run with Docker

[![Publish Docker Image](https://github.com/Lurkars/gloomhavensecretariat/actions/workflows/publish-docker-image.yml/badge.svg)](https://github.com/Lurkars/gloomhavensecretariat/actions/workflows/publish-docker-image.yml)

If you want to use docker to run on port 80, run the following

```shell
docker pull gloomhavensecretariat/ghs
docker run --rm -p 80:80 --name ghs gloomhavensecretariat/ghs
```

For use with docker compose, just run `docker compose up -d`.

## Building from source

If you want to create your own custom build (e.g. for [self-hosting](#Selfhosting)), prepare a [development setup](#development). Then run `npm run build` ([available options](https://angular.io/cli/build#options)) and access the build at `./dist/gloomhavensecretariat`.

## Development

Prerequisite:

- Current [Node.js](https://nodejs.org) and npm version

Check out the source with `git clone https://github.com/Lurkars/gloomhavensecretariat.git`.

Install the dependencies with `npm install`.

Then run `npm run start` to create a development server at [http://localhost:4200](http://localhost:4200).

To develop with docker, install docker compose and run `docker compose -f docker-compose.dev.yaml up -d`.

### Disbranding

If you are forking this project and want to remove direct references to `gloomhaven-secretariat.de`, `Lurkars`, and GitHub links from the UI, set `branded: false` in the environment files under `src/environments/`. This hides help links, feedback dialogs, public server lists, and author-specific settings from the application.

## Archive

All older versions are also available on `gloomhaven-secretariat.de`, for example the first version `v0.0.1` is available at [v0-0-1.gloomhaven-secretariat.de](https://v0-0-1.gloomhaven-secretariat.de). All available tags are listed under [Releases](https://github.com/Lurkars/gloomhavensecretariat/releases), just replace all `.` with `-` for a proper url. This is meant as a showcase for the evolution of GHS, but also as a fallback, if a release breaks something important, you can always fall back to a previous version.

> Please note that there is no history of the server component. So connecting to the current server with older clients may not work properly!

## Privacy

This application does NOT collect any personal data. Everything runs and stays in your browser/local memory. For details on the server component please go to [Gloomhaven Secretariat Server#Privacy](https://github.com/Lurkars/ghs-server#privacy).

## Copyright / License

Gloomhaven and all related properties, images and text are owned by [Cephalofair Games](https://cephalofair.com).

Assets/Data used:

- [Creator Pack by Isaac Childres](https://boardgamegeek.com/thread/1733586/files-creation) CC BY-NC-SA 4.0
- [Worldhaven](https://github.com/any2cards/worldhaven)
- [Nerdhaven Images](https://drive.google.com/drive/folders/16wSfzvrSlpbGY8l4eWn8dnHjDUF7A2_e)
- [X-haven Assistant](https://github.com/Tarmslitaren/FrosthavenAssistant)
- [Gloomhaven Item DB](https://github.com/heisch/gloomhaven-item-db)
- [Virtual Gloomhaven Board](https://github.com/PurpleKingdomGames/virtual-gloomhaven-board)
- [Frosthaven - Previously On](https://github.com/jenkinsonc/frosthaven-previouslyon)
- some other used assets are licensed under public domain

Source code is licensed under [AGPL](/LICENSE)

## Personal disclaimer

This is a hobby project I do in my spare time. The software fills a practical need due to the demise of the original Gloomhaven Helper application, so I am following the **Quick'n'Dirty** approach to get things done quickly. This of course leads to a lack of quality and testing and the code base is definitely not in line with my professional work.
