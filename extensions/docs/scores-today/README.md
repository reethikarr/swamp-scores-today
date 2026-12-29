# @reethikarr/scores-today

Today's scores for NFL, NBA, MLB, NHL or EPL from ESPN's public scoreboard. Read-only, no sign-in. Method: today.

## Methods

- `today`: games for `league` (nfl, nba, mlb, nhl, epl), one resource per game, with an optional team filter.

## Example

```bash
swamp behavior run nfl-scores today --input league=nfl
```

## Limits

- Public data only. No secrets, no sign-in.
