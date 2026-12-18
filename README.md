# Lanternfall Duels

A card duel under falling lanterns, built for the make.fun best card game bounty.

Hold three lanes against the Lantern Warden. Both heroes start at 30 health;
lanterns are energy and grow by one each turn up to six. Keepers hold a lane
and strike the keeper opposite — or the hero behind an empty lane. Four suits
combine in different ways: Ember burns, Tide mends and shields, Thorn grows
and roots, Star bends the light. The banner always shows the Warden's intent,
so every hand is a decision you can read and counter.

## Play

Open `game/index.html` in a desktop browser, or serve the folder statically:

```sh
python3 -m http.server --directory game 8080
```

Mouse: click a card, then a lane; click a ready keeper to strike; End turn
when done. Keyboard: 1–8 pick a card, Q/W/E place it in lane 1/2/3, Enter
ends the turn, M mutes. Sound is synthesized live with WebAudio — no audio
files, no network requests, no build step.

## Layout

- `game/index.html` + `game/style.css` — the table and card faces
- `game/src/cards.js` — the 24-card pool and both decks
- `game/src/engine.js` — rules, lanes, rites and the Warden's readable AI
- `game/src/render.js` — DOM rendering of title, table and end screens
- `game/src/audio.js` — synthesized sound effects
- `game/src/main.js` — boot, input, screen flow, screenshot positions
- `main.ts` — hand-in program: copies `game/` and `screenshots/` to the
  output directory and writes `dossier.json` with `vendor/makefun-game.ts`
- `screenshots/` — real browser renders of the game (table, title, win, loss)

## License

MIT — see `LICENSE`.
