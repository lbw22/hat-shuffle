# ⚾ Hat Shuffle

A mobile-first MLB-style hat shuffle (shell) game. Pick your ballpark, watch the
ball, follow your cap through the shuffle, and see how many levels you can clear.

**Play it:** open the GitHub Pages link for this repo on your phone (landscape).

## Features
- All 30 MLB ballparks as selectable backgrounds, with team caps
- Cinematic 3D-ish shuffle: arc-over-under, weave, ground-slide, and 3-cap rotations
- Randomized moves so no two rounds shuffle the same way
- Progressive difficulty (more caps, more swaps, faster every level)
- Endless one-life mode, level-based leaderboard
- Pure vanilla HTML/CSS/JS — no build step

## Run locally
Serve the folder over HTTP (any static server), e.g.:

```
py -m http.server 8000
```

Then open http://localhost:8000 (use a landscape window or a phone).

## Tech
Vanilla JS + CSS transforms (no framework). Leaderboard currently uses
localStorage; a Firebase Firestore backend can be swapped in behind the same
`Leaderboard` interface.
