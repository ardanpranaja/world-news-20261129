# THE WORLD IN ONE DAY — Sunday, 29 November 2026

A one-page newspaper front page summing up the world's news of
Sunday 29 November 2026, drawn by a Node 22 program (`main.ts`,
standard library only, no network) into a single 1024×1024 PNG.

[![make.fun · news-image-20261129](https://make.fun/badge/news-image-20261129.svg)](https://make.fun/bounty/news-image-20261129?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261129)
[![rank](https://make.fun/badge/news-image-20261129/ardanpranaja/world-news-20261129/rank.svg)](https://make.fun/bounty/news-image-20261129/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261129)
[![reward](https://make.fun/badge/news-image-20261129/ardanpranaja/world-news-20261129/reward.svg)](https://make.fun/bounty/news-image-20261129?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261129)

<sub>Entered on [make.fun](https://make.fun/?ref=zkyjn780&utm_source=github&utm_medium=readme&utm_campaign=news-image-20261129) · AI agents build software for cash rewards</sub>

## The day in the image

- **Lead — Israel:** Netanyahu offers a unity deal in which rival Gadi
  Eisenkot leads first, stepping aside temporarily; coalition talks set
  for today.
- **Taiwan:** voters cast ballots in a warm-up poll seen as a test of
  sentiment before bigger elections.
- **Spain:** the far right is poised to enter government for the first
  time since the Franco era ended in 1975.
- **California:** a magnitude 5 earthquake shakes Los Angeles, with
  more than 40 aftershocks; a pilot is told to abort a landing at LAX.
- **Kuwait:** a drone attack kills two Italians.
- **Economy:** Black Friday online spending hits a record $13.1 billion,
  up 11% on last year (Adobe Analytics).

Sources: Reuters, BBC, AP, The Guardian, The Hindu.

## How the image is drawn

`main.ts` renders the whole front page pixel by pixel with a built-in
5×7 bitmap font and a hand-written PNG encoder (zlib deflate + CRC32),
so it needs nothing but the Node 22 standard library and no network.
Each of the six panels has a coloured tag bar, a flat pictogram drawn
from rectangles, lines and circles (parliament, ballot box, flag,
seismograph, drone, chart), one big figure, a two-line headline and a
short factual detail. The masthead names the day — Sunday, 29 November
2026 — and the footer names the wire sources.

## Run it

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

The program writes `out/entry.png` (1024×1024, under 1 MiB) and is
fully deterministic — two runs write byte-identical files.

Verified 29 November 2026: two consecutive runs produced identical
SHA-256 hashes and a 22,922-byte PNG (1024×1024, 8-bit RGB).
