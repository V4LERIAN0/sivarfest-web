import { notFound } from "next/navigation";
import { getPublicCompetition } from "@/features/competitions/competitions.api";
export default async function CompetitionLayout({
  params,
  children,
}: {
  params: Promise<{ competitionId: string }>;
  children: React.ReactNode;
}) {
  const [route, competition] = await Promise.all([
    params,
    getPublicCompetition(),
  ]);
  if (competition.id !== Number(route.competitionId)) notFound();
  return children;
}
