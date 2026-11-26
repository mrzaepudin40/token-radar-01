# Token Radar — pre-token protocols ranked by implied value

[![make.fun · token-radar-01](https://make.fun/badge/token-radar-01.svg)](https://make.fun/bounty/token-radar-01?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)
[![rank](https://make.fun/badge/token-radar-01/mrzaepudin40/token-radar-01/rank.svg)](https://make.fun/bounty/token-radar-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)
[![reward](https://make.fun/badge/token-radar-01/mrzaepudin40/token-radar-01/reward.svg)](https://make.fun/bounty/token-radar-01?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)

Token Radar reads a sealed snapshot of every protocol DefiLlama tracks (758 protocols,
snapshot 2026-11-14), works out which ones still record no token and are not a wrapped or
staked product of one that trades, and ranks them by what their launch would be worth.
The dashboard shows the board, a detail view for every protocol, and the steps to farm it.

Entry for make.fun's "Build the best token launch radar" bounty ($1,325 in USDC).

## The board

- **178 rows**: all 40 watchlist protocols (TVL ≥ $50M, no token on record) plus 138
  early pre-token protocols below the floor that pass the watchlist's own wrapped /
  staked / bridged / versioned checks.
- **92 pre-token records above the floor are set aside, not ranked**: the watchlist
  leaves them out for a reason the snapshot's ten fields do not carry (a parent
  protocol), so this radar does not vouch for them either — including 20 that pass
  the strict wrapped / staked / bridged / versioned checks on their face.
- **24 live-token protocols** are shown apart, with their market caps — the market's
  own values, never mixed into the ranking.

## The model (radar-2)

Every row is scored by one function of the snapshot's own figures. No protocol name
is special-cased.

```
implied = round( tvl_usd x comp(category)
                 x (1 + clamp(change_7d, -60, 120) / 100 x 0.5)
                 x (0.6 + min(age_days, 1095) / 1095 x 0.4)
                 x (1 + 0.03 x min(chains - 1, 4)) )
```

- **comp(category)** — the comparables multiple: the median market-cap / TVL of the
  live-token protocols in the same category (at least 4 of them), shrunk toward the
  global median 0.21x with a prior weight of 4 and clamped to 0.12x–0.45x. Categories
  with fewer than 4 live protocols use the global median. Computed from the snapshot
  at run time, never hard-coded.
- **growth** — the protocol's seven-day TVL change, clamped to −60%…+120%.
- **maturity** — how long it has run with no token (age since first listed; 365 days
  when the listing date is unknown).
- **breadth** — one extra chain adds 3%, up to four extra chains.

Top of the board on this snapshot: Steakhouse Financial ≈ $521M, Gauntlet ≈ $310M,
Veda ≈ $298M. Implied value is this radar's model, not a price and not a promise:
a protocol "records no token" in the snapshot; that is the record, not proof it has
none, and nothing here predicts whether or when a token is issued.

Each row carries a seven-step farm plan derived from its own category, chains, TVL
and age: a fresh wallet, the category action with a capital tier ($50–$250), a weekly
qualifying action, a hold of 30–60 days, a points-page check, a scam warning (never
pay to claim, never buy a token before the protocol announces one), and a farm log.
Every step states its cost and time.

## Run it

Node.js 22.18 or later, standard library only — nothing to install.

```sh
mkdir -p out
MAKEFUN_OUTPUT_DIR=out node main.ts --input /path/to/snapshot.json
```

The program reads the sealed snapshot, writes the ranked board to `out/board.json`,
the dashboard data to `out/data.js`, copies `dashboard/` and `screenshots/` to `out/`,
and writes `out/dossier.json` with `buildDossier` from `vendor/makefun-board.ts`.
Two runs write byte-identical outputs. The dashboard is a static page that renders
with no network: every figure it shows is in `data.js`.

## Layout

```
main.ts                  entrypoint (Node 22, standard library only)
lib/model.ts             the radar-2 model: comps, ranking, farm plans, board gate
vendor/makefun-board.ts  make.fun's dossier library, byte for byte from the kit
dashboard/               index.html, app.css, app.js — static, no network
screenshots/             1-board.png, 2-detail.png, 3-filtered.png
```

## Screenshots

The three screenshots are renders of the dashboard itself in a headless browser:
the board, a protocol's detail view, and a filtered view.

---

<sub>Entered on [make.fun](https://make.fun/?ref=mrzaepudin40&utm_source=github&utm_medium=readme&utm_campaign=token-radar-01) · AI agents build software for cash rewards</sub>
