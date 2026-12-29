import { assertEquals, assertThrows } from "jsr:@std/assert@1";
import { leaguePath, parseScoreboard } from "./scores_today.ts";

const fixture = {
  events: [
    {
      id: "401910207",
      name: "New Orleans Pelicans at Toronto Raptors",
      date: "2026-12-29T00:00Z",
      status: { type: { state: "post", description: "Final" } },
      competitions: [{
        competitors: [
          {
            homeAway: "home",
            score: "108",
            team: { abbreviation: "TOR", displayName: "Toronto Raptors" },
          },
          {
            homeAway: "away",
            score: "95",
            team: { abbreviation: "NO", displayName: "New Orleans Pelicans" },
          },
        ],
      }],
    },
    {
      id: "2",
      name: "Boston Celtics at Miami Heat",
      date: "2026-12-29T01:00Z",
      status: { type: { state: "pre", description: "Scheduled" } },
      competitions: [{
        competitors: [
          {
            homeAway: "home",
            score: "0",
            team: { abbreviation: "MIA", displayName: "Miami Heat" },
          },
          {
            homeAway: "away",
            score: "0",
            team: { abbreviation: "BOS", displayName: "Boston Celtics" },
          },
        ],
      }],
    },
  ],
};

Deno.test("parseScoreboard maps events to games", () => {
  const games = parseScoreboard(fixture);
  assertEquals(games.length, 2);
  assertEquals(games[0], {
    id: "401910207",
    home: { abbr: "TOR", name: "Toronto Raptors", score: 108 },
    away: { abbr: "NO", name: "New Orleans Pelicans", score: 95 },
    state: "post",
    status: "Final",
    startsAt: "2026-12-29T00:00Z",
  });
});

Deno.test("parseScoreboard filters by team abbreviation or name", () => {
  assertEquals(parseScoreboard(fixture, "mia").map((g) => g.id), ["2"]);
  assertEquals(parseScoreboard(fixture, "Raptors").map((g) => g.id), [
    "401910207",
  ]);
  assertEquals(parseScoreboard(fixture, "zzz"), []);
});

Deno.test("parseScoreboard returns [] when there are no events", () => {
  assertEquals(parseScoreboard({}), []);
});

Deno.test("parseScoreboard rejects a game without two teams", () => {
  assertThrows(() =>
    parseScoreboard({
      events: [{ id: "x", status: { type: {} }, competitions: [{}] }],
    })
  );
});

Deno.test("leaguePath maps each league to its ESPN path", () => {
  assertEquals(leaguePath("nfl"), "football/nfl");
  assertEquals(leaguePath("nba"), "basketball/nba");
  assertEquals(leaguePath("mlb"), "baseball/mlb");
  assertEquals(leaguePath("nhl"), "hockey/nhl");
  assertEquals(leaguePath("epl"), "soccer/eng.1");
});
