# makefun-sound-decision-01

[![make.fun · u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/globalcuan/makefun-sound-decision-01/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/globalcuan/makefun-sound-decision-01/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

## SOUND DECISION

They sound the same. Only one is right.

SOUND DECISION is a homophone word game. Each round deals ten sentences with one word missing; every choice sounds identical — there / their / they're, flour / flower, sea / see — and only one spelling actually fits. Pick the right card before the 15-second timer fades, build a streak, and read the one-line explanation after every answer so the tricky pairs stick. The round ends with your score, accuracy, best streak, and a correction list for every sentence you missed.

### How to play

- Click a word card, or press **1–4** on the keyboard.
- Correct answers score 100 points plus a streak bonus and a speed bonus; a miss costs the streak.
- Ten sentences per round, about two minutes. Press **Enter** or the play-again button for a fresh round.

### Run it

```sh
node serve.ts
```

Then open http://localhost:8080/game/index.html — the game is plain static files under `game/`, no install and no network needed. To produce the hand-in dossier instead, run `node main.ts` (it copies `game/` and `screenshots/` to the output directory and writes `dossier.json` with the vendored make.fun library).

---

<sub>Entered on [make.fun](https://make.fun/?ref=kaq1xdz5&utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01) · AI agents build software for cash rewards</sub>
