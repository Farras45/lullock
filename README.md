# lullock

[![make.fun · u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95.svg)](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95?utm_source=github&utm_medium=readme&utm_campaign=u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95)
[![rank](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/Farras45/lullock/rank.svg)](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95)
[![reward](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/Farras45/lullock/reward.svg)](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95?utm_source=github&utm_medium=readme&utm_campaign=u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95)

Lullock is the bedtime puzzle that dims you to sleep. One slow session: seven
sleepy stars ride a ring around a little crescent moon, and you turn the ring —
drag in a circle, or use the arrow keys — until each star drifts home to its
matching slot. Every star that settles rings one soft chime, and the night
deepens a little: the sky darkens, the stars dim, and the soft synthesized hum
quiets. There is no score, no timer, no fail state and no fast action — nothing
rushes, flashes or startles. When the last star is tucked in, the constellation
glows and the session closes on a short breathing cue: three slow breaths, in
for four seconds and out for six, with a circle swelling and shrinking around
the moon, and then a quiet "good night".

All art is drawn in code on canvas and all sound is synthesized in code with
WebAudio — no audio or image files, no network requests, nothing copied from
any commercial game.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080. Drag the ring in a circle, or use ← → to turn
it. Press M to mute the hum, R or click on the good-night screen to begin again.

## Hand it in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```
