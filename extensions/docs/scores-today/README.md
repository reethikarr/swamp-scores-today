# @reethikarr/scores-today

Fetches today's scoreboard for NFL, NBA, MLB, NHL or EPL from ESPN's public
scoreboard API and writes one `game` resource per game. Read-only.

## Setup

None. The endpoint is public: no sign-in, no token, no vault secret, and no
global arguments.

## Methods

### `today`

Fetches `https://site.api.espn.com/apis/site/v2/sports/<league path>/scoreboard`
and writes one `game` resource per game, named `<league>-<game id>`.

| Argument | Type   | Required | Description                                                          |
| -------- | ------ | -------- | -------------------------------------------------------------------- |
| `league` | enum   | yes      | One of `nfl`, `nba`, `mlb`, `nhl`, `epl`.                            |
| `team`   | string | no       | Team filter. Matches an abbreviation exactly or a name by substring. |

League paths: `football/nfl`, `basketball/nba`, `baseball/mlb`,
`hockey/nhl`, `soccer/eng.1`. The team match is case-insensitive.

## Example

```bash
swamp behavior create @reethikarr/scores-today nfl-scores
swamp behavior run nfl-scores today --input league=nfl --input team=KC
```

## Resource shape

Each `game` resource has this shape (values below are placeholders for the
types, not real results):

```json
{
  "league": "nfl",
  "id": "<ESPN event id>",
  "home": { "abbr": "<abbr>", "name": "<display name>", "score": 0 },
  "away": { "abbr": "<abbr>", "name": "<display name>", "score": 0 },
  "state": "pre | in | post",
  "status": "<ESPN status description>",
  "startsAt": "<ISO 8601 start time>",
  "fetchedAt": "<ISO 8601 fetch time>"
}
```

`state` is ESPN's `status.type.state` (`unknown` if missing). `status` is
ESPN's `status.type.description`. Missing scores become `0`.

Resources have a 1 day lifetime and keep 10 versions (garbage collection).

## Limits

- Public data only. No secrets, no sign-in.
- Today's scoreboard only. No history, no future dates.
- Five leagues. Other leagues are not supported.
- One HTTP request per run, with no retry.
- An event without home and away competitors fails the whole run.

## Troubleshooting

- `ESPN returned <status>`: ESPN rejected or failed the request. Retry later.
  Check network access to `site.api.espn.com`.
- `Event <id> has no home/away competitors`: ESPN returned an event this model
  cannot read. No resources are written for that run.
- No resources written: nobody plays today, or `team` matched nothing. Retry
  without `team`.
- Invalid `league`: use one of `nfl`, `nba`, `mlb`, `nhl`, `epl`.
