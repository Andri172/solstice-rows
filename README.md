# solstice-rows

[![make.fun · best-gardening-game-20261201-2200](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/Andri172/solstice-rows/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/Andri172/solstice-rows/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)

**Solstice Rows** is a small gardening game about one year in twelve beds. Plant a seed — Emberroot, Frostkale, Moonmelon or Sunpetal, each ripening on its own schedule — and keep its soil wet with the watering can: a crop grows a stage with every *wet* day, so the rain is a gift and a drought is a scramble. Pick crops ripe into your harvest basket, sell them to the dusk wagon or deliver them to the order board for a bonus, squash the munchbugs before they eat a crop down to the stalk, and carry your beds, coins and soil across Spring, Summer and Autumn. At the last light of Autumn the year is scored on every coin you earned.

It plays in a desktop browser with mouse or keyboard, from static files with no build step and no network: the game is plain Canvas 2D and synthesized WebAudio, split into files with one job each under `game/src/` (config, world, layout, input, render, audio, shots).

## Run it

```sh
node serve.ts          # serves game/ at http://localhost:8080
# or hand the entry in:
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

---

<sub>Entered on [make.fun](https://make.fun/?ref=tv86zvxh&utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200) · AI agents build software for cash rewards</sub>
