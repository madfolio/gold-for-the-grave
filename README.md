# Gold for the Grave

**A midnight treasure raid against the undead pirate kingdom of Skallhaven.**

[Play Gold for the Grave online](https://madfolio.github.io/gold-for-the-grave/) · [All D&D adventures](https://madfolio.github.io/dnd/)

An original, standalone tabletop adventure for 3–6 level-4 characters. The party is a strike crew from an invading coalition fleet, ordered to seize the pirate king’s last war chest: six strongboxes of stolen gold, much of it taken from the free ports’ winter grain fund. If the king escapes with it, he can pay living shipbuilders and allies to rebuild his fleet in exile. The coalition needs the gold back, and the Red Kite must depart by the midnight tide deadline. No connection to any other adventure is required.

- **Style:** Linear fantasy action, zombie hordes, carriage chase, ship boarding, a final boss and a timed extraction.
- **Setting:** A fictional pre-industrial island kingdom, on the last night of the year. Swords, bows, ships and sorcery; no modern technology.
- **Table time:** 10–15 minutes of briefing, 120 real minutes of active mission time by default, 10 minutes of resolution. Optional 90-minute hard mode or 150-minute relaxed mode.
- **Rules:** D20 fantasy compatible with familiar fifth-edition conventions. Custom enemies and optional quick-play heroes are fully defined; use standard characters if preferred.
- **Objective:** Secure six numbered chests (500 gold pieces each) aboard the raiders' ship, then escape before midnight. Recover as much as possible if full success is no longer achievable.
- **No puzzles:** Route, objective and deadline are explicit. The challenge is combat, speed, tactical decisions and moving the gold.

## Start playing

### Players — no plot spoilers

- [Player landing page](index.html)
- [Player briefing](players/briefing.md)
- [Six quick-play character sheets](players/characters.html) ([text version](players/characters.md))
- [Public countdown and revealed scene art](players/clock.html)

### Dungeon Master — contains spoilers

- [Live DM control panel](dm/index.html)
- [Play-day plan](dm/playday.md) — read this before running
- [Printable DM play pack](print/dm-play-pack.pdf) and [six character sheets](print/player-character-sheets.pdf)
- [Complete adventure](dm/adventure.md)
- [Encounter book](dm/encounters.md)
- [Bestiary](dm/bestiary.md)
- [Battlefield maps](maps/battlefields.md)
- [Timing and logistics rules](dm/timing.md)
- [One-page quick reference](dm/run-sheet.md)
- [Continuation and replay variants](dm/continuation.md)

## Run the interactive pages

No build or account is required. The printable packs work offline with a kitchen timer. To use the interactive pages, from the repository directory run:

```sh
python3 -m http.server 8000
```

Open http://localhost:8000/ for players and http://localhost:8000/dm/ for the DM. Open the player countdown from the DM panel on another tab or window **in the same browser and origin**. The countdown, selected illustration and gold recovery count synchronise through local storage; the DM's private notes, enemy HP and future events are not rendered in the player view. This is not a networking or security system. A remote player needs a screen share or the DM to display the countdown. The core game works from the Markdown documents with a kitchen timer, too.

The default countdown begins only when the DM presses Start. A local-midnight option aligns the deadline to the next local midnight (available when 45–180 real minutes remain). In local-midnight mode, pausing the game does not extend the actual deadline. Export/import the local session as JSON if desired. A reset requires confirmation and clears only the local adventure session. Browser storage is local to the device; it is not deployed to a server.

## Test the timer and cargo logic

```sh
node --test tests/*.test.js
```

All original illustrations are stored in the repository for offline display. The player-facing pages deliberately omit the DM's full timeline and encounter details; the spoilers remain accessible to anyone with repository access.

