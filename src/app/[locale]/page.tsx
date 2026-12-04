import { SponsorGrid } from "@/components/public/SponsorGrid";
import { VenueLink } from "@/components/public/VenueLink";
import Image from "next/image";
import { ArrowUpRight, CalendarDays, MapPin } from "lucide-react";
import { getLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { PublicNavbar } from "@/components/layout/PublicNavbar";
import { PublicPageFooter } from "@/components/public/PublicPageFooter";
import { getPublicCompetition } from "@/features/competitions/competitions.api";
import { basePath } from "@/lib/liftmas";

export const dynamic = "force-dynamic";

export default async function Home() {
  const [competition, locale] = await Promise.all([
    getPublicCompetition(),
    getLocale(),
  ]);
  const es = locale === "es";
  const date = new Intl.DateTimeFormat(es ? "es-SV" : "en", {
    dateStyle: "full",
    timeZone: "UTC",
  }).format(new Date(competition.eventDate + "T12:00:00Z"));
  return (
    <main className="sivar-public min-h-screen">
      <PublicNavbar />
      <section className="relative overflow-hidden border-b border-cyan-300/25 bg-[#050d18]">
        <div className="mx-auto grid max-w-7xl items-center gap-8 px-5 py-12 md:grid-cols-[1fr_1fr] md:px-10 md:py-20">
          <div>
            <h1 className="sivar-display text-[clamp(3.5rem,8vw,7.5rem)] leading-[0.93] text-white">
              Cross <br />Training
            </h1>
            <p className="mt-6 flex items-center gap-2 font-bold">
              <CalendarDays size={17} />
              {date}
            </p>
            <p className="mt-2 flex items-center gap-2 text-slate-300">
              <MapPin size={17} />
              <VenueLink name={competition.locationName} />
              {competition.startTime && <time dateTime={competition.startTime}>{competition.startTime.slice(0, 5)}</time>}
            </p>
            <div className="mt-8 flex flex-wrap gap-4">
              <Link
                href="/heats"
                className="sivar-primary-button px-5 py-3 font-black"
              >
                {es ? "Consultar heats" : "Heat schedule"}
              </Link>
              <Link
                href="/leaderboard"
                className="border border-white/30 px-5 py-3 font-bold"
              >
                {es ? "Ver resultados" : "View results"}
              </Link>
            </div>
          </div>
          <div className="overflow-hidden rounded-sm border border-cyan-200/20 bg-black">
            <Image
              src={basePath + "/liftmas/event-art.webp"}
              width={629}
              height={350}
              priority
              alt="Liftmas 2026"
              className="w-full"
            />
            <Image
              src={basePath + "/liftmas/floor.webp"}
              width={628}
              height={155}
              alt=""
              className="w-full"
            />
          </div>
        </div>
      </section>
      <div className="mx-auto max-w-7xl space-y-12 px-5 py-12 md:px-10">
        <section>
          <h2 className="sivar-display text-3xl">
            {es ? "WODs del evento" : "Event WODs"}
          </h2>
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            {["Clean / Clean & Jerk", es ? "AMRAP de 26 reps por ronda" : "26-rep AMRAP"].map((name, i) => (
              <Link
                key={name}
                href="/events"
                className="flex items-center justify-between border border-slate-700 bg-slate-900/50 p-5 hover:border-cyan-300"
              >
                <div>
                  <h3 className="text-2xl font-black">{name}</h3>
                  <p className="mt-1 text-sm text-slate-300">WOD {i + 1} (8 min)</p>
                </div>
                <ArrowUpRight />
              </Link>
            ))}
          </div>
        </section>
        <section>
          <h2 className="sivar-display text-3xl">
            {es ? "Programa" : "Program"}
          </h2>
          <ul className="mt-4 grid gap-px overflow-hidden border border-slate-700 bg-slate-700 sm:grid-cols-3">
            {[
              ["06:00", es ? "Carrera 3 km / 5 km" : "3 km / 5 km run"],
              ["08:00", "Cross Training"],
              ["14:30", es ? "Premiación" : "Awards"],
            ].map(([time, label]) => (
              <li className="bg-[#0b1726] p-5" key={time}>
                <time dateTime={time} className="text-xl font-bold tabular-nums">{time}</time>
                <p className="mt-1 font-bold">{label}</p>
              </li>
            ))}
          </ul>
          <p className="mt-2 text-sm text-slate-400">
            {es ? "Hora de El Salvador" : "El Salvador local time"}
          </p>
        </section>
        <section>
          <h2 className="sivar-display text-3xl">
            {es ? "Aliados de Liftmas" : "Liftmas partners"}
          </h2>
          <SponsorGrid />
        </section>
      </div>
      <PublicPageFooter />
    </main>
  );
}
