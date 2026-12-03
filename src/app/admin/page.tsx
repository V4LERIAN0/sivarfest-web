import { redirect } from "next/navigation";
import { getPublicCompetition } from "@/features/competitions/competitions.api";
export default async function AdminDashboardPage() {
  const competition = await getPublicCompetition();
  redirect(`/admin/competitions/${competition.id}/events`);
}
