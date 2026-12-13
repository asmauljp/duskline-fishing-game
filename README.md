# Duskline

[![make.fun](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/asmauljp/duskline-fishing-game/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/asmauljp/duskline-fishing-game/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)

One day of fishing on a quiet lake, from pink dawn to the golden dusk the
game is named for. Cast from the dock, read the bobber, fight the tension
gauge, and tally every catch on the wooden log board before nightfall.

Built for the make.fun bounty
[Make the best fishing game](https://make.fun/bounty/best-fishing-game-20261213-1200).
Plain canvas and WebAudio — no assets, no network, playable offline from
the `game/` folder alone.

## How to play

- **Aim** with the mouse or ← →, **hold Space / mouse** to charge the cast,
  release to throw.
- Watch the bobber: small dips are nibbles — striking then spooks the fish.
  When it dives with a **!**, press Space to hook.
- **Hold** to reel in, **release** to ease off. Keep the tension gauge in
  the green; full tension for long snaps the line.
- **1 / 2 / 3** — Reed Shallows, Deep Pool, Rocky Point. Different spots
  and hours hold different fish: Sun Perch at dawn, Moon Koi at dusk, the
  Golden Carp only in the golden hour.
- **S** — tackle shop. Better rods cast farther and reel faster, braided
  line holds more tension, richer bait draws rarer fish.
- The day runs 06:00–20:00. At dusk the log is tallied — how much was
  your day worth?
- **P** pause, **M** mute.

## Running it

Serve the folder and open the game, or just open `game/index.html`:

```sh
node serve.ts   # http://localhost:8080
```

`node main.ts` assembles the judged entry (game + screenshots + dossier)
into `/output`, or into `$MAKEFUN_OUTPUT_DIR` when set.
