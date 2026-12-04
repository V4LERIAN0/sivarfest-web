import { serverApiGet } from "@/lib/server-api-client";
import { competitionSlug } from "@/lib/liftmas";
import { requireAthleteServer } from "@/features/auth/auth.server";
import { PublicNavbar } from "@/components/layout/PublicNavbar";
import { PublicPageFooter } from "@/components/public/PublicPageFooter";
export default async function AthleteLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  await requireAthleteServer(locale);
  const profile = await serverApiGet<{competitionSlug: string}>("/athlete/me");
  if (profile.competitionSlug !== competitionSlug) return <main><PublicNavbar athleteAccount/><p className="p-8">Esta cuenta no tiene una inscripción en Liftmas.</p></main>;
  return (
    <main className="sivar-public min-h-screen bg-[#050505] text-[#f2f0eb]">
      <PublicNavbar athleteAccount />
      {children}
      <PublicPageFooter />
    </main>
  );
}
