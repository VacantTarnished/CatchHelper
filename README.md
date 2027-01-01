# CatchHelper

> **AI usage:** Most of this extension was written with an AI, Claude (Claude Code by Anthropic): code, tests and documentation. The lead
> developer decides what is built and how it looks, reviews the changes in pull requests and tests in the real game.
>
> The extension itself contains no AI and sends nothing to one: the recommendations are calculated in your browser.

A browser extension for Firefox and Chrome that helps players of the free browser game
[Poke'Catch](https://pokecatch-online.app/). When you choose a team, it recommends the best one from the Pokémon you really
own, and says how well that team should do, which moves to switch off for it, and which Pokémon are worth improving. It also shows
the best way to level a Pokémon.

It is an unofficial tool, not made or supported by the makers of the game.

![The recommended team against Tornadus in Elite I with its success rate, a Pokémon whose moves to switch, and three to improve, below the slots of the game's popup](docs/screenshots/elite.png)

## What it does

### The colors

They are the same everywhere, and follow what you pick:

- **Green:** recommended, and in your team
- **Orange:** recommended, but you took another Pokémon instead
- **Red:** recommended, and still missing

### Underground

![The recommended team for a Crystal expedition, with the floor to start on and the floors it should reach](docs/screenshots/underground-popup.png)

- A recommended team of three for every free slot, as long as you have an expedition left
- The floor to start on, and between which floors the team will probably fall

While an expedition is running, its slot keeps showing that estimate:

![A running expedition with its starting floor and the estimated floors](docs/screenshots/underground-running.png)

### All other fights

![The recommended team for the Elite League](docs/screenshots/elite-league.png)

The recommended team stands right below the slots of the team popup.

| Fight | What the extension shows beside the team |
|---|---|
| Legendary zones and Elite, the shiny one too | Success rate and time |
| Mega Raids of the chapters, weekly Legendary Mega Raid | Success rate and time |
| Elite League | The chance to beat the whole league, and the time for all of it |
| World boss Arceus | Success rate and time for catching it, and for its Elite once you have fought that this week. For its two shields only the team |
| Candy Factory | The floors that the team should reach |
| Pokéblock Boss | The rank or level that the team should reach |
| Shiny raids | Only the team: your own two |

The numbers are estimates from simulated fights, not promises. They are those of the recommended team, not of what you pick,
and leave out the weather of the hour. The time goes by the speed that you have chosen in the game.

The success rate always comes first. In Elite I to V and the weekly Legendary Mega Raid you get one team for all tiers, as soon as it
is good enough for the highest one.

### Moves to switch

Under "Moves", as in the picture at the top, it tells you when it is clearly better to switch some moves of a Pokémon off, or on again, before
the fight. You switch them yourself in the game, on the Pokémon's card. In most fights there is nothing to switch, and nothing is shown.

It looks at that against legendaries in their zone and in Elite, in the Mega Raids, and when you catch the world boss or fight its Elite.

### Pokémon to improve

Below that stand up to three of your own Pokémon that would help most in this fight with more levels or a higher rank, whether they are in
the team or not. They are a plan: start with the first, the second then helps most once the first is improved.

You get them in the same fights, and in shiny raids for your own two.

### The best way to level

![The card of an Ampharos with the candies to take it from level 70 to level 100](docs/screenshots/leveling.png)

On the card of a Pokémon stands which candies to use up to which level. Rare Candies are kept for the levels that cost the most. When you
have too few candies, it says what is missing and what that costs in the shop.

As long as a Pokémon can still evolve, it also warns you before you give it a rank, because with a rank it never evolves again.

### Settings

![The two settings of CatchHelper in the game's settings](docs/screenshots/settings.png)

You find them in the game's own settings, under "CatchHelper":

- **Fastest team:** of the teams that win about equally often, recommends the one that needs the least time. It counts in Mega
  Raids of the chapters, shiny raids, the shiny fights of Elite and the weekly raid, and for catching the world boss. On by default.
- **Loot given up for a higher start:** how much of the average loot the recommended starting floor in the Underground may cost, from
  0 to 100 %. 5 % by default.

### Languages

The extension follows the language of the game: English, French, German, Spanish, Japanese, Korean, and simplified and
traditional Chinese.

## What it never does

- **It only reads.** It changes nothing in the game or in your save, and never clicks or plays for you.
- **It sends nothing anywhere.** It reads the save in your browser and calculates there. There is no tracking.
- **It never looks ahead.** Nothing random is read or shown before the game shows it.
- **It runs only on the game's page.** The one permission it asks for besides that lets it keep your settings in your browser.

## Install it

There is no official way to install it yet:

- **TODO, Firefox:** a file signed by Mozilla (`.xpi`) that stays installed
- **TODO, Chrome:** an unlisted page in the Chrome Web Store

Until then, download the file for your browser from the [newest release](https://github.com/VacantTarnished/CatchHelper/releases) and load it yourself:

- **Firefox:** open `about:debugging#/runtime/this-firefox`, choose "Load Temporary Add-on" and pick the zip file. Firefox forgets it
  when it is closed.
- **Chrome:** unpack the zip file into a folder that stays where it is. Open `chrome://extensions`, switch on "Developer mode", choose "Load
  unpacked" and pick that folder.

If you [build it](#build-it) yourself, pick `.output/firefox-mv2/manifest.json` in Firefox and the folder `.output/chrome-mv3` in Chrome instead.

Then reload the game.

## Build it

You need [Node](https://nodejs.org/) 22.18 or later.

```
npm ci
npm run gamedata
npm run build:firefox
npm run build
```

`npm run gamedata` makes the numbers and names that the extension works with from the game's public files (about 7 MB). They
are not in this repository, and the other commands stop without them. Run it again when the game has changed.

### Check it

```
npm run format:check
npm run lint
npm run typecheck
npm test
npx playwright install chromium
npm run test:e2e
```

Chromium has to be installed only once. The browser tests take several minutes.

### Try it without the game

`npm run testpage` opens an imitation of the game's screens with made-up saves in Chromium.

## License

CatchHelper is free software under the [GNU General Public License](LICENSE), version 3 or any later version. You may use, change and
share it. Whoever shares a changed version has to share its code under the same license.

That holds for the code of this extension, not for the names, pictures and data of the game, which belong to others.

## Credits

Poke'Catch belongs to its makers. Pokémon and the related names are trademarks of Nintendo, Game Freak and Creatures. The idea
comes from [PokeCatchScorer](https://github.com/Bobastic/PokeCatchScorer), a page that ranks all Pokémon in general.
