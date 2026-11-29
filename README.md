# 🌙 Lullock — the bedtime puzzle that dims you to sleep

[![Competition](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95.svg)](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95)
[![Rank](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/encoderrrr/lullock-29nov/rank.svg)](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95)
[![Reward](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/encoderrrr/lullock-29nov/reward.svg)](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95)

Entry for the [make.fun "Lullock: the bedtime puzzle that dims you to sleep" bounty](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95).

## The game

**Lullock** is one slow rotating puzzle for winding down. A wooden ring of eight
interlocking pieces turns around a quiet moon. Each piece carries a small star;
turn the piece — slowly, by dragging it or with the arrow keys — until its star
meets the golden guide mark on the rim, and it settles with a soft chime.

As the pieces settle, the session itself winds down: the dusk sky deepens into
night, stars wake one by one, and the soft synthesized tones grow quieter. When
the ring is whole, a short breathing cue closes the session — a circle that
slowly expands and contracts for three slow breaths — and then, good night.

No score, no timer, no fail state, no fast action. Nothing rushes, flashes or
startles. Just one ring, one moon, and a slow breath.

## Controls

| Input | Action |
|---|---|
| Drag a piece | Turn it around the ring |
| Click a piece, ← → | Choose a piece, turn it slowly |
| Tab | Choose the next piece |
| Any key / click | Begin |
| R | Start a fresh ring |

## Play it

Serve `game/` with any static server and open `index.html` in desktop Chrome:

```sh
node serve.ts
# open http://localhost:8080
```

All art is drawn in code and all sounds are synthesized with WebAudio. No
libraries, no images, no network requests, no build step.

## Screenshots

- `1-start.jpg` — the title over a fresh ring at dusk.
- `2-dimmed.jpg` — six pieces settled, night falling, stars out.
- `3-breath.jpg` — the closing breathing cue: "breathe in…".
