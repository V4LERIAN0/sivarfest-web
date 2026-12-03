import Link from "next/link";
import { notFound } from "next/navigation";
import { getAdminEvent } from "@/features/events/events.api";
import { getAdminHeats } from "@/features/heats/heats.api";
import { getAdminEventScores } from "@/features/scores/scores.api";
import { HeatScoreSheet } from "@/features/scores/HeatScoreSheet";
import {
  getAdminEventLeaderboardPreview,
  getAdminOverallLeaderboardPreview,
} from "@/features/leaderboards/leaderboards.api";

export default async function Scores({
  params,
}: {
  params: Promise<{ competitionId: string; eventId: string }>;
}) {
  const route = await params;
  const competitionId = Number(route.competitionId),
    eventId = Number(route.eventId);
  const [event, heats, scores, board, overall] = await Promise.all([
    getAdminEvent(eventId),
    getAdminHeats(eventId),
    getAdminEventScores(eventId),
    getAdminEventLeaderboardPreview(competitionId, eventId),
    getAdminOverallLeaderboardPreview(competitionId),
  ]);
  if (event.competitionId !== competitionId) notFound();
  return (
    <div className="mx-auto max-w-5xl">
      <Link
        href={`/admin/competitions/${competitionId}/events`}
        className="text-cyan-300"
      >
        ← Volver a los WODs
      </Link>
      <p className="sivar-kicker mt-7">
        {event.competitionName} · WOD {event.eventCode}
      </p>
      <h1 className="sivar-display my-3 text-4xl">{event.name}</h1>
      <HeatScoreSheet
        event={event}
        heats={heats.filter((h) => h.status !== "CANCELLED")}
        scores={scores}
        board={board}
        overall={overall}
      />
    </div>
  );
}
