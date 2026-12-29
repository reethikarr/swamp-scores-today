import { z } from "npm:zod@4";

// ESPN public scoreboard (no auth). One resource per game.

const LEAGUES = {
  nfl: "football/nfl",
  nba: "basketball/nba",
  mlb: "baseball/mlb",
  nhl: "hockey/nhl",
  epl: "soccer/eng.1",
} as const;

/** Supported league keys. */
export type League = keyof typeof LEAGUES;

/** Map a league key to its ESPN API path segment. */
export function leaguePath(league: League): string {
  return LEAGUES[league];
}

/** One team in a game: abbreviation, display name and score. */
type Side = { abbr: string; name: string; score: number };
/** A single game parsed from the ESPN scoreboard. */
export type Game = {
  id: string;
  home: Side;
  away: Side;
  state: string;
  status: string;
  startsAt: string;
};

/** Untyped ESPN JSON payload. */
// deno-lint-ignore no-explicit-any
type Json = any;

/** Convert an ESPN competitor object to a Side. */
function side(c: Json): Side {
  return {
    abbr: String(c.team?.abbreviation ?? ""),
    name: String(c.team?.displayName ?? ""),
    score: Number(c.score ?? 0) || 0,
  };
}

/** Pure: ESPN scoreboard JSON -> games, optionally filtered by team abbr or name. */
export function parseScoreboard(json: Json, team?: string): Game[] {
  const needle = team?.trim().toLowerCase();
  const games = (json?.events ?? []).map((e: Json): Game => {
    const comps: Json[] = e.competitions?.[0]?.competitors ?? [];
    const home = comps.find((c) => c.homeAway === "home");
    const away = comps.find((c) => c.homeAway === "away");
    if (!home || !away) {
      throw new Error(`Event ${e.id} has no home/away competitors`);
    }
    return {
      id: String(e.id),
      home: side(home),
      away: side(away),
      state: String(e.status?.type?.state ?? "unknown"),
      status: String(e.status?.type?.description ?? ""),
      startsAt: String(e.date ?? ""),
    };
  });
  if (!needle) return games;
  return games.filter((g: Game) =>
    [g.home, g.away].some((s) =>
      s.abbr.toLowerCase() === needle || s.name.toLowerCase().includes(needle)
    )
  );
}

/** The subset of the swamp method context this model uses. */
type Context = {
  writeResource: (
    spec: string,
    name: string,
    data: Record<string, unknown>,
  ) => Promise<unknown>;
};

/** Swamp model: fetches today's ESPN scoreboard, one `game` resource per game. */
export const model = {
  type: "@reethikarr/scores-today",
  version: "2026.12.29.1",
  globalArguments: z.object({}),
  resources: {
    /** One game from today's scoreboard. */
    game: {
      description: "One game from today's scoreboard: teams, score, status",
      schema: z.object({
        league: z.string(),
        id: z.string(),
        home: z.object({
          abbr: z.string(),
          name: z.string(),
          score: z.number(),
        }),
        away: z.object({
          abbr: z.string(),
          name: z.string(),
          score: z.number(),
        }),
        state: z.string(),
        status: z.string(),
        startsAt: z.string(),
        fetchedAt: z.string(),
      }),
      lifetime: "1d",
      garbageCollection: 10,
    },
  },
  methods: {
    /** Fetch the scoreboard for a league and write one resource per game. */
    today: {
      description:
        "Fetch today's ESPN scoreboard for a league; write one resource per game",
      arguments: z.object({
        league: z.enum(["nfl", "nba", "mlb", "nhl", "epl"]),
        team: z.string().optional().describe("Abbreviation or name filter"),
      }),
      execute: async (
        args: { league: League; team?: string },
        ctx: Context,
      ) => {
        const url = `https://site.api.espn.com/apis/site/v2/sports/${
          leaguePath(args.league)
        }/scoreboard`;
        const res = await fetch(url, {
          headers: {
            "User-Agent": "swamp-scores-today/1.0",
            Accept: "application/json",
          },
        });
        if (!res.ok) throw new Error(`ESPN returned ${res.status}`);
        const games = parseScoreboard(await res.json(), args.team);
        const fetchedAt = new Date().toISOString();
        const handles = [];
        for (const g of games) {
          handles.push(
            await ctx.writeResource("game", `${args.league}-${g.id}`, {
              league: args.league,
              ...g,
              fetchedAt,
            }),
          );
        }
        return { dataHandles: handles };
      },
    },
  },
};
