import type { EventLeaderboardRow } from "./leaderboards.types";

export function displayCompetitionScore(row?: EventLeaderboardRow | null) {
  if (row?.scoreType === "AMRAP_REPS" && row.reps !== null) {
    return `${row.reps} reps`;
  }
  return row?.scoreDisplay ?? null;
}
