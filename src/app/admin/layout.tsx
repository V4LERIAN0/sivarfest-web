import { getPublicCompetition } from "@/features/competitions/competitions.api";
import { AdminSidebar } from "@/components/layout/AdminSidebar";
import { requireAdminServer } from "@/features/auth/auth.server";

export default async function AdminLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  await requireAdminServer();
  const competition = await getPublicCompetition();

  return (
    <main className="flex min-h-screen flex-col lg:flex-row bg-slate-950 text-white">
      <AdminSidebar competitionId={competition.id} />
      <section className="min-w-0 flex-1 p-4 sm:p-8">{children}</section>
    </main>
  );
}