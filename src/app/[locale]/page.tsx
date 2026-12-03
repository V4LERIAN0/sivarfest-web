import Image from "next/image";
import { ArrowUpRight, CalendarDays, MapPin, Snowflake } from "lucide-react";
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
            <p className="sivar-kicker flex items-center gap-2">
              <Snowflake size={18} /> {competition.name} 2026
            </p>
            <h1 className="sivar-display mt-5 text-[clamp(3.5rem,8vw,7.5rem)] leading-[0.93]">
              Cross
              <br />
              <span className="text-cyan-300">Training</span>
            </h1>
            <p className="mt-6 flex items-center gap-2 font-bold">
              <CalendarDays size={17} />
              {date}
            </p>
            <p className="mt-2 flex items-center gap-2 text-slate-300">
              <MapPin size={17} />
              {competition.locationName} · {competition.startTime?.slice(0, 5)}{" "}
              a. m.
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
              alt="Liftmas · WodNSivar"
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
            {es ? "Las pruebas" : "The workouts"}
          </h2>
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            {["Clean / Clean & Jerk", "AMRAP · 26 reps"].map((name, i) => (
              <Link
                key={name}
                href="/events"
                className="flex items-center justify-between border border-slate-700 bg-slate-900/50 p-5 hover:border-cyan-300"
              >
                <div>
                  <p className="sivar-kicker">WOD {i + 1} · 8 min</p>
                  <h3 className="mt-2 text-2xl font-black">{name}</h3>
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
                <time className="font-mono text-xl text-cyan-300">{time}</time>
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
          <p className="mt-4 max-w-3xl leading-8 text-slate-300">
            Cascada · PRO · El Granjero · Nutri Center · TOSH · Go Green · Vive+
            Fresh · Crêpe Lovers · Los Sánchez · RUCO
          </p>
        </section>
      </div>
      <PublicPageFooter />
    </main>
  );
}
