# Gold for the Grave

**A midnight treasure raid against the undead pirate kingdom of Skallhaven.**

[Play Gold for the Grave online](https://madfolio.github.io/gold-for-the-grave/) · [All D&D adventures](https://madfolio.github.io/dnd/)

An original, standalone tabletop adventure for 3–6 level-4 characters. The party is a strike crew from an invading coalition fleet, ordered to seize the pirate king’s last war chest: six strongboxes of stolen gold, much of it taken from the free ports’ winter grain fund. If the king escapes with it, he can pay living shipbuilders and allies to rebuild his fleet in exile. The coalition needs the gold back. The Red Kite waits at a disused fishing quay outside the western city walls, two miles by road from the royal harbour. Steal the loaded carriage and bring it back; if the gold reaches the flagship, capture and sail the ship instead. Both ships must depart by the midnight tide deadline. No connection to any other adventure is required.

- **Style:** Linear fantasy action, zombie hordes, carriage chase, ship boarding, a final boss and a timed extraction.
- **Setting:** A fictional pre-industrial island kingdom, on the last night of the year. Swords, bows, ships and sorcery; no modern technology.
- **Table time:** 10–15 minutes of briefing, 120 real minutes of active mission time by default, 10 minutes of resolution. Optional 90-minute hard mode or 150-minute relaxed mode.
- **Rules:** D20 fantasy compatible with familiar fifth-edition conventions. Custom enemies and optional quick-play heroes are fully defined; use standard characters if preferred.
- **Objective:** Steal the carriage carrying six strongboxes (500 gp each), return to the Red Kite via the city, and sail by midnight. If the gold is already aboard the Widow's Crown, recover it for the carriage or take command of the flagship and sail it by the same deadline.
- **No puzzles:** Route, objective and deadline are explicit. The challenge is combat, speed, tactical decisions and moving the gold.

## Start playing

### Players — no plot spoilers

- [Player landing page](index.html)
- [Player briefing](players/briefing.md)
- [Player-safe geographic map](assets/maps/skallhaven.jpg) · [Printable map](print/skallhaven-map.pdf)
- [Six quick-play character sheets](players/characters.html) ([text version](players/characters.md))
- [Public countdown and revealed scene art](players/clock.html)

### Dungeon Master — contains spoilers

- [Live DM control panel](https://madfolio.github.io/gold-for-the-grave/dm/)
- [DM scene gallery](https://madfolio.github.io/gold-for-the-grave/dm/imagery.html) · [Offline scene art PDF](https://madfolio.github.io/gold-for-the-grave/print/scene-art.pdf)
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

**No installation, Python, terminal, build or account is required.** Open the [live DM control panel](https://madfolio.github.io/gold-for-the-grave/dm/) in your normal browser, select the party size and start the timer after the briefing. Share the [player page](https://madfolio.github.io/gold-for-the-grave/) with the group.

Open the player countdown using the **Player display** button in the DM panel. It synchronises the countdown, recovered gold count and selected illustration when both tabs use the same browser, device and site. On a separate device, show or screen-share the DM’s player display instead. The DM's private notes and encounter data are not shown there; the public repository itself still contains spoilers.

For imagery, use the [DM scene gallery](https://madfolio.github.io/gold-for-the-grave/dm/imagery.html) and tap any picture to open it at full size. Download the [scene art PDF](https://madfolio.github.io/gold-for-the-grave/print/scene-art.pdf), [DM play pack](https://madfolio.github.io/gold-for-the-grave/print/dm-play-pack.pdf) and [character sheets](https://madfolio.github.io/gold-for-the-grave/print/player-character-sheets.pdf) before the session for an entirely offline fallback using a phone or kitchen timer.

The default countdown begins only when the DM presses Start. A local-midnight option aligns the deadline to the next local midnight (available when 45–180 real minutes remain). In local-midnight mode, pausing the game does not extend the actual deadline. Export/import the local session as JSON if desired. A reset requires confirmation and clears only the local adventure session. Browser storage is local to the device; it is not deployed to a server.

## Optional developer testing (not needed for play)

```sh
node --test tests/*.test.js
```

All original illustrations are stored in the repository for offline display. The player-facing pages deliberately omit the DM's full timeline and encounter details; the spoilers remain accessible to anyone with repository access.

